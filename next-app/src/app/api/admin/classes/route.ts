import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

const createClassSchema = z.object({
  name: z.string().trim().min(1, 'Class name is required').max(100),
});

export async function GET() {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const [classes, sections, subjects] = await Promise.all([
      prisma.classRoom.findMany({
        orderBy: { name: 'asc' },
        include: {
          _count: { select: { students: true, sections: true, subjects: true } },
        },
      }),
      prisma.section.findMany({
        orderBy: [{ classId: 'asc' }, { name: 'asc' }],
        include: {
          class: { select: { id: true, name: true } },
          _count: { select: { students: true } },
        },
      }),
      prisma.subject.findMany({
        orderBy: [{ classId: 'asc' }, { name: 'asc' }],
        include: {
          class: { select: { id: true, name: true } },
        },
      }),
    ]);

    return NextResponse.json({ classes, sections, subjects });
  } catch (error) {
    console.error('Admin classes GET error:', error);
    return NextResponse.json({ error: 'Failed to load classes.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createClassSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid class name.' },
        { status: 400 }
      );
    }

    const exists = await prisma.classRoom.findUnique({ where: { name: parsed.data.name } });
    if (exists) {
      return NextResponse.json({ error: 'Class already exists.' }, { status: 409 });
    }

    const created = await prisma.classRoom.create({ data: { name: parsed.data.name } });
    return NextResponse.json({ classRoom: created, message: 'Class created.' }, { status: 201 });
  } catch (error) {
    console.error('Admin classes POST error:', error);
    return NextResponse.json({ error: 'Failed to create class.' }, { status: 500 });
  }
}
