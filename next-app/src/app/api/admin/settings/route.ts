import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { windowSchema } from '@/lib/validators';
import { normalizeHHMM } from '@/lib/time';

export async function GET() {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const [windows, classes, sections] = await Promise.all([
      prisma.attendanceWindow.findMany({
        include: {
          class: { select: { id: true, name: true } },
          section: { select: { id: true, name: true } },
        },
        orderBy: [{ classId: 'asc' }, { sectionId: 'asc' }],
      }),
      prisma.classRoom.findMany({ orderBy: { name: 'asc' } }),
      prisma.section.findMany({ orderBy: [{ classId: 'asc' }, { name: 'asc' }] }),
    ]);

    return NextResponse.json({ windows, classes, sections });
  } catch (error) {
    console.error('Admin settings GET error:', error);
    return NextResponse.json({ error: 'Failed to load settings.' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = windowSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid time window.' },
        { status: 400 }
      );
    }

    const { classId, sectionId } = parsed.data;
    const presentStart = normalizeHHMM(parsed.data.presentStart);
    const presentEnd = normalizeHHMM(parsed.data.presentEnd);
    const lateStart = normalizeHHMM(parsed.data.lateStart);
    const lateEnd = normalizeHHMM(parsed.data.lateEnd);
    const absentAfter = normalizeHHMM(parsed.data.absentAfter);

    if (
      !(
        presentStart < presentEnd &&
        presentEnd <= lateStart &&
        lateStart < lateEnd &&
        lateEnd <= absentAfter
      )
    ) {
      return NextResponse.json(
        {
          error:
            'Times must be in order: Present Start < Present End <= Late Start < Late End <= Absent After.',
        },
        { status: 400 }
      );
    }

    const section = await prisma.section.findFirst({ where: { id: sectionId, classId } });
    if (!section) {
      return NextResponse.json(
        { error: 'Selected section does not belong to the selected class.' },
        { status: 400 }
      );
    }

    const saved = await prisma.attendanceWindow.upsert({
      where: { classId_sectionId: { classId, sectionId } },
      update: { presentStart, presentEnd, lateStart, lateEnd, absentAfter },
      create: { classId, sectionId, presentStart, presentEnd, lateStart, lateEnd, absentAfter },
      include: {
        class: { select: { id: true, name: true } },
        section: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({ window: saved, message: 'Attendance window saved.' });
  } catch (error) {
    console.error('Admin settings PUT error:', error);
    return NextResponse.json({ error: 'Failed to save attendance window.' }, { status: 500 });
  }
}
