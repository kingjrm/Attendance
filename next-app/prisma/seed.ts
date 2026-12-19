import { PrismaClient, StudentStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Attendance System database...');

  // Default Admin
  const adminPassword = process.env.DEFAULT_ADMIN_PASSWORD || 'admin123';
  const adminHash = await bcrypt.hash(adminPassword, 10);
  await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      name: 'System Admin',
      password: adminHash,
      role: 'admin',
    },
  });

  // Classes
  const classNames = ['Grade 10', 'Grade 11', 'Grade 12'];
  const classMap = new Map<string, number>();

  for (const name of classNames) {
    const cls = await prisma.classRoom.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    classMap.set(name, cls.id);
  }

  // Sections & default time windows
  const sectionNames = ['Section A', 'Section B'];
  const sectionLookup = new Map<string, number>();

  for (const className of classNames) {
    const classId = classMap.get(className)!;
    for (const sectionName of sectionNames) {
      const sec = await prisma.section.upsert({
        where: { name_classId: { name: sectionName, classId } },
        update: {},
        create: { name: sectionName, classId },
      });
      sectionLookup.set(`${className}::${sectionName}`, sec.id);

      await prisma.attendanceWindow.upsert({
        where: { classId_sectionId: { classId, sectionId: sec.id } },
        update: {},
        create: {
          classId,
          sectionId: sec.id,
          presentStart: '07:00',
          presentEnd: '08:00',
          lateStart: '08:01',
          lateEnd: '09:00',
          absentAfter: '09:01',
        },
      });
    }
  }

  // Subjects
  const subjectsByClass: Record<string, Array<{ name: string; code: string }>> = {
    'Grade 10': [
      { name: 'Mathematics', code: 'MATH10' },
      { name: 'English', code: 'ENG10' },
      { name: 'Science', code: 'SCI10' },
      { name: 'History', code: 'HIS10' },
    ],
    'Grade 11': [
      { name: 'Mathematics', code: 'MATH11' },
      { name: 'English', code: 'ENG11' },
      { name: 'Physics', code: 'PHY11' },
      { name: 'Chemistry', code: 'CHM11' },
    ],
    'Grade 12': [
      { name: 'Mathematics', code: 'MATH12' },
      { name: 'English', code: 'ENG12' },
      { name: 'Biology', code: 'BIO12' },
      { name: 'Computer Science', code: 'CS12' },
    ],
  };

  for (const [className, subjects] of Object.entries(subjectsByClass)) {
    const classId = classMap.get(className)!;
    for (const sub of subjects) {
      await prisma.subject.upsert({
        where: { name_classId: { name: sub.name, classId } },
        update: {},
        create: { name: sub.name, code: sub.code, classId },
      });
    }
  }

  // Sample students
  const demoStudentHash = await bcrypt.hash('student123', 10);
  const sampleStudents = [
    {
      studentId: '22-32139',
      name: 'John Doe',
      email: 'john.doe@school.edu',
      className: 'Grade 10',
      sectionName: 'Section A',
      status: StudentStatus.APPROVED,
    },
    {
      studentId: '22-32140',
      name: 'Jane Smith',
      email: 'jane.smith@school.edu',
      className: 'Grade 10',
      sectionName: 'Section A',
      status: StudentStatus.APPROVED,
    },
    {
      studentId: '22-32141',
      name: 'Bob Johnson',
      email: 'bob.johnson@school.edu',
      className: 'Grade 10',
      sectionName: 'Section B',
      status: StudentStatus.APPROVED,
    },
    {
      studentId: '22-32142',
      name: 'Maria Santos',
      email: 'maria.santos@school.edu',
      className: 'Grade 11',
      sectionName: 'Section A',
      status: StudentStatus.PENDING,
    },
  ];

  for (const s of sampleStudents) {
    const classId = classMap.get(s.className)!;
    const sectionId = sectionLookup.get(`${s.className}::${s.sectionName}`)!;
    await prisma.student.upsert({
      where: { studentId: s.studentId },
      update: {},
      create: {
        studentId: s.studentId,
        name: s.name,
        email: s.email,
        password: demoStudentHash,
        classId,
        sectionId,
        qrCode: s.studentId,
        status: s.status,
      },
    });
  }

  console.log('Seed completed.');
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
