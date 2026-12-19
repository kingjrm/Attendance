'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Check,
  Plus,
  QrCode,
  Search,
  Trash2,
  X,
  Users,
  UserCheck,
  Clock,
} from 'lucide-react';
import { StatCard } from '@/components/StatCard';
import { StatusBadge } from '@/components/StatusBadge';
import { QrCodeCard } from '@/components/QrCodeCard';

interface StudentRow {
  id: number;
  studentId: string;
  name: string;
  email: string;
  qrCode: string;
  status: string;
  class: { id: number; name: string } | null;
  section: { id: number; name: string } | null;
}

interface OptionItem {
  id: number;
  name: string;
  classId?: number;
}

function StudentsContent() {
  const searchParams = useSearchParams();
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [stats, setStats] = useState({ total: 0, approved: 0, pending: 0, rejected: 0 });
  const [classes, setClasses] = useState<OptionItem[]>([]);
  const [sections, setSections] = useState<Array<OptionItem & { classId: number }>>([]);
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'ALL');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [qrStudent, setQrStudent] = useState<StudentRow | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    studentId: '',
    name: '',
    email: '',
    password: '',
    classId: '',
    sectionId: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadStudents = useCallback(async (status: string, q: string) => {
    setLoading(true);
    const params = new URLSearchParams();
    if (status && status !== 'ALL') params.set('status', status);
    if (q.trim()) params.set('q', q.trim());

    try {
      const res = await fetch(`/api/admin/students?${params.toString()}`);
      const json = await res.json();
      if (res.ok) {
        setStudents(json.students);
        setStats(json.stats);
        setClasses(json.classes);
        setSections(json.sections);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      loadStudents(statusFilter, query);
    }, 150);
    return () => clearTimeout(t);
  }, [statusFilter, query, loadStudents]);

  const filteredSections = useMemo(
    () => sections.filter((s) => String(s.classId) === form.classId),
    [sections, form.classId]
  );

  async function handleStatusChange(id: number, status: 'APPROVED' | 'REJECTED') {
    setFeedback(null);
    const res = await fetch(`/api/admin/students/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const json = await res.json();
    if (res.ok) {
      setFeedback({ type: 'success', text: `Student marked as ${status.toLowerCase()}.` });
      loadStudents(statusFilter, query);
    } else {
      setFeedback({ type: 'error', text: json.error || 'Update failed.' });
    }
  }

  async function handleDelete(student: StudentRow) {
    if (!window.confirm(`Delete ${student.name} (${student.studentId})? This removes their logs too.`)) {
      return;
    }
    setFeedback(null);
    const res = await fetch(`/api/admin/students/${student.id}`, { method: 'DELETE' });
    const json = await res.json();
    if (res.ok) {
      setFeedback({ type: 'success', text: `${student.name} deleted.` });
      loadStudents(statusFilter, query);
    } else {
      setFeedback({ type: 'error', text: json.error || 'Delete failed.' });
    }
  }

  async function handleAddStudent(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: json.error || 'Failed to add student.' });
        return;
      }
      setFeedback({ type: 'success', text: 'Student added and auto-approved.' });
      setForm({ studentId: '', name: '', email: '', password: '', classId: '', sectionId: '' });
      setShowAdd(false);
      loadStudents(statusFilter, query);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Directory
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Students
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Approve registrations, add students, and view or download QR passes.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition-colors hover:bg-indigo-700 sm:self-auto"
        >
          {showAdd ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showAdd ? 'Close Form' : 'Add Student'}
        </button>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total Students" value={stats.total} icon={Users} accent="indigo" />
        <StatCard label="Approved" value={stats.approved} icon={UserCheck} accent="emerald" />
        <StatCard label="Pending Review" value={stats.pending} icon={Clock} accent="amber" />
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Add Student Form */}
      {showAdd && (
        <section className="rounded-2xl border border-indigo-200/80 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Add New Student</h2>
          <p className="text-xs text-slate-500">Students created here are automatically approved.</p>

          <form onSubmit={handleAddStudent} className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Student ID (e.g., 22-32150)"
              value={form.studentId}
              onChange={(e) => setForm((p) => ({ ...p, studentId: e.target.value }))}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm outline-none placeholder:font-sans focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
            <input
              type="text"
              required
              placeholder="Full Name"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
            <input
              type="email"
              required
              placeholder="Email Address"
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Initial Password (min 6 chars)"
              value={form.password}
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
            <select
              required
              value={form.classId}
              onChange={(e) => setForm((p) => ({ ...p, classId: e.target.value, sectionId: '' }))}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">Select Class</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              required
              disabled={!form.classId}
              value={form.sectionId}
              onChange={(e) => setForm((p) => ({ ...p, sectionId: e.target.value }))}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
            >
              <option value="">Select Section</option>
              {filteredSections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-3">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {submitting ? 'Adding...' : 'Save Student'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Directory Table */}
      <section className="rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
          <div className="flex flex-wrap gap-1.5">
            {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  statusFilter === st
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st === 'ALL' ? 'All' : st.charAt(0) + st.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, ID, email..."
              className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-xs outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-6 py-3">Student</th>
                <th className="px-6 py-3">Email</th>
                <th className="px-6 py-3">Class / Section</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-sm text-slate-400">
                    Loading students...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-sm text-slate-400">
                    No students match the current filter.
                  </td>
                </tr>
              ) : (
                students.map((student) => (
                  <tr key={student.id} className="transition-colors hover:bg-slate-50/80">
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-slate-900">{student.name}</p>
                      <p className="font-mono text-xs text-slate-500">{student.studentId}</p>
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">{student.email}</td>
                    <td className="px-6 py-3.5 text-slate-600">
                      {student.class?.name ?? '—'} · {student.section?.name ?? '—'}
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusBadge value={student.status} />
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        {student.status !== 'APPROVED' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(student.id, 'APPROVED')}
                            title="Approve"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                        )}
                        {student.status === 'PENDING' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(student.id, 'REJECTED')}
                            title="Reject"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setQrStudent(student)}
                          title="View QR Pass"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                        >
                          <QrCode className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(student)}
                          title="Delete"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* QR Modal */}
      {qrStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
          onClick={() => setQrStudent(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">{qrStudent.name}</h3>
                <p className="text-xs text-slate-500">
                  {qrStudent.class?.name ?? '—'} · {qrStudent.section?.name ?? '—'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQrStudent(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <QrCodeCard value={qrStudent.qrCode} studentName={qrStudent.name} size={200} />
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminStudentsPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-slate-200/70" />}>
      <StudentsContent />
    </Suspense>
  );
}
