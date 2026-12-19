import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

const updateSchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
  classId: z.coerce.number().int().positive().nullable().optional(),
  sectionId: z.coerce.number().int().positive().nullable().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id: rawId } = await context.params;
    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: 'Invalid student ID.' }, { status: 400 });
    }

    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid update payload.' }, { status: 400 });
    }

    const updated = await prisma.student.update({
      where: { id },
      data: parsed.data,
      select: { id: true, name: true, status: true },
    });

    return NextResponse.json({ student: updated, message: 'Student updated.' });
  } catch (error) {
    console.error('Admin student PATCH error:', error);
    return NextResponse.json({ error: 'Failed to update student.' }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id: rawId } = await context.params;
    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: 'Invalid student ID.' }, { status: 400 });
    }

    await prisma.student.delete({ where: { id } });
    return NextResponse.json({ success: true, message: 'Student deleted.' });
  } catch (error) {
    console.error('Admin student DELETE error:', error);
    return NextResponse.json({ error: 'Failed to delete student.' }, { status: 500 });
  }
}
