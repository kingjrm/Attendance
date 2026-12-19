'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  Clock,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { StatCard } from '@/components/StatCard';
import { StatusBadge } from '@/components/StatusBadge';
import { QrCodeCard } from '@/components/QrCodeCard';
import { formatDateDisplay, formatTime12h } from '@/lib/time';

interface StudentDashboardData {
  student: {
    id: number;
    studentId: string;
    name: string;
    email: string;
    qrCode: string;
    class: { id: number; name: string } | null;
    section: { id: number; name: string } | null;
  };
  window: {
    presentStart: string;
    presentEnd: string;
    lateStart: string;
    lateEnd: string;
    absentAfter: string;
  } | null;
  stats: {
    total: number;
    present: number;
    late: number;
    absent: number;
    rate: number;
  };
  records: Array<{
    id: number;
    date: string;
    timeIn: string | null;
    status: string;
    method: string;
    subjectName: string;
    subjectCode: string | null;
  }>;
}

export default function StudentDashboardPage() {
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [subjectFilter, setSubjectFilter] = useState('ALL');

  useEffect(() => {
    fetch('/api/student/dashboard')
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to load dashboard.');
        setData(json);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const subjects = useMemo(() => {
    if (!data) return [];
    return Array.from(new Set(data.records.map((r) => r.subjectName))).sort();
  }, [data]);

  const filteredRecords = useMemo(() => {
    if (!data) return [];
    if (subjectFilter === 'ALL') return data.records;
    return data.records.filter((r) => r.subjectName === subjectFilter);
  }, [data, subjectFilter]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-64 animate-pulse rounded-xl bg-slate-200/70" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200/70" />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-2xl bg-slate-200/70" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm font-medium text-rose-700">
        <AlertTriangle className="h-5 w-5 shrink-0" />
        {error || 'Unable to load dashboard.'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Student Overview
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Welcome back, {data.student.name}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {data.student.class?.name ?? 'Unassigned class'} ·{' '}
            {data.student.section?.name ?? 'Unassigned section'} · ID{' '}
            <span className="font-mono font-medium text-slate-700">{data.student.studentId}</span>
          </p>
        </div>

        <div className="inline-flex items-center gap-2 self-start rounded-full bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-100 sm:self-auto">
          <TrendingUp className="h-3.5 w-3.5" />
          {data.stats.rate}% Attendance Rate
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Logged Days"
          value={data.stats.total}
          icon={CalendarCheck}
          accent="indigo"
        />
        <StatCard
          label="Present"
          value={data.stats.present}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard label="Late" value={data.stats.late} icon={Clock} accent="amber" />
        <StatCard label="Absent" value={data.stats.absent} icon={XCircle} accent="rose" />
      </div>

      {/* QR Pass + History */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-4">
          <h2 className="text-base font-bold text-slate-900">Your Digital QR Pass</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Present this code at the check-in kiosk.
          </p>
          <div className="mt-5 flex justify-center">
            <QrCodeCard value={data.student.qrCode} studentName={data.student.name} />
          </div>

          {data.window && (
            <div className="mt-6 space-y-2 rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs">
              <p className="font-semibold text-slate-800">Today&apos;s Check-In Schedule</p>
              <div className="flex justify-between text-slate-600">
                <span>Present window</span>
                <span className="font-medium text-emerald-700">
                  {formatTime12h(data.window.presentStart)} –{' '}
                  {formatTime12h(data.window.presentEnd)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Late window</span>
                <span className="font-medium text-amber-700">
                  {formatTime12h(data.window.lateStart)} – {formatTime12h(data.window.lateEnd)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Absent cutoff</span>
                <span className="font-medium text-rose-700">
                  After {formatTime12h(data.window.absentAfter)}
                </span>
              </div>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white shadow-xs lg:col-span-8">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-6 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-bold text-slate-900">Attendance History</h2>
              <p className="text-xs text-slate-500">
                Showing {filteredRecords.length} of {data.records.length} record(s)
              </p>
            </div>
            {subjects.length > 0 && (
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="ALL">All Subjects</option>
                {subjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Subject</th>
                  <th className="px-6 py-3">Time In</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Method</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-sm text-slate-400">
                      No attendance records found yet.
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((rec) => (
                    <tr key={rec.id} className="transition-colors hover:bg-slate-50/80">
                      <td className="whitespace-nowrap px-6 py-3.5 font-medium text-slate-900">
                        {formatDateDisplay(rec.date)}
                      </td>
                      <td className="px-6 py-3.5 text-slate-600">{rec.subjectName}</td>
                      <td className="whitespace-nowrap px-6 py-3.5 font-mono text-xs text-slate-600">
                        {formatTime12h(rec.timeIn)}
                      </td>
                      <td className="px-6 py-3.5">
                        <StatusBadge value={rec.status} />
                      </td>
                      <td className="px-6 py-3.5">
                        <StatusBadge value={rec.method} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
