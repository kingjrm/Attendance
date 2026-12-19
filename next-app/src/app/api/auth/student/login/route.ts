import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { setSessionCookie } from '@/lib/auth';
import { studentLoginSchema } from '@/lib/validators';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = studentLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid credentials.' },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    const student = await prisma.student.findUnique({ where: { email: email.toLowerCase() } });

    if (!student || !(await bcrypt.compare(password, student.password))) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    if (student.status === 'PENDING') {
      return NextResponse.json(
        { error: 'Your account is pending administrator approval.' },
        { status: 403 }
      );
    }

    if (student.status === 'REJECTED') {
      return NextResponse.json(
        { error: 'Your registration was rejected. Please contact your administrator.' },
        { status: 403 }
      );
    }

    await setSessionCookie({
      sub: String(student.id),
      role: 'student',
      name: student.name,
      identifier: student.studentId,
    });

    return NextResponse.json({
      student: {
        id: student.id,
        studentId: student.studentId,
        name: student.name,
        email: student.email,
        role: 'student',
      },
    });
  } catch (error) {
    console.error('Student login error:', error);
    return NextResponse.json({ error: 'Login failed.' }, { status: 500 });
  }
}
