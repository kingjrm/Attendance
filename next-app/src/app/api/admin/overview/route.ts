import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { getLocalDateTimeParts } from '@/lib/time';

export async function GET(req: NextRequest) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const { dateStr: today, timezone } = getLocalDateTimeParts();
    const date = searchParams.get('date') || today;
    const classId = searchParams.get('classId') ? Number(searchParams.get('classId')) : undefined;
    const sectionId = searchParams.get('sectionId')
      ? Number(searchParams.get('sectionId'))
      : undefined;

    const [
      approvedStudents,
      pendingStudents,
      presentToday,
      lateToday,
      absentToday,
      recent,
      classes,
      sections,
    ] = await Promise.all([
      prisma.student.count({ where: { status: 'APPROVED' } }),
      prisma.student.count({ where: { status: 'PENDING' } }),
      prisma.attendance.count({ where: { date: today, status: 'PRESENT' } }),
      prisma.attendance.count({ where: { date: today, status: 'LATE' } }),
      prisma.attendance.count({ where: { date: today, status: 'ABSENT' } }),
      prisma.attendance.findMany({
        where: {
          date,
          ...(classId || sectionId
            ? {
                student: {
                  ...(classId ? { classId } : {}),
                  ...(sectionId ? { sectionId } : {}),
                },
              }
            : {}),
        },
        include: {
          student: {
            select: {
              studentId: true,
              name: true,
              class: { select: { name: true } },
              section: { select: { name: true } },
            },
          },
          subject: { select: { name: true } },
        },
        orderBy: [{ timeIn: 'desc' }, { createdAt: 'desc' }],
        take: 50,
      }),
      prisma.classRoom.findMany({ orderBy: { name: 'asc' } }),
      prisma.section.findMany({ orderBy: [{ classId: 'asc' }, { name: 'asc' }] }),
    ]);

    return NextResponse.json({
      today,
      timezone,
      stats: {
        approvedStudents,
        pendingStudents,
        presentToday,
        lateToday,
        absentToday,
      },
      classes,
      sections,
      recent: recent.map((r) => ({
        id: r.id,
        studentId: r.student.studentId,
        name: r.student.name,
        className: r.student.class?.name ?? '—',
        sectionName: r.student.section?.name ?? '—',
        subjectName: r.subject?.name ?? '—',
        date: r.date,
        timeIn: r.timeIn,
        status: r.status,
        method: r.method,
      })),
    });
  } catch (error) {
    console.error('Admin overview error:', error);
    return NextResponse.json({ error: 'Failed to load dashboard overview.' }, { status: 500 });
  }
}
