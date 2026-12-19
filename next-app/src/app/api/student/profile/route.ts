import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { requireStudent, setSessionCookie } from '@/lib/auth';
import { studentProfileUpdateSchema } from '@/lib/validators';

export async function GET() {
  const session = await requireStudent();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const student = await prisma.student.findUnique({
    where: { id: Number(session.sub) },
    select: {
      id: true,
      studentId: true,
      name: true,
      email: true,
      qrCode: true,
      status: true,
      createdAt: true,
      class: { select: { id: true, name: true } },
      section: { select: { id: true, name: true } },
    },
  });

  if (!student) {
    return NextResponse.json({ error: 'Student not found' }, { status: 404 });
  }

  return NextResponse.json({ student });
}

export async function PATCH(req: NextRequest) {
  const session = await requireStudent();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = studentProfileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid input.' },
        { status: 400 }
      );
    }

    const id = Number(session.sub);
    const student = await prisma.student.findUnique({ where: { id } });
    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    const validPassword = await bcrypt.compare(parsed.data.currentPassword, student.password);
    if (!validPassword) {
      return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 403 });
    }

    const normalizedEmail = parsed.data.email.toLowerCase();
    if (normalizedEmail !== student.email) {
      const taken = await prisma.student.findUnique({ where: { email: normalizedEmail } });
      if (taken) {
        return NextResponse.json({ error: 'Email is already in use.' }, { status: 409 });
      }
    }

    const updateData: { name: string; email: string; password?: string } = {
      name: parsed.data.name,
      email: normalizedEmail,
    };

    if (parsed.data.newPassword) {
      updateData.password = await bcrypt.hash(parsed.data.newPassword, 10);
    }

    const updated = await prisma.student.update({
      where: { id },
      data: updateData,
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

    await setSessionCookie({
      sub: String(updated.id),
      role: 'student',
      name: updated.name,
      identifier: updated.studentId,
    });

    return NextResponse.json({ message: 'Profile updated successfully.', student: updated });
  } catch (error) {
    console.error('Profile update error:', error);
    return NextResponse.json({ error: 'Failed to update profile.' }, { status: 500 });
  }
}
