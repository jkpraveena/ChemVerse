import React, { useCallback, useEffect, useState } from 'react';
import { Check, Copy, Plus, Printer, Trash2 } from 'lucide-react';
import { CURRICULUM_METADATA, INITIAL_CURRICULUM, type CurriculumUnit } from '../data/curriculum';
import { useApp } from '../context/AppContext';
import { PlotlyChart } from '../components/PlotlyChart';
import { Button, Card, Input, Select, SegmentedControl } from '../components/ui/Primitives';

interface ClassRoomSummary {
  id: string;
  name: string;
  classLevel: 11 | 12;
  academicYear: string;
  joinCode: string;
  teacherName: string;
  studentCount: number;
  students?: Array<{ id: string; fullName: string; email: string }>;
}

interface QuestionSummary {
  id: string;
  classLevel: 11 | 12;
  unitId: string;
  type: string;
  marks: number;
  promptEn: string;
  promptTa: string;
  optionsEn?: string[];
  correctAnswer?: string;
  explanationEn?: string;
}

interface AssignmentSummary {
  id: string;
  classId: string;
  className: string;
  title: string;
  dueDate: string;
  questions: QuestionSummary[];
  submissionCount?: number;
  mySubmission?: {
    id: string;
    totalScore: number;
    maxScore: number;
    teacherFeedback: string;
    graded: boolean;
    submittedAt: string;
  } | null;
}

interface SubmissionItem {
  id: string;
  studentId: string;
  studentName: string;
  totalScore: number;
  maxScore: number;
  teacherFeedback: string;
  graded: boolean;
  submittedAt: string;
}

interface ClassAnalytics {
  classId: string;
  className: string;
  studentCount: number;
  assignmentsCount: number;
  submissionsCount: number;
  studentPerformance: Array<{
    studentId: string;
    studentName: string;
    submissionsCount: number;
    quizAttemptsCount: number;
    avgAssignmentPct: number | null;
    avgQuizPct: number | null;
  }>;
  chapterAnalytics: Array<{
    unitId: string;
    unitLabel: string;
    attempts: number;
    avgScorePct: number;
  }>;
}

export const WorkspaceView: React.FC = () => {
  const { user, setAuthModalOpen, apiFetch, locale } = useApp();

  if (!user) {
    return (
      <Card className="mx-auto max-w-xl p-8 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
          {locale === 'ta' ? 'ஆசிரியர் & மாணவர் பணியிடம்' : 'Teacher, Student & Admin Workspace'}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Sign in or select a quick demo role (Mrs. Kavitha — PGT Chemistry Teacher, Class 11/12 Student, or Curriculum Admin) to manage classes, assignments, lab notebooks, and printable worksheets.
        </p>
        <Button onClick={() => setAuthModalOpen(true)}>Open Sign In / Demo Roles</Button>
      </Card>
    );
  }

  if (user.role === 'teacher') return <TeacherStudio />;
  if (user.role === 'admin') return <AdminConsole />;
  return <StudentDashboard />;
};

