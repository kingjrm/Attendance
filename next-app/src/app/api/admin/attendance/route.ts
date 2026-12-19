import { NextRequest, NextResponse } from 'next/server';
import { AttendanceStatus } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { getLocalDateTimeParts } from '@/lib/time';

function escapeCsv(val: string | null | undefined): string {
  const s = val ?? '';
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET(req: NextRequest) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const { dateStr: today } = getLocalDateTimeParts();
    const date = searchParams.get('date') || today;
    const classId = searchParams.get('classId') ? Number(searchParams.get('classId')) : undefined;
    const sectionId = searchParams.get('sectionId')
      ? Number(searchParams.get('sectionId'))
      : undefined;
    const statusParam = searchParams.get('status')?.toUpperCase();
    const q = searchParams.get('q')?.trim() || '';
    const format = searchParams.get('format');

    const [logs, classes, sections] = await Promise.all([
      prisma.attendance.findMany({
        where: {
          ...(date !== 'all' ? { date } : {}),
          ...(statusParam && ['PRESENT', 'LATE', 'ABSENT'].includes(statusParam)
            ? { status: statusParam as AttendanceStatus }
            : {}),
          student: {
            ...(classId ? { classId } : {}),
            ...(sectionId ? { sectionId } : {}),
            ...(q
              ? {
                  OR: [
                    { name: { contains: q, mode: 'insensitive' } },
                    { studentId: { contains: q, mode: 'insensitive' } },
                  ],
                }
              : {}),
          },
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
        orderBy: [{ date: 'desc' }, { timeIn: 'desc' }, { createdAt: 'desc' }],
        take: format === 'csv' ? 5000 : 250,
      }),
      prisma.classRoom.findMany({ orderBy: { name: 'asc' } }),
      prisma.section.findMany({ orderBy: [{ classId: 'asc' }, { name: 'asc' }] }),
    ]);

    const mapped = logs.map((r) => ({
      id: r.id,
      studentId: r.student.studentId,
      name: r.student.name,
      className: r.student.class?.name ?? '—',
      sectionName: r.student.section?.name ?? '—',
      subjectName: r.subject?.name ?? 'General',
      date: r.date,
      timeIn: r.timeIn,
      status: r.status,
      method: r.method,
    }));

    if (format === 'csv') {
      const header = ['Student ID', 'Name', 'Class', 'Section', 'Subject', 'Date', 'Time In', 'Status', 'Method'];
      const lines = [
        header.join(','),
        ...mapped.map((row) =>
          [
            row.studentId,
            row.name,
            row.className,
            row.sectionName,
            row.subjectName,
            row.date,
            row.timeIn ?? '',
            row.status,
            row.method,
          ]
            .map(escapeCsv)
            .join(',')
        ),
      ];
      return new NextResponse(lines.join('\r\n'), {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="attendance-${date}.csv"`,
        },
      });
    }

    return NextResponse.json({ today, logs: mapped, classes, sections });
  } catch (error) {
    console.error('Admin attendance GET error:', error);
    return NextResponse.json({ error: 'Failed to load attendance logs.' }, { status: 500 });
  }
}
