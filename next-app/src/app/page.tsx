'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  GraduationCap,
  KeyRound,
  QrCode,
  ShieldCheck,
  XCircle,
  AlertCircle,
  ArrowRight,
  ScanLine,
} from 'lucide-react';
import { QrScannerPanel } from '@/components/QrScannerPanel';
import { StatusBadge } from '@/components/StatusBadge';
import { formatTime12h } from '@/lib/time';

interface SubjectOption {
  id: number;
  name: string;
  code: string | null;
  classId: number;
  class: { name: string };
}

interface CheckInFeedback {
  type: 'success' | 'error' | 'warning';
  message: string;
  studentName?: string;
  studentId?: string;
  status?: string;
  meta?: string;
}

interface RecentScan {
  id: string;
  studentName: string;
  studentId: string;
  status: string;
  timeIn: string | null;
  method: string;
}

export default function HomePage() {
  const [now, setNow] = useState<Date | null>(null);
  const [manualId, setManualId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<CheckInFeedback | null>(null);
  const [recentScans, setRecentScans] = useState<RecentScan[]>([]);

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    fetch('/api/catalog')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.subjects)) {
          setSubjects(data.subjects);
        }
      })
      .catch(() => {
        // Non-blocking
      });
  }, []);

  const submitAttendance = useCallback(
    async (identifier: string, method: 'QR' | 'MANUAL') => {
      if (!identifier.trim() || submitting) return;
      setSubmitting(true);
      setFeedback(null);

      try {
        const res = await fetch('/api/attendance/check-in', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            identifier: identifier.trim(),
            method,
            subjectId: subjectId ? Number(subjectId) : null,
          }),
        });
        const data = await res.json();

        if (res.ok && data.success) {
          setFeedback({
            type: 'success',
            message: data.message,
            studentName: data.student?.name,
            studentId: data.student?.studentId,
            status: data.record?.status,
            meta: [
              data.student?.className,
              data.student?.sectionName,
              data.record?.subjectName,
            ]
              .filter(Boolean)
              .join(' · '),
          });
          setRecentScans((prev) => [
            {
              id: `${data.record?.id}-${Date.now()}`,
              studentName: data.student?.name ?? identifier,
              studentId: data.student?.studentId ?? identifier,
              status: data.record?.status ?? 'PRESENT',
              timeIn: data.record?.timeIn ?? null,
              method,
            },
            ...prev.slice(0, 4),
          ]);
          if (method === 'MANUAL') setManualId('');
        } else {
          setFeedback({
            type: res.status === 409 ? 'warning' : 'error',
            message: data.message || 'Unable to record attendance.',
            studentName: data.student?.name,
            studentId: data.student?.studentId,
            status: data.existingStatus,
          });
        }
      } catch {
        setFeedback({
          type: 'error',
          message: 'Network error. Please try again.',
        });
      } finally {
        setSubmitting(false);
      }
    },
    [subjectId, submitting]
  );

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitAttendance(manualId, 'MANUAL');
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Clean Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/20">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold leading-none tracking-tight text-slate-900">
                Attendly
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                Student Attendance System
              </p>
            </div>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/student/login"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
            >
              <GraduationCap className="h-4 w-4 text-indigo-600" />
              <span className="hidden sm:inline">Student Portal</span>
              <span className="sm:hidden">Student</span>
            </Link>
            <Link
              href="/admin/login"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800"
            >
              <ShieldCheck className="h-4 w-4" />
              <span className="hidden sm:inline">Admin Console</span>
              <span className="sm:hidden">Admin</span>
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        {/* Hero strip */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-100">
              <ScanLine className="h-3.5 w-3.5" />
              Live Attendance Check-In
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Scan in, or enter your ID.
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 sm:text-base">
              Instant QR verification synced with class time windows and real-time logs.
            </p>
          </div>

          <div className="inline-flex items-center gap-3 self-start rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs sm:self-auto">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <p className="font-mono text-lg font-bold leading-none text-slate-900">
                {now
                  ? now.toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })
                  : '--:--:--'}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500">
                {now
                  ? now.toLocaleDateString([], {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : 'Loading date...'}
              </p>
            </div>
          </div>
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`mb-6 flex items-start gap-3.5 rounded-2xl border p-4 shadow-xs ${
              feedback.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : feedback.type === 'warning'
                  ? 'border-amber-200 bg-amber-50 text-amber-900'
                  : 'border-rose-200 bg-rose-50 text-rose-900'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            ) : feedback.type === 'warning' ? (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            ) : (
              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold">{feedback.message}</p>
                {feedback.status && <StatusBadge value={feedback.status} />}
              </div>
              {feedback.meta && (
                <p className="mt-1 text-xs opacity-80">
                  {feedback.studentName} ({feedback.studentId}) · {feedback.meta}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Main 2-column Check-in Grid */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Scanner Card */}
          <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-7">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">QR Code Scanner</h2>
                <p className="text-xs text-slate-500">
                  Hold your digital or printed student QR pass inside the frame.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Ready
              </span>
            </div>

            <QrScannerPanel
              onScan={(code) => submitAttendance(code, 'QR')}
              paused={submitting}
            />
          </section>

          {/* Manual Entry + Subject + Recent */}
          <section className="flex flex-col gap-6 lg:col-span-5">
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
              <div className="mb-4 flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <KeyRound className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Manual Entry</h2>
                  <p className="text-xs text-slate-500">Type your Student ID to check in.</p>
                </div>
              </div>

              <form onSubmit={handleManualSubmit} className="space-y-4">
                {subjects.length > 0 && (
                  <div>
                    <label
                      htmlFor="subjectId"
                      className="mb-1.5 block text-xs font-semibold text-slate-700"
                    >
                      Subject <span className="font-normal text-slate-400">(optional)</span>
                    </label>
                    <select
                      id="subjectId"
                      value={subjectId}
                      onChange={(e) => setSubjectId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-all focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                    >
                      <option value="">General Attendance</option>
                      {subjects.map((sub) => (
                        <option key={sub.id} value={sub.id}>
                          {sub.name} — {sub.class.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="student-id"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Student ID
                  </label>
                  <input
                    id="student-id"
                    type="text"
                    value={manualId}
                    onChange={(e) => setManualId(e.target.value)}
                    placeholder="e.g., 22-32139"
                    required
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 outline-none transition-all focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || !manualId.trim()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition-all hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? 'Recording...' : 'Record Attendance'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
                <span>New student?</span>
                <Link
                  href="/student/register"
                  className="font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Register for a QR pass →
                </Link>
              </div>
            </div>

            {/* Session Activity Feed */}
            <div className="flex-1 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900">Recent Check-Ins (This Session)</h3>
              {recentScans.length === 0 ? (
                <p className="mt-3 text-xs text-slate-400">
                  Checked-in students will appear here as they scan.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-slate-100">
                  {recentScans.map((scan) => (
                    <li key={scan.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {scan.studentName}
                        </p>
                        <p className="font-mono text-xs text-slate-500">
                          {scan.studentId} · {formatTime12h(scan.timeIn)}
                        </p>
                      </div>
                      <StatusBadge value={scan.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