// ================= TEACHER STUDIO =================
const TeacherStudio: React.FC = () => {
  const { apiFetch, locale } = useApp();
  const [tab, setTab] = useState<'classes' | 'assignments' | 'submissions' | 'worksheet'>('classes');
  const [classes, setClasses] = useState<ClassRoomSummary[]>([]);
  const [questions, setQuestions] = useState<QuestionSummary[]>([]);
  const [assignments, setAssignments] = useState<AssignmentSummary[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [analytics, setAnalytics] = useState<ClassAnalytics | null>(null);

  // Create class form
  const [newClassName, setNewClassName] = useState('');
  const [newClassLevel, setNewClassLevel] = useState<11 | 12>(12);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Create assignment form
  const [assignTitle, setAssignTitle] = useState('');
  const [assignDue, setAssignDue] = useState('2026-12-20');
  const [selectedQIds, setSelectedQIds] = useState<string[]>([]);

  // Submissions review
  const [activeAssignId, setActiveAssignId] = useState<string>('');
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<string, { score: string; feedback: string }>>({});

  // Worksheet builder
  const [worksheetTitle, setWorksheetTitle] = useState('Samacheer Kalvi Chemistry Practice Worksheet');
  const [includeAnswerKey, setIncludeAnswerKey] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadTeacherData = useCallback(async () => {
    try {
      const [clsRes, qRes, asgRes] = await Promise.all([
        apiFetch<{ classes: ClassRoomSummary[] }>('/api/classes'),
        apiFetch<{ questions: QuestionSummary[] }>('/api/questions'),
        apiFetch<{ assignments: AssignmentSummary[] }>('/api/assignments'),
      ]);
      setClasses(clsRes.classes);
      setQuestions(qRes.questions);
      setAssignments(asgRes.assignments);
      if (clsRes.classes.length > 0 && !selectedClassId) {
        setSelectedClassId(clsRes.classes[0].id);
      }
      if (asgRes.assignments.length > 0 && !activeAssignId) {
        setActiveAssignId(asgRes.assignments[0].id);
      }
    } catch {
      // handled silently
    }
  }, [apiFetch, selectedClassId, activeAssignId]);

  useEffect(() => {
    loadTeacherData();
  }, [loadTeacherData]);

  useEffect(() => {
    if (!selectedClassId) return;
    apiFetch<ClassAnalytics>(`/api/classes/${selectedClassId}/analytics`)
      .then(setAnalytics)
      .catch(() => setAnalytics(null));
  }, [selectedClassId, apiFetch]);

  useEffect(() => {
    if (!activeAssignId) return;
    apiFetch<{ submissions: SubmissionItem[] }>(`/api/assignments/${activeAssignId}/submissions`)
      .then((res) => {
        setSubmissions(res.submissions);
        const drafts: Record<string, { score: string; feedback: string }> = {};
        res.submissions.forEach((s) => {
          drafts[s.id] = { score: String(s.totalScore), feedback: s.teacherFeedback };
        });
        setFeedbackDrafts(drafts);
      })
      .catch(() => setSubmissions([]));
  }, [activeAssignId, apiFetch]);

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;
    setStatusMsg(null);
    const res = await apiFetch<{ classRoom: ClassRoomSummary }>('/api/classes', {
      method: 'POST',
      body: JSON.stringify({ name: newClassName, classLevel: newClassLevel }),
    });
    setClasses((prev) => [...prev, res.classRoom]);
    setSelectedClassId(res.classRoom.id);
    setNewClassName('');
    setStatusMsg(`Created class "${res.classRoom.name}" with join code ${res.classRoom.joinCode}.`);
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassId || !assignTitle.trim() || selectedQIds.length === 0) return;
    setStatusMsg(null);
    await apiFetch('/api/assignments', {
      method: 'POST',
      body: JSON.stringify({
        classId: selectedClassId,
        title: assignTitle,
        dueDate: assignDue,
        questionIds: selectedQIds,
      }),
    });
    setAssignTitle('');
    setSelectedQIds([]);
    setStatusMsg('Assignment published to class.');
    loadTeacherData();
  };

  const handleSaveGrade = async (subId: string) => {
    const draft = feedbackDrafts[subId];
    if (!draft) return;
    await apiFetch(`/api/submissions/${subId}/grade`, {
      method: 'PATCH',
      body: JSON.stringify({
        totalScore: Number(draft.score) || 0,
        teacherFeedback: draft.feedback,
      }),
    });
    setStatusMsg('Submission marks and feedback saved.');
    const res = await apiFetch<{ submissions: SubmissionItem[] }>(`/api/assignments/${activeAssignId}/submissions`);
    setSubmissions(res.submissions);
  };

  const worksheetQuestions =
    selectedQIds.length > 0
      ? questions.filter((q) => selectedQIds.includes(q.id))
      : questions.slice(0, 6);

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-4 border-b border-slate-200 pb-4 dark:border-slate-800 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white sm:text-3xl">
            {locale === 'ta' ? 'ஆசிரியர் பணிமனை · Teacher Studio' : 'Teacher Studio'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Manage classes &amp; join codes, assign question sets, review student scores, and print bilingual worksheets.
          </p>
        </div>

        <SegmentedControl
          value={tab}
          onChange={(v) => setTab(v as typeof tab)}
          options={[
            { value: 'classes', label: 'Classes & Analytics' },
            { value: 'assignments', label: 'Create Assignment' },
            { value: 'submissions', label: 'Submissions' },
            { value: 'worksheet', label: 'Printable Worksheet' },
          ]}
        />
      </div>

      {statusMsg && (
        <div className="no-print rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
          {statusMsg}
        </div>
      )}

      {tab === 'classes' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <Card className="p-5 space-y-4">
              <h2 className="font-display text-base font-semibold">Create New Class</h2>
              <form onSubmit={handleCreateClass} className="space-y-3">
                <Input
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  placeholder="e.g., XII-C Pure Science"
                  required
                />
                <div className="flex gap-2">
                  <Select
                    value={String(newClassLevel)}
                    onChange={(e) => setNewClassLevel(Number(e.target.value) as 11 | 12)}
                  >
                    <option value="11">Class 11</option>
                    <option value="12">Class 12</option>
                  </Select>
                  <Button type="submit">
                    <Plus className="h-4 w-4" /> Create
                  </Button>
                </div>
              </form>
            </Card>

            <div className="space-y-2.5">
              {classes.map((cls) => {
                const active = cls.id === selectedClassId;
                return (
                  <Card
                    key={cls.id}
                    className={`p-4 cursor-pointer transition-colors ${
                      active ? 'border-indigo-600 dark:border-cyan-500' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setSelectedClassId(cls.id)}
                        className="text-left flex-1 cursor-pointer"
                      >
                        <div className="font-display font-semibold text-slate-950 dark:text-white">
                          {cls.name}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          Class {cls.classLevel} · {cls.studentCount} student(s) · {cls.academicYear}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(cls.joinCode);
                          setCopiedCode(cls.joinCode);
                          setTimeout(() => setCopiedCode(null), 1500);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-2.5 py-1 font-mono text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 cursor-pointer"
                        title="Copy join code"
                      >
                        <span>{cls.joinCode}</span>
                        {copiedCode === cls.joinCode ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>

          <Card className="p-5 lg:col-span-7 space-y-5">
            {analytics ? (
              <>
                <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
                  <div>
                    <h2 className="font-display text-lg font-bold">{analytics.className} — Analytics</h2>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      {analytics.studentCount} Students · {analytics.assignmentsCount} Assignments · {analytics.submissionsCount} Submissions
                    </div>
                  </div>
                </div>

                {analytics.studentPerformance.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                        <tr>
                          <th className="py-2">Student</th>
                          <th className="py-2 text-right">Submissions</th>
                          <th className="py-2 text-right">Avg Assignment</th>
                          <th className="py-2 text-right">Avg Quiz</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {analytics.studentPerformance.map((sp) => (
                          <tr key={sp.studentId}>
                            <td className="py-2 font-medium">{sp.studentName}</td>
                            <td className="py-2 text-right font-mono tabular-nums">{sp.submissionsCount}</td>
                            <td className="py-2 text-right font-mono tabular-nums">
                              {sp.avgAssignmentPct !== null ? `${sp.avgAssignmentPct}%` : '—'}
                            </td>
                            <td className="py-2 text-right font-mono tabular-nums">
                              {sp.avgQuizPct !== null ? `${sp.avgQuizPct}%` : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">Share the join code above so students can enroll in this class.</p>
                )}

                {analytics.chapterAnalytics.length > 0 && (
                  <PlotlyChart
                    height={240}
                    data={[
                      {
                        x: analytics.chapterAnalytics.map((c) => c.unitLabel),
                        y: analytics.chapterAnalytics.map((c) => c.avgScorePct),
                        type: 'bar',
                        marker: { color: '#0284C7' },
                      },
                    ]}
                    layout={{
                      title: { text: 'Chapter-Wise Mastery (%)' },
                      yaxis: { range: [0, 100], title: { text: 'Avg Score (%)' } },
                    }}
                  />
                )}
              </>
            ) : (
              <div className="text-sm text-slate-500">Select a class to inspect roster and performance metrics.</div>
            )}
          </Card>
        </div>
      )}

      {tab === 'assignments' && (
        <Card className="p-6 space-y-5">
          <h2 className="font-display text-lg font-bold">Assign Questions from Question Bank</h2>
          <form onSubmit={handleCreateAssignment} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Target Class</label>
                <Select value={selectedClassId} onChange={(e) => setSelectedClassId(e.target.value)}>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.joinCode})
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Assignment Title</label>
                <Input
                  required
                  value={assignTitle}
                  onChange={(e) => setAssignTitle(e.target.value)}
                  placeholder="e.g., Unit 8 Buffer & Titration Drill"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Due Date</label>
                <Input type="date" value={assignDue} onChange={(e) => setAssignDue(e.target.value)} />
              </div>
            </div>

            <div>
              <div className="mb-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                Select Questions ({selectedQIds.length} selected):
              </div>
              <div className="max-h-72 overflow-y-auto space-y-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                {questions.map((q) => {
                  const checked = selectedQIds.includes(q.id);
                  return (
                    <label
                      key={q.id}
                      className="flex items-start gap-3 rounded-lg border border-slate-200 p-2.5 text-xs cursor-pointer dark:border-slate-800"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          setSelectedQIds((prev) =>
                            e.target.checked ? [...prev, q.id] : prev.filter((id) => id !== q.id)
                          );
                        }}
                        className="mt-0.5 accent-indigo-600"
                      />
                      <div>
                        <span className="font-semibold">Class {q.classLevel} · {q.type.toUpperCase()} ({q.marks}M): </span>
                        <span>{q.promptEn}</span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <Button type="submit" disabled={selectedQIds.length === 0}>
              Publish Assignment
            </Button>
          </form>
        </Card>
      )}

      {tab === 'submissions' && (
        <Card className="p-6 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-display text-lg font-bold">Student Submissions &amp; Feedback</h2>
            <Select
              value={activeAssignId}
              onChange={(e) => setActiveAssignId(e.target.value)}
              className="sm:max-w-md"
            >
              {assignments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title} ({a.className})
                </option>
              ))}
            </Select>
          </div>

          {submissions.length === 0 ? (
            <p className="text-sm text-slate-500">No student submissions received yet for this assignment.</p>
          ) : (
            <div className="space-y-3">
              {submissions.map((sub) => {
                const draft = feedbackDrafts[sub.id] ?? { score: String(sub.totalScore), feedback: sub.teacherFeedback };
                return (
                  <div key={sub.id} className="rounded-xl border border-slate-200 p-4 space-y-3 dark:border-slate-800">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-sm">{sub.studentName}</div>
                        <div className="text-xs text-slate-500">
                          Submitted {new Date(sub.submittedAt).toLocaleDateString()} · Score: {sub.totalScore}/{sub.maxScore}
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-end">
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-xs">Marks (/{sub.maxScore})</label>
                        <Input
                          type="number"
                          min="0"
                          max={sub.maxScore}
                          value={draft.score}
                          onChange={(e) =>
                            setFeedbackDrafts((prev) => ({
                              ...prev,
                              [sub.id]: { ...draft, score: e.target.value },
                            }))
                          }
                        />
                      </div>
                      <div className="sm:col-span-8">
                        <label className="mb-1 block text-xs">Teacher Feedback</label>
                        <Input
                          value={draft.feedback}
                          onChange={(e) =>
                            setFeedbackDrafts((prev) => ({
                              ...prev,
                              [sub.id]: { ...draft, feedback: e.target.value },
                            }))
                          }
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <Button size="sm" className="w-full" onClick={() => handleSaveGrade(sub.id)}>
                          Save Grade
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {tab === 'worksheet' && (
        <div className="space-y-4">
          <Card className="no-print p-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex-1 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Worksheet Header Title</label>
                <Input value={worksheetTitle} onChange={(e) => setWorksheetTitle(e.target.value)} />
              </div>
              <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeAnswerKey}
                  onChange={(e) => setIncludeAnswerKey(e.target.checked)}
                  className="accent-indigo-600"
                />
                <span>Include Teacher Answer Key on Printable Page</span>
              </label>
            </div>
            <Button onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              <span>Print / Save as PDF</span>
            </Button>
          </Card>

          {/* Printable Sheet */}
          <Card className="p-8 space-y-6 bg-white text-slate-900">
            <div className="border-b-2 border-slate-900 pb-4 flex justify-between items-end">
              <div>
                <div className="text-xs font-medium text-slate-600">{CURRICULUM_METADATA.board}</div>
                <h2 className="font-display text-2xl font-bold mt-1">{worksheetTitle}</h2>
              </div>
              <div className="text-right text-xs text-slate-600">
                <div>Student Name: ______________________</div>
                <div className="mt-1">Date: ______________ · Max Marks: {worksheetQuestions.reduce((s, q) => s + q.marks, 0)}</div>
              </div>
            </div>

            <div className="space-y-5">
              {worksheetQuestions.map((q, idx) => (
                <div key={q.id} className="print-break-inside-avoid space-y-2 border-b border-slate-200 pb-4">
                  <div className="flex justify-between text-xs font-semibold text-slate-600">
                    <span>Question {idx + 1} ({q.type.toUpperCase()})</span>
                    <span>[{q.marks} Mark{q.marks > 1 ? 's' : ''}]</span>
                  </div>
                  <p className="text-sm font-medium">{q.promptEn}</p>
                  <p className="text-xs text-slate-600">{q.promptTa}</p>
                  {q.optionsEn && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-4 text-xs pt-1">
                      {q.optionsEn.map((o, i) => (
                        <div key={i}>({String.fromCharCode(97 + i)}) {o}</div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {includeAnswerKey && (
              <div className="pt-4 border-t-2 border-slate-900 space-y-2">
                <h3 className="font-display text-base font-bold">Teacher Answer Key &amp; Marking Notes</h3>
                {worksheetQuestions.map((q, idx) => (
                  <div key={q.id} className="text-xs">
                    <span className="font-semibold">Q{idx + 1}:</span>{' '}
                    {q.optionsEn && q.correctAnswer !== undefined && q.optionsEn[Number(q.correctAnswer)]
                      ? q.optionsEn[Number(q.correctAnswer)]
                      : q.correctAnswer}{' '}
                    — {q.explanationEn}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};

// ================= STUDENT DASHBOARD =================
const StudentDashboard: React.FC = () => {
  const { apiFetch, user } = useApp();
  const [joinCode, setJoinCode] = useState('');
  const [classes, setClasses] = useState<ClassRoomSummary[]>([]);
  const [assignments, setAssignments] = useState<AssignmentSummary[]>([]);
  const [labNotes, setLabNotes] = useState<Array<{ id: string; experimentType: string; title: string; observations: string; createdAt: string }>>([]);
  const [activeAssignment, setActiveAssignment] = useState<AssignmentSummary | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [cRes, aRes, nRes] = await Promise.all([
        apiFetch<{ classes: ClassRoomSummary[] }>('/api/classes'),
        apiFetch<{ assignments: AssignmentSummary[] }>('/api/assignments'),
        apiFetch<{ notes: typeof labNotes }>('/api/lab-notes'),
      ]);
      setClasses(cRes.classes);
      setAssignments(aRes.assignments);
      setLabNotes(nRes.notes);
    } catch {
      // ignore
    }
  }, [apiFetch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleJoinClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    try {
      const res = await apiFetch<{ classRoom: { name: string } }>('/api/classes/join', {
        method: 'POST',
        body: JSON.stringify({ joinCode }),
      });
      setJoinCode('');
      setStatusMsg(`Joined classroom "${res.classRoom.name}".`);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to join class.');
    }
  };

  const handleSubmitAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAssignment) return;
    setError(null);
    try {
      const res = await apiFetch<{ submission: { totalScore: number; maxScore: number } }>(
        `/api/assignments/${activeAssignment.id}/submit`,
        {
          method: 'POST',
          body: JSON.stringify({
            answers: activeAssignment.questions.map((q) => ({
              questionId: q.id,
              studentAnswer: answers[q.id] ?? '',
            })),
          }),
        }
      );
      setStatusMsg(`Assignment submitted! Initial auto-graded score: ${res.submission.totalScore}/${res.submission.maxScore}.`);
      setActiveAssignment(null);
      setAnswers({});
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed.');
    }
  };

  const handleDeleteNote = async (id: string) => {
    await apiFetch(`/api/lab-notes/${id}`, { method: 'DELETE' });
    setLabNotes((prev) => prev.filter((n) => n.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
        <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
          Student Classroom · {user?.fullName}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Join classes via teacher code, complete assignments, and review your ChemLab 360 notebook.
        </p>
      </div>

      {statusMsg && (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
          {statusMsg}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <Card className="p-5 space-y-3">
            <h2 className="font-display text-base font-semibold">Join a Classroom</h2>
            <form onSubmit={handleJoinClass} className="flex gap-2">
              <Input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="Enter code (e.g. CHEM12A)"
                className="font-mono uppercase"
                required
              />
              <Button type="submit">Join</Button>
            </form>
          </Card>

          <Card className="p-5 space-y-3">
            <h2 className="font-display text-base font-semibold">My Enrolled Classes</h2>
            {classes.length === 0 ? (
              <p className="text-xs text-slate-500">Not enrolled in any class yet.</p>
            ) : (
              classes.map((c) => (
                <div key={c.id} className="rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-800">
                  <div className="font-semibold text-sm">{c.name}</div>
                  <div className="text-slate-500 dark:text-slate-400">
                    Class {c.classLevel} · Teacher: {c.teacherName}
                  </div>
                </div>
              ))
            )}
          </Card>

          <Card className="p-5 space-y-3">
            <h2 className="font-display text-base font-semibold">Saved Lab Notebook</h2>
            {labNotes.length === 0 ? (
              <p className="text-xs text-slate-500">Save observations from ChemLab 360 to see them here.</p>
            ) : (
              labNotes.map((n) => (
                <div key={n.id} className="rounded-lg border border-slate-200 p-3 text-xs space-y-1 dark:border-slate-800">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold">{n.title}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteNote(n.id)}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      aria-label="Delete lab note"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400">{n.observations}</p>
                </div>
              ))
            )}
          </Card>
        </div>

        <Card className="p-5 lg:col-span-7 space-y-4">
          <h2 className="font-display text-lg font-bold">My Class Assignments</h2>
          {activeAssignment ? (
            <form onSubmit={handleSubmitAssignment} className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
                <div>
                  <div className="font-semibold">{activeAssignment.title}</div>
                  <div className="text-xs text-slate-500">{activeAssignment.className}</div>
                </div>
                <Button size="sm" variant="ghost" type="button" onClick={() => setActiveAssignment(null)}>
                  Back
                </Button>
              </div>
              {activeAssignment.questions.map((q, idx) => (
                <div key={q.id} className="rounded-lg border border-slate-200 p-4 space-y-2.5 dark:border-slate-800">
                  <div className="text-xs text-slate-500">Q{idx + 1} · {q.marks} mark(s)</div>
                  <p className="text-sm font-medium">{q.promptEn}</p>
                  {q.optionsEn ? (
                    <div className="space-y-1.5">
                      {q.optionsEn.map((opt, oi) => (
                        <label key={oi} className="flex items-center gap-2 text-xs cursor-pointer">
                          <input
                            type="radio"
                            name={`asg-${q.id}`}
                            checked={answers[q.id] === String(oi)}
                            onChange={() => setAnswers((p) => ({ ...p, [q.id]: String(oi) }))}
                            className="accent-indigo-600"
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <Input
                      value={answers[q.id] ?? ''}
                      onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                      placeholder="Enter your answer..."
                    />
                  )}
                </div>
              ))}
              <Button type="submit">Submit Assignment</Button>
            </form>
          ) : assignments.length === 0 ? (
            <p className="text-sm text-slate-500">No assignments yet. Join a class using your teacher’s code.</p>
          ) : (
            <div className="space-y-3">
              {assignments.map((a) => (
                <div key={a.id} className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 dark:border-slate-800">
                  <div>
                    <div className="font-semibold text-sm">{a.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {a.className} · Due {a.dueDate} · {a.questions.length} question(s)
                    </div>
                    {a.mySubmission && (
                      <div className="mt-1 text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                        Score: {a.mySubmission.totalScore}/{a.mySubmission.maxScore} · {a.mySubmission.teacherFeedback}
                      </div>
                    )}
                  </div>
                  <Button size="sm" variant={a.mySubmission ? 'outline' : 'primary'} onClick={() => setActiveAssignment(a)}>
                    {a.mySubmission ? 'Resubmit' : 'Attempt'}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

// ================= ADMIN CONSOLE =================
const AdminConsole: React.FC = () => {
  const { apiFetch } = useApp();
  const [curriculum, setCurriculum] = useState<CurriculumUnit[]>(INITIAL_CURRICULUM);
  const [users, setUsers] = useState<Array<{ id: string; fullName: string; email: string; role: string }>>([]);
  const [translations, setTranslations] = useState<Array<{ key: string; en: string; ta: string; verified: boolean }>>([]);
  const [unreviewedQs, setUnreviewedQs] = useState<Array<{ id: string; promptEn: string; classLevel: number }>>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const loadAdmin = useCallback(async () => {
    try {
      const [cur, ov] = await Promise.all([
        apiFetch<{ units: CurriculumUnit[] }>('/api/curriculum'),
        apiFetch<{
          users: typeof users;
          translationReviews: typeof translations;
          unreviewedQuestions: typeof unreviewedQs;
        }>('/api/admin/overview'),
      ]);
      setCurriculum(cur.units);
      setUsers(ov.users);
      setTranslations(ov.translationReviews);
      setUnreviewedQs(ov.unreviewedQuestions);
    } catch {
      // ignore
    }
  }, [apiFetch]);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  const togglePublish = async (unit: CurriculumUnit) => {
    await apiFetch(`/api/admin/curriculum/${unit.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ published: !unit.published }),
    });
    setMsg(`Updated publication status for Unit ${unit.unitNumber}.`);
    loadAdmin();
  };

  const verifyTranslation = async (key: string) => {
    await apiFetch(`/api/admin/translations/${key}`, {
      method: 'PATCH',
      body: JSON.stringify({ verified: true }),
    });
    setMsg(`Marked translation "${key}" as verified.`);
    loadAdmin();
  };

  const approveQuestion = async (id: string) => {
    await apiFetch(`/api/admin/questions/${id}/approve`, { method: 'PATCH' });
    setMsg('AI-drafted question approved for student practice.');
    loadAdmin();
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
        <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
          Admin Curriculum &amp; Verification Console
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {CURRICULUM_METADATA.textbookEdition} · Manage unit publication, Tamil terminology verification, and AI review queue.
        </p>
      </div>

      {msg && (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5 space-y-3">
          <h2 className="font-display text-base font-semibold">Tamil Translation Verification Queue</h2>
          {translations.map((tr) => (
            <div key={tr.key} className="rounded-lg border border-slate-200 p-3 text-xs space-y-1.5 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="font-mono font-semibold">{tr.key}</span>
                {tr.verified ? (
                  <span className="text-emerald-700 dark:text-emerald-400 font-medium">Verified</span>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => verifyTranslation(tr.key)}>
                    Verify Tamil Term
                  </Button>
                )}
              </div>
              <div className="text-slate-600 dark:text-slate-400">EN: {tr.en}</div>
              <div>TA: {tr.ta}</div>
            </div>
          ))}
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="font-display text-base font-semibold">AI-Generated Content Review Queue</h2>
          {unreviewedQs.length === 0 ? (
            <p className="text-xs text-slate-500">All questions in the bank are teacher-verified.</p>
          ) : (
            unreviewedQs.map((q) => (
              <div key={q.id} className="rounded-lg border border-slate-200 p-3 text-xs flex justify-between gap-3 dark:border-slate-800">
                <span>Class {q.classLevel}: {q.promptEn}</span>
                <Button size="sm" onClick={() => approveQuestion(q.id)}>Approve</Button>
              </div>
            ))
          )}

          <h2 className="pt-4 font-display text-base font-semibold border-t border-slate-200 dark:border-slate-800">
            Users &amp; Roles ({users.length})
          </h2>
          <div className="space-y-1.5 text-xs">
            {users.map((u) => (
              <div key={u.id} className="flex justify-between border-b border-slate-100 py-1.5 dark:border-slate-800">
                <span>{u.fullName} ({u.email})</span>
                <span className="font-mono uppercase text-indigo-700 dark:text-cyan-400">{u.role}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-5 space-y-3">
        <h2 className="font-display text-base font-semibold">Curriculum Publication Status (30 Units)</h2>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {curriculum.map((u) => (
            <div key={u.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 p-2.5 text-xs dark:border-slate-800">
              <div className="truncate">
                <span className="font-semibold">C{u.classLevel} U{u.unitNumber}:</span> {u.titleEn}
              </div>
              <Button size="sm" variant={u.published ? 'outline' : 'secondary'} onClick={() => togglePublish(u)}>
                {u.published ? 'Published' : 'Hidden'}
              </Button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
