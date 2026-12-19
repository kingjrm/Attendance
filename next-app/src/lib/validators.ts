import { z } from 'zod';

const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, 'Use HH:mm format');

export const checkInSchema = z.object({
  identifier: z.string().trim().min(1, 'Student ID or QR code is required').max(64),
  method: z.enum(['QR', 'MANUAL']).default('MANUAL'),
  subjectId: z.coerce.number().int().positive().nullable().optional(),
});

export const adminLoginSchema = z.object({
  username: z.string().trim().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
});

export const studentLoginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const studentRegisterSchema = z
  .object({
    studentId: z.string().trim().min(2, 'Student ID is required').max(32),
    name: z.string().trim().min(2, 'Full name is required').max(100),
    email: z.string().trim().email('Valid email is required').max(120),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    classId: z.coerce.number().int().positive('Please select a class'),
    sectionId: z.coerce.number().int().positive('Please select a section'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const adminCreateStudentSchema = z.object({
  studentId: z.string().trim().min(2, 'Student ID is required').max(32),
  name: z.string().trim().min(2, 'Full name is required').max(100),
  email: z.string().trim().email('Valid email is required').max(120),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  classId: z.coerce.number().int().positive('Please select a class'),
  sectionId: z.coerce.number().int().positive('Please select a section'),
});

export const studentProfileUpdateSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required').max(100),
  email: z.string().trim().email('Valid email is required').max(120),
  currentPassword: z.string().min(1, 'Current password is required to save changes'),
  newPassword: z
    .string()
    .optional()
    .refine((val) => !val || val.length >= 6, 'New password must be at least 6 characters'),
});

export const windowSchema = z.object({
  classId: z.coerce.number().int().positive(),
  sectionId: z.coerce.number().int().positive(),
  presentStart: timeSchema,
  presentEnd: timeSchema,
  lateStart: timeSchema,
  lateEnd: timeSchema,
  absentAfter: timeSchema,
});
