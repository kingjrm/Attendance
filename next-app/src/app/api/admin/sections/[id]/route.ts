import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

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
      return NextResponse.json({ error: 'Invalid section ID.' }, { status: 400 });
    }

    await prisma.section.delete({ where: { id } });
    return NextResponse.json({ success: true, message: 'Section deleted.' });
  } catch (error) {
    console.error('Admin sections DELETE error:', error);
    return NextResponse.json({ error: 'Failed to delete section.' }, { status: 500 });
  }
}
