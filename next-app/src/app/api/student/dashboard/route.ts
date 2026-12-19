import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireStudent } from '@/lib/auth';

export async function GET() {
  const session = await requireStudent();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const id = Number(session.sub);
    const student = await prisma.student.findUnique({
      where: { id },
      select: {
        id: true,
        studentId: true,
        name: true,
        email: true,
        qrCode: true,
        status: true,
        class: { select: { id: true, name: true } },
        section: { select: { id: true, name: true } },
      },
    });

    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    const [records, window] = await Promise.all([
      prisma.attendance.findMany({
        where: { studentId: id },
        orderBy: [{ date: 'desc' }, { timeIn: 'desc' }],
        include: {
          subject: { select: { id: true, name: true, code: true } },
        },
      }),
      student.class?.id && student.section?.id
        ? prisma.attendanceWindow.findUnique({
            where: {
              classId_sectionId: {
                classId: student.class.id,
                sectionId: student.section.id,
              },
            },
          })
        : Promise.resolve(null),
    ]);

    const stats = {
      total: records.length,
      present: records.filter((r) => r.status === 'PRESENT').length,
      late: records.filter((r) => r.status === 'LATE').length,
      absent: records.filter((r) => r.status === 'ABSENT').length,
      rate:
        records.length > 0
          ? Math.round(
              (records.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length /
                records.length) *
                100
            )
          : 0,
    };

    return NextResponse.json({
      student,
      window,
      stats,
      records: records.map((r) => ({
        id: r.id,
        date: r.date,
        timeIn: r.timeIn,
        status: r.status,
        method: r.method,
        subjectName: r.subject?.name ?? 'General',
        subjectCode: r.subject?.code ?? null,
      })),
    });
  } catch (error) {
    console.error('Student dashboard error:', error);
    return NextResponse.json({ error: 'Failed to load dashboard.' }, { status: 500 });
  }
}
