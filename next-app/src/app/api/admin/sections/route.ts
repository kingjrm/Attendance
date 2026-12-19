import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

const createSectionSchema = z.object({
  name: z.string().trim().min(1, 'Section name is required').max(100),
  classId: z.coerce.number().int().positive('Class is required'),
});

export async function POST(req: NextRequest) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createSectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid section data.' },
        { status: 400 }
      );
    }

    const exists = await prisma.section.findUnique({
      where: { name_classId: { name: parsed.data.name, classId: parsed.data.classId } },
    });
    if (exists) {
      return NextResponse.json(
        { error: 'Section already exists in this class.' },
        { status: 409 }
      );
    }

    const created = await prisma.section.create({ data: parsed.data });
    return NextResponse.json({ section: created, message: 'Section created.' }, { status: 201 });
  } catch (error) {
    console.error('Admin sections POST error:', error);
    return NextResponse.json({ error: 'Failed to create section.' }, { status: 500 });
  }
}
