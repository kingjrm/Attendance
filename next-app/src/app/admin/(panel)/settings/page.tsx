'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Clock, Save } from 'lucide-react';
import { formatTime12h } from '@/lib/time';

interface WindowRow {
  id: number;
  classId: number;
  sectionId: number;
  presentStart: string;
  presentEnd: string;
  lateStart: string;
  lateEnd: string;
  absentAfter: string;
  class: { id: number; name: string };
  section: { id: number; name: string };
}

interface OptionItem {
  id: number;
  name: string;
  classId?: number;
}

export default function AdminSettingsPage() {
  const [windows, setWindows] = useState<WindowRow[]>([]);
  const [classes, setClasses] = useState<OptionItem[]>([]);
  const [sections, setSections] = useState<Array<OptionItem & { classId: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const [form, setForm] = useState({
    classId: '',
    sectionId: '',
    presentStart: '07:00',
    presentEnd: '08:00',
    lateStart: '08:01',
    lateEnd: '09:00',
    absentAfter: '09:01',
  });

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/settings');
      const json = await res.json();
      if (res.ok) {
        setWindows(json.windows);
        setClasses(json.classes);
        setSections(json.sections);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const filteredSections = useMemo(
    () => sections.filter((s) => String(s.classId) === form.classId),
    [sections, form.classId]
  );

  function loadIntoForm(win: WindowRow) {
    setForm({
      classId: String(win.classId),
      sectionId: String(win.sectionId),
      presentStart: win.presentStart.slice(0, 5),
      presentEnd: win.presentEnd.slice(0, 5),
      lateStart: win.lateStart.slice(0, 5),
      lateEnd: win.lateEnd.slice(0, 5),
      absentAfter: win.absentAfter.slice(0, 5),
    });
    setFeedback(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: json.error || 'Failed to save window.' });
        return;
      }
      setFeedback({ type: 'success', text: json.message || 'Attendance window saved.' });
      loadSettings();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Schedule</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Attendance Time Windows
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Configure Present, Late, and Absent cutoff times for each class and section.
        </p>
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

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Set Window</h2>
              <p className="text-xs text-slate-500">Creates or updates the selected schedule.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Class</label>
                <select
                  required
                  value={form.classId}
                  onChange={(e) => setForm((p) => ({ ...p, classId: e.target.value, sectionId: '' }))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="">Select class</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Section</label>
                <select
                  required
                  disabled={!form.classId}
                  value={form.sectionId}
                  onChange={(e) => setForm((p) => ({ ...p, sectionId: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
                >
                  <option value="">Select section</option>
                  {filteredSections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-emerald-700">
                  Present Start
                </label>
                <input
                  type="time"
                  required
                  value={form.presentStart}
                  onChange={(e) => setForm((p) => ({ ...p, presentStart: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-emerald-700">
                  Present End
                </label>
                <input
                  type="time"
                  required
                  value={form.presentEnd}
                  onChange={(e) => setForm((p) => ({ ...p, presentEnd: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-amber-700">
                  Late Start
                </label>
                <input
                  type="time"
                  required
                  value={form.lateStart}
                  onChange={(e) => setForm((p) => ({ ...p, lateStart: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-amber-700">
                  Late End
                </label>
                <input
                  type="time"
                  required
                  value={form.lateEnd}
                  onChange={(e) => setForm((p) => ({ ...p, lateEnd: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-rose-700">
                Absent After
              </label>
              <input
                type="time"
                required
                value={form.absentAfter}
                onChange={(e) => setForm((p) => ({ ...p, absentAfter: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition-colors hover:bg-indigo-700 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Time Window'}
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white shadow-xs lg:col-span-7">
          <div className="border-b border-slate-100 p-6">
            <h2 className="text-base font-bold text-slate-900">Configured Windows</h2>
            <p className="text-xs text-slate-500">Click Edit to load a schedule into the form.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-3">Class / Section</th>
                  <th className="px-6 py-3">Present</th>
                  <th className="px-6 py-3">Late</th>
                  <th className="px-6 py-3">Absent After</th>
                  <th className="px-6 py-3 text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-sm text-slate-400">
                      Loading schedules...
                    </td>
                  </tr>
                ) : windows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-sm text-slate-400">
                      No time windows configured yet.
                    </td>
                  </tr>
                ) : (
                  windows.map((win) => (
                    <tr key={win.id} className="transition-colors hover:bg-slate-50/80">
                      <td className="px-6 py-3.5">
                        <p className="font-semibold text-slate-900">{win.class.name}</p>
                        <p className="text-xs text-slate-500">{win.section.name}</p>
                      </td>
                      <td className="whitespace-nowrap px-6 py-3.5 text-xs font-medium text-emerald-700">
                        {formatTime12h(win.presentStart)} – {formatTime12h(win.presentEnd)}
                      </td>
                      <td className="whitespace-nowrap px-6 py-3.5 text-xs font-medium text-amber-700">
                        {formatTime12h(win.lateStart)} – {formatTime12h(win.lateEnd)}
                      </td>
                      <td className="whitespace-nowrap px-6 py-3.5 text-xs font-medium text-rose-700">
                        {formatTime12h(win.absentAfter)}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => loadIntoForm(win)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Edit
                        </button>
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
