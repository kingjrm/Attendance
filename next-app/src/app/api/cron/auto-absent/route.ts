import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { getLocalDateTimeParts, normalizeHHMM } from '@/lib/time';

export async function POST(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get('authorization');
  const bearerValid = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

  if (!bearerValid) {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  try {
    const { dateStr, hhmm, timezone } = getLocalDateTimeParts();

    const [approvedStudents, existingToday, windows] = await Promise.all([
      prisma.student.findMany({
        where: { status: 'APPROVED', classId: { not: null }, sectionId: { not: null } },
        select: { id: true, classId: true, sectionId: true },
      }),
      prisma.attendance.findMany({
        where: { date: dateStr },
        select: { studentId: true },
      }),
      prisma.attendanceWindow.findMany(),
    ]);

    const recordedSet = new Set(existingToday.map((r) => r.studentId));
    const windowMap = new Map(windows.map((w) => [`${w.classId}::${w.sectionId}`, w]));

    const toMarkAbsent: number[] = [];
    for (const student of approvedStudents) {
      if (recordedSet.has(student.id)) continue;
      const win = windowMap.get(`${student.classId}::${student.sectionId}`);
      if (!win) continue;
      if (hhmm >= normalizeHHMM(win.absentAfter)) {
        toMarkAbsent.push(student.id);
      }
    }

    let createdCount = 0;
    if (toMarkAbsent.length > 0) {
      const result = await prisma.attendance.createMany({
        data: toMarkAbsent.map((studentId) => ({
          studentId,
          date: dateStr,
          timeIn: null,
          status: 'ABSENT',
          method: 'SYSTEM',
        })),
        skipDuplicates: true,
      });
      createdCount = result.count;
    }

    return NextResponse.json({
      success: true,
      date: dateStr,
      time: hhmm,
      timezone,
      markedAbsent: createdCount,
      message:
        createdCount > 0
          ? `Marked ${createdCount} student(s) as Absent for ${dateStr}.`
          : `No students needed to be marked Absent (${hhmm} ${timezone}).`,
    });
  } catch (error) {
    console.error('Auto-absent error:', error);
    return NextResponse.json({ error: 'Auto-absent job failed.' }, { status: 500 });
  }
}
