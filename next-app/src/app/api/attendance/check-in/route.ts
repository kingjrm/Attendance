import { NextRequest, NextResponse } from 'next/server';
import { AttendanceStatus } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { checkInSchema } from '@/lib/validators';
import { formatTime12h, getLocalDateTimeParts, normalizeHHMM } from '@/lib/time';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = checkInSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message || 'Invalid input.' },
        { status: 400 }
      );
    }

    const { identifier, method, subjectId } = parsed.data;
    const { dateStr, timeStr, hhmm, timezone } = getLocalDateTimeParts();

    const student = await prisma.student.findFirst({
      where: {
        OR: [{ studentId: identifier }, { qrCode: identifier }],
      },
      include: {
        class: { select: { id: true, name: true } },
        section: { select: { id: true, name: true } },
      },
    });

    if (!student) {
      return NextResponse.json(
        {
          success: false,
          message:
            method === 'QR'
              ? 'QR code not recognized. Please try again or enter your Student ID manually.'
              : 'Student ID not found. Please check and try again.',
        },
        { status: 404 }
      );
    }

    if (student.status !== 'APPROVED') {
      const statusMsg =
        student.status === 'PENDING'
          ? 'Your account is pending admin approval.'
          : 'Your account has been rejected. Please contact the administrator.';
      return NextResponse.json({ success: false, message: statusMsg }, { status: 403 });
    }

    const existing = await prisma.attendance.findUnique({
      where: { studentId_date: { studentId: student.id, date: dateStr } },
    });

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          message: `${student.name} is already marked ${existing.status} today at ${formatTime12h(existing.timeIn)}.`,
          student: {
            name: student.name,
            studentId: student.studentId,
            className: student.class?.name ?? null,
            sectionName: student.section?.name ?? null,
          },
          existingStatus: existing.status,
        },
        { status: 409 }
      );
    }

    if (!student.classId || !student.sectionId) {
      return NextResponse.json(
        {
          success: false,
          message: 'No class or section assigned to this student. Contact an administrator.',
        },
        { status: 400 }
      );
    }

    const window = await prisma.attendanceWindow.findUnique({
      where: {
        classId_sectionId: {
          classId: student.classId,
          sectionId: student.sectionId,
        },
      },
    });

    if (!window) {
      return NextResponse.json(
        {
          success: false,
          message: 'Attendance time window is not configured for your class and section.',
        },
        { status: 400 }
      );
    }

    const presentStart = normalizeHHMM(window.presentStart);
    const presentEnd = normalizeHHMM(window.presentEnd);
    const lateStart = normalizeHHMM(window.lateStart);
    const lateEnd = normalizeHHMM(window.lateEnd);
    const absentAfter = normalizeHHMM(window.absentAfter);

    let status: AttendanceStatus;
    if (hhmm >= absentAfter) {
      return NextResponse.json(
        {
          success: false,
          message: `Attendance window closed at ${formatTime12h(absentAfter)} (${timezone}).`,
        },
        { status: 403 }
      );
    } else if (hhmm >= presentStart && hhmm <= presentEnd) {
      status = AttendanceStatus.PRESENT;
    } else if (hhmm >= lateStart && hhmm <= lateEnd) {
      status = AttendanceStatus.LATE;
    } else {
      return NextResponse.json(
        {
          success: false,
          message: `Outside attendance window. Present: ${formatTime12h(presentStart)}–${formatTime12h(presentEnd)}, Late: ${formatTime12h(lateStart)}–${formatTime12h(lateEnd)}.`,
        },
        { status: 403 }
      );
    }

    // Validate optional subject belongs to student's class if provided
    let resolvedSubjectId: number | null = null;
    if (subjectId) {
      const sub = await prisma.subject.findUnique({ where: { id: subjectId } });
      if (sub && sub.classId === student.classId) {
        resolvedSubjectId = sub.id;
      }
    }

    const record = await prisma.attendance.create({
      data: {
        studentId: student.id,
        subjectId: resolvedSubjectId,
        date: dateStr,
        timeIn: timeStr,
        status,
        method,
      },
      include: { subject: { select: { name: true } } },
    });

    return NextResponse.json({
      success: true,
      message: `${student.name} marked ${status} at ${formatTime12h(timeStr)}.`,
      record: {
        id: record.id,
        date: record.date,
        timeIn: record.timeIn,
        status: record.status,
        method: record.method,
        subjectName: record.subject?.name ?? null,
      },
      student: {
        name: student.name,
        studentId: student.studentId,
        className: student.class?.name ?? null,
        sectionName: student.section?.name ?? null,
      },
    });
  } catch (error) {
    console.error('Check-in error:', error);
    return NextResponse.json(
      { success: false, message: 'Server error while recording attendance.' },
      { status: 500 }
    );
  }
}
