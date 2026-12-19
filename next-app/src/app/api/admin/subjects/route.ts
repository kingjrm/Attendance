import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

const createSubjectSchema = z.object({
  name: z.string().trim().min(1, 'Subject name is required').max(100),
  code: z.string().trim().max(24).optional(),
  classId: z.coerce.number().int().positive('Class is required'),
});

export async function POST(req: NextRequest) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createSubjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid subject data.' },
        { status: 400 }
      );
    }

    const exists = await prisma.subject.findUnique({
      where: { name_classId: { name: parsed.data.name, classId: parsed.data.classId } },
    });
    if (exists) {
      return NextResponse.json(
        { error: 'Subject already exists in this class.' },
        { status: 409 }
      );
    }

    const created = await prisma.subject.create({
      data: {
        name: parsed.data.name,
        code: parsed.data.code || null,
        classId: parsed.data.classId,
      },
    });
    return NextResponse.json({ subject: created, message: 'Subject created.' }, { status: 201 });
  } catch (error) {
    console.error('Admin subjects POST error:', error);
    return NextResponse.json({ error: 'Failed to create subject.' }, { status: 500 });
  }
}
