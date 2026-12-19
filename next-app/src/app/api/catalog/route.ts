import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const [classes, sections, subjects] = await Promise.all([
      prisma.classRoom.findMany({ orderBy: { name: 'asc' } }),
      prisma.section.findMany({
        orderBy: [{ classId: 'asc' }, { name: 'asc' }],
        include: { class: { select: { name: true } } },
      }),
      prisma.subject.findMany({
        orderBy: [{ classId: 'asc' }, { name: 'asc' }],
        include: { class: { select: { name: true } } },
      }),
    ]);

    return NextResponse.json({ classes, sections, subjects });
  } catch (error) {
    console.error('Catalog fetch error:', error);
    return NextResponse.json({ error: 'Failed to load catalog.' }, { status: 500 });
  }
}
