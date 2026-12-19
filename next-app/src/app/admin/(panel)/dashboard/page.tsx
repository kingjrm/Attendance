'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  Play,
  RefreshCw,
  UserCheck,
  Users,
  XCircle,
  ArrowRight,
} from 'lucide-react';
import { StatCard } from '@/components/StatCard';
import { StatusBadge } from '@/components/StatusBadge';
import { formatDateDisplay, formatTime12h } from '@/lib/time';

interface OverviewData {
  today: string;
  timezone: string;
  stats: {
    approvedStudents: number;
    pendingStudents: number;
    presentToday: number;
    lateToday: number;
    absentToday: number;
  };
  classes: Array<{ id: number; name: string }>;
  sections: Array<{ id: number; name: string; classId: number }>;
  recent: Array<{
    id: number;
    studentId: string;
    name: string;
    className: string;
    sectionName: string;
    subjectName: string;
    date: string;
    timeIn: string | null;
    status: string;
    method: string;
  }>;
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [date, setDate] = useState('');
  const [classId, setClassId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [loading, setLoading] = useState(true);
  const [runningJob, setRunningJob] = useState(false);
  const [jobMessage, setJobMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const loadOverview = useCallback(async (d?: string, c?: string, s?: string) => {
    setLoading(true);
    const params = new URLSearchParams();
    if (d) params.set('date', d);
    if (c) params.set('classId', c);
    if (s) params.set('sectionId', s);

    try {
      const res = await fetch(`/api/admin/overview?${params.toString()}`);
      const json = await res.json();
      if (res.ok) {
        setData(json);
        if (!d && json.today) setDate(json.today);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const filteredSections = useMemo(() => {
    if (!data) return [];
    if (!classId) return data.sections;
    return data.sections.filter((s) => String(s.classId) === classId);
  }, [data, classId]);

  async function runAutoAbsent() {
    setRunningJob(true);
    setJobMessage(null);
    try {
      const res = await fetch('/api/cron/auto-absent', { method: 'POST' });
      const json = await res.json();
      if (!res.ok) {
        setJobMessage({ type: 'error', text: json.error || 'Auto-absent failed.' });
      } else {
        setJobMessage({ type: 'success', text: json.message });
        loadOverview(date, classId, sectionId);
      }
    } catch {
      setJobMessage({ type: 'error', text: 'Network error running auto-absent job.' });
    } finally {
      setRunningJob(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Admin Overview
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Attendance Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {data ? `${formatDateDisplay(data.today)} · ${data.timezone}` : 'Loading overview...'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => loadOverview(date, classId, sectionId)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={runAutoAbsent}
            disabled={runningJob}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
          >
            <Play className="h-3.5 w-3.5" />
            {runningJob ? 'Running...' : 'Run Auto-Absent'}
          </button>
        </div>
      </div>

      {jobMessage && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            jobMessage.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          {jobMessage.text}
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Approved Students"
          value={data?.stats.approvedStudents ?? '—'}
          icon={Users}
          accent="indigo"
        />
        <StatCard
          label="Pending Approvals"
          value={data?.stats.pendingStudents ?? '—'}
          icon={UserCheck}
          accent="amber"
        />
        <StatCard
          label="Present Today"
          value={data?.stats.presentToday ?? '—'}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          label="Late Today"
          value={data?.stats.lateToday ?? '—'}
          icon={Clock}
          accent="amber"
        />
        <StatCard
          label="Absent Today"
          value={data?.stats.absentToday ?? '—'}
          icon={XCircle}
          accent="rose"
        />
      </div>

      {/* Pending notice */}
      {data && data.stats.pendingStudents > 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 sm:flex-row sm:items-center">
          <div className="text-sm text-amber-900">
            <span className="font-bold">{data.stats.pendingStudents} student registration(s)</span>{' '}
            waiting for your approval.
          </div>
          <Link
            href="/admin/students?status=PENDING"
            className="inline-flex items-center gap-1.5 self-start rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-amber-700 sm:self-auto"
          >
            Review Now
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Recent Attendance Table */}
      <section className="rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-6 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-base font-bold text-slate-900">Daily Attendance Activity</h2>
            <p className="text-xs text-slate-500">Latest 50 records matching your filters.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={date}
              onChange={(e) => {
                const v = e.target.value;
                setDate(v);
                loadOverview(v, classId, sectionId);
              }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
            <select
              value={classId}
              onChange={(e) => {
                const v = e.target.value;
                setClassId(v);
                setSectionId('');
                loadOverview(date, v, '');
              }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">All Classes</option>
              {data?.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={sectionId}
              onChange={(e) => {
                const v = e.target.value;
                setSectionId(v);
                loadOverview(date, classId, v);
              }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">All Sections</option>
              {filteredSections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-6 py-3">Student</th>
                <th className="px-6 py-3">Class / Section</th>
                <th className="px-6 py-3">Subject</th>
                <th className="px-6 py-3">Time In</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Method</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-slate-400">
                    Loading records...
                  </td>
                </tr>
              ) : !data || data.recent.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-sm text-slate-400">
                    No attendance records for this date and filter.
                  </td>
                </tr>
              ) : (
                data.recent.map((row) => (
                  <tr key={row.id} className="transition-colors hover:bg-slate-50/80">
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-slate-900">{row.name}</p>
                      <p className="font-mono text-xs text-slate-500">{row.studentId}</p>
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">
                      {row.className} · {row.sectionName}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">{row.subjectName}</td>
                    <td className="whitespace-nowrap px-6 py-3.5 font-mono text-xs text-slate-600">
                      {formatTime12h(row.timeIn)}
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusBadge value={row.status} />
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusBadge value={row.method} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
