'use client';

import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Layers, Plus, Trash2, GraduationCap } from 'lucide-react';

interface ClassItem {
  id: number;
  name: string;
  _count: { students: number; sections: number; subjects: number };
}

interface SectionItem {
  id: number;
  name: string;
  classId: number;
  class: { id: number; name: string };
  _count: { students: number };
}

interface SubjectItem {
  id: number;
  name: string;
  code: string | null;
  classId: number;
  class: { id: number; name: string };
}

export default function AdminClassesPage() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [sections, setSections] = useState<SectionItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const [className, setClassName] = useState('');
  const [sectionName, setSectionName] = useState('');
  const [sectionClassId, setSectionClassId] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [subjectCode, setSubjectCode] = useState('');
  const [subjectClassId, setSubjectClassId] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/classes');
      const json = await res.json();
      if (res.ok) {
        setClasses(json.classes);
        setSections(json.sections);
        setSubjects(json.subjects);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function postItem(url: string, body: object, onSuccess: () => void) {
    setFeedback(null);
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok) {
      setFeedback({ type: 'error', text: json.error || 'Operation failed.' });
      return;
    }
    setFeedback({ type: 'success', text: json.message || 'Saved.' });
    onSuccess();
    loadAll();
  }

  async function deleteItem(url: string, label: string) {
    if (!window.confirm(`Delete "${label}"? Related items may also be removed.`)) return;
    setFeedback(null);
    const res = await fetch(url, { method: 'DELETE' });
    const json = await res.json();
    if (!res.ok) {
      setFeedback({ type: 'error', text: json.error || 'Delete failed.' });
      return;
    }
    setFeedback({ type: 'success', text: `"${label}" deleted.` });
    loadAll();
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Academics</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Classes, Sections & Subjects
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Organize grade levels, sections, and subjects used across registration and logs.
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

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Classes */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <GraduationCap className="h-4 w-4" />
            </div>
            <h2 className="text-base font-bold text-slate-900">Classes</h2>
          </div>

          <form
            className="mt-4 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              postItem('/api/admin/classes', { name: className }, () => setClassName(''));
            }}
          >
            <input
              type="text"
              required
              placeholder="e.g., Grade 12"
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </form>

          <ul className="mt-4 divide-y divide-slate-100">
            {loading ? (
              <li className="py-4 text-center text-xs text-slate-400">Loading...</li>
            ) : classes.length === 0 ? (
              <li className="py-4 text-center text-xs text-slate-400">No classes yet.</li>
            ) : (
              classes.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{c.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {c._count.sections} sections · {c._count.students} students
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteItem(`/api/admin/classes/${c.id}`, c.name)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))
            )}
          </ul>
        </section>

        {/* Sections */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Layers className="h-4 w-4" />
            </div>
            <h2 className="text-base font-bold text-slate-900">Sections</h2>
          </div>

          <form
            className="mt-4 space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              postItem(
                '/api/admin/sections',
                { name: sectionName, classId: Number(sectionClassId) },
                () => setSectionName('')
              );
            }}
          >
            <select
              required
              value={sectionClassId}
              onChange={(e) => setSectionClassId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">Select class</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <input
                type="text"
                required
                placeholder="e.g., Section C"
                value={sectionName}
                onChange={(e) => setSectionName(e.target.value)}
                className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
          </form>

          <ul className="mt-4 max-h-80 divide-y divide-slate-100 overflow-y-auto">
            {loading ? (
              <li className="py-4 text-center text-xs text-slate-400">Loading...</li>
            ) : sections.length === 0 ? (
              <li className="py-4 text-center text-xs text-slate-400">No sections yet.</li>
            ) : (
              sections.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{s.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {s.class.name} · {s._count.students} students
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      deleteItem(`/api/admin/sections/${s.id}`, `${s.class.name} - ${s.name}`)
                    }
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))
            )}
          </ul>
        </section>

        {/* Subjects */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <BookOpen className="h-4 w-4" />
            </div>
            <h2 className="text-base font-bold text-slate-900">Subjects</h2>
          </div>

          <form
            className="mt-4 space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              postItem(
                '/api/admin/subjects',
                { name: subjectName, code: subjectCode || undefined, classId: Number(subjectClassId) },
                () => {
                  setSubjectName('');
                  setSubjectCode('');
                }
              );
            }}
          >
            <select
              required
              value={subjectClassId}
              onChange={(e) => setSubjectClassId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">Select class</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <input
                type="text"
                required
                placeholder="Subject name"
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
              <input
                type="text"
                placeholder="Code"
                value={subjectCode}
                onChange={(e) => setSubjectCode(e.target.value)}
                className="w-24 rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs outline-none placeholder:font-sans focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Subject
            </button>
          </form>

          <ul className="mt-4 max-h-80 divide-y divide-slate-100 overflow-y-auto">
            {loading ? (
              <li className="py-4 text-center text-xs text-slate-400">Loading...</li>
            ) : subjects.length === 0 ? (
              <li className="py-4 text-center text-xs text-slate-400">No subjects yet.</li>
            ) : (
              subjects.map((sub) => (
                <li key={sub.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {sub.name}{' '}
                      {sub.code && (
                        <span className="ml-1 font-mono text-[11px] font-medium text-slate-400">
                          {sub.code}
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500">{sub.class.name}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteItem(`/api/admin/subjects/${sub.id}`, sub.name)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))
            )}
          </ul>
        </section>
      </div>
    </div>
  );
}
