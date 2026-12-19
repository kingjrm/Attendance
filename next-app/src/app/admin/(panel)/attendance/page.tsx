'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { formatDateDisplay, formatTime12h } from '@/lib/time';

interface LogRow {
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
}

interface OptionItem {
  id: number;
  name: string;
  classId?: number;
}

export default function AdminAttendancePage() {
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [classes, setClasses] = useState<OptionItem[]>([]);
  const [sections, setSections] = useState<Array<OptionItem & { classId: number }>>([]);
  const [date, setDate] = useState('');
  const [classId, setClassId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  const buildParams = useCallback(() => {
    const params = new URLSearchParams();
    if (date) params.set('date', date);
    if (classId) params.set('classId', classId);
    if (sectionId) params.set('sectionId', sectionId);
    if (status) params.set('status', status);
    if (q.trim()) params.set('q', q.trim());
    return params;
  }, [date, classId, sectionId, status, q]);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/attendance?${buildParams().toString()}`);
      const json = await res.json();
      if (res.ok) {
        setLogs(json.logs);
        setClasses(json.classes);
        setSections(json.sections);
        if (!date && json.today) setDate(json.today);
      }
    } finally {
      setLoading(false);
    }
  }, [buildParams, date]);

  useEffect(() => {
    const t = setTimeout(loadLogs, 150);
    return () => clearTimeout(t);
  }, [loadLogs]);

  const filteredSections = useMemo(() => {
    if (!classId) return sections;
    return sections.filter((s) => String(s.classId) === classId);
  }, [sections, classId]);

  const csvUrl = `/api/admin/attendance?${buildParams().toString()}&format=csv`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Records</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Attendance Logs
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Filter check-ins by date, class, section, or status and export to CSV.
          </p>
        </div>

        <a
          href={csvUrl}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-50 sm:self-auto"
        >
          <Download className="h-4 w-4 text-indigo-600" />
          Export CSV
        </a>
      </div>

      {/* Filters */}
      <section className="grid gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search student or ID..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-xs outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <div className="flex gap-1.5">
          <input
            type="date"
            value={date === 'all' ? '' : date}
            onChange={(e) => setDate(e.target.value || 'all')}
            className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
          />
          <button
            type="button"
            onClick={() => setDate(date === 'all' ? '' : 'all')}
            className={`rounded-xl px-2.5 text-[11px] font-semibold transition-colors ${
              date === 'all'
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            All
          </button>
        </div>
        <select
          value={classId}
          onChange={(e) => {
            setClassId(e.target.value);
            setSectionId('');
          }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
        >
          <option value="">All Classes</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={sectionId}
          onChange={(e) => setSectionId(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
        >
          <option value="">All Sections</option>
          {filteredSections.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
        >
          <option value="">All Statuses</option>
          <option value="PRESENT">Present</option>
          <option value="LATE">Late</option>
          <option value="ABSENT">Absent</option>
        </select>
      </section>

      {/* Table */}
      <section className="rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-6 py-3">Student</th>
                <th className="px-6 py-3">Class / Section</th>
                <th className="px-6 py-3">Subject</th>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Time In</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Method</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-slate-400">
                    Loading attendance logs...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-sm text-slate-400">
                    No records found matching your filters.
                  </td>
                </tr>
              ) : (
                logs.map((row) => (
                  <tr key={row.id} className="transition-colors hover:bg-slate-50/80">
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-slate-900">{row.name}</p>
                      <p className="font-mono text-xs text-slate-500">{row.studentId}</p>
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">
                      {row.className} · {row.sectionName}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">{row.subjectName}</td>
                    <td className="whitespace-nowrap px-6 py-3.5 text-slate-600">
                      {formatDateDisplay(row.date)}
                    </td>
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
