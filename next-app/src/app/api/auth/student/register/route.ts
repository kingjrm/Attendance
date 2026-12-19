import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { studentRegisterSchema } from '@/lib/validators';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = studentRegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid registration data.' },
        { status: 400 }
      );
    }

    const { studentId, name, email, password, classId, sectionId } = parsed.data;
    const normalizedEmail = email.toLowerCase();

    const existing = await prisma.student.findFirst({
      where: {
        OR: [{ studentId }, { email: normalizedEmail }],
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: 'A student with that Student ID or email already exists.' },
        { status: 409 }
      );
    }

    const section = await prisma.section.findFirst({
      where: { id: sectionId, classId },
    });

    if (!section) {
      return NextResponse.json(
        { error: 'Selected section does not belong to the selected class.' },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.student.create({
      data: {
        studentId,
        name,
        email: normalizedEmail,
        password: hashedPassword,
        classId,
        sectionId,
        qrCode: studentId,
        status: 'PENDING',
      },
    });

    return NextResponse.json(
      {
        message: 'Registration successful! Please wait for admin approval before signing in.',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Student register error:', error);
    return NextResponse.json({ error: 'Registration failed.' }, { status: 500 });
  }
}
