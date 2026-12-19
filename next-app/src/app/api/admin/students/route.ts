import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { StudentStatus } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { adminCreateStudentSchema } from '@/lib/validators';

export async function GET(req: NextRequest) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const statusParam = searchParams.get('status')?.toUpperCase();
    const search = searchParams.get('q')?.trim() || '';

    const where = {
      ...(statusParam && ['PENDING', 'APPROVED', 'REJECTED'].includes(statusParam)
        ? { status: statusParam as StudentStatus }
        : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' as const } },
              { studentId: { contains: search, mode: 'insensitive' as const } },
              { email: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [students, total, approved, pending, rejected, classes, sections] = await Promise.all([
      prisma.student.findMany({
        where,
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
        select: {
          id: true,
          studentId: true,
          name: true,
          email: true,
          qrCode: true,
          status: true,
          classId: true,
          sectionId: true,
          createdAt: true,
          class: { select: { id: true, name: true } },
          section: { select: { id: true, name: true } },
        },
      }),
      prisma.student.count(),
      prisma.student.count({ where: { status: 'APPROVED' } }),
      prisma.student.count({ where: { status: 'PENDING' } }),
      prisma.student.count({ where: { status: 'REJECTED' } }),
      prisma.classRoom.findMany({ orderBy: { name: 'asc' } }),
      prisma.section.findMany({ orderBy: [{ classId: 'asc' }, { name: 'asc' }] }),
    ]);

    return NextResponse.json({
      students,
      stats: { total, approved, pending, rejected },
      classes,
      sections,
    });
  } catch (error) {
    console.error('Admin students GET error:', error);
    return NextResponse.json({ error: 'Failed to load students.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = adminCreateStudentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid student data.' },
        { status: 400 }
      );
    }

    const { studentId, name, email, password, classId, sectionId } = parsed.data;
    const normalizedEmail = email.toLowerCase();

    const existing = await prisma.student.findFirst({
      where: { OR: [{ studentId }, { email: normalizedEmail }] },
    });
    if (existing) {
      return NextResponse.json(
        { error: 'A student with that Student ID or email already exists.' },
        { status: 409 }
      );
    }

    const section = await prisma.section.findFirst({ where: { id: sectionId, classId } });
    if (!section) {
      return NextResponse.json(
        { error: 'Selected section does not belong to the selected class.' },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const student = await prisma.student.create({
      data: {
        studentId,
        name,
        email: normalizedEmail,
        password: passwordHash,
        classId,
        sectionId,
        qrCode: studentId,
        status: 'APPROVED',
      },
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

    return NextResponse.json({ student, message: 'Student added successfully.' }, { status: 201 });
  } catch (error) {
    console.error('Admin students POST error:', error);
    return NextResponse.json({ error: 'Failed to add student.' }, { status: 500 });
  }
}
