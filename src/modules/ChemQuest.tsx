import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, HelpCircle, Play, RotateCcw, XCircle } from 'lucide-react';
import { INITIAL_CURRICULUM } from '../data/curriculum';
import { useApp } from '../context/AppContext';
import { PlotlyChart } from '../components/PlotlyChart';
import { Button, Card, Input, Select, SegmentedControl } from '../components/ui/Primitives';

interface ClientQuestion {
  id: string;
  classLevel: 11 | 12;
  unitId: string;
  type: 'mcq' | 'numerical' | 'assertion-reason' | 'short-answer' | 'long-answer';
  difficulty: 'easy' | 'medium' | 'hard';
  marks: number;
  promptEn: string;
  promptTa: string;
  tamilVerified: boolean;
  optionsEn?: string[];
  optionsTa?: string[];
  boardExamPattern?: boolean;
}

interface GradedResult {
  questionId: string;
  studentAnswer: string;
  isCorrect: boolean | null;
  earnedMarks: number;
  maxMarks: number;
  correctAnswer: string;
  explanationEn: string;
  explanationTa: string;
}

interface QuizAttempt {
  id: string;
  unitId: string;
  classLevel: 11 | 12;
  score: number;
  maxScore: number;
  percentage: number;
  completedAt: string;
}

export const ChemQuest: React.FC = () => {
  const { locale, selectedClass, setSelectedClass, selectedUnitId, user, apiFetch } = useApp();
  const [questions, setQuestions] = useState<ClientQuestion[]>([]);
  const [unitFilter, setUnitFilter] = useState<string>(selectedUnitId ?? 'all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | ClientQuestion['type']>('all');
  const [boardOnly, setBoardOnly] = useState(false);

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [gradedResults, setGradedResults] = useState<{
    score: number;
    maxScore: number;
    percentage: number;
    results: GradedResult[];
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Timed quiz mode
  const [timedMode, setTimedMode] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);

  useEffect(() => {
    if (selectedUnitId) setUnitFilter(selectedUnitId);
  }, [selectedUnitId]);

  useEffect(() => {
    apiFetch<{ questions: ClientQuestion[] }>(`/api/questions?classLevel=${selectedClass}`)
      .then((res) => setQuestions(res.questions ?? []))
      .catch(() => setQuestions([]));
  }, [selectedClass, apiFetch]);

  useEffect(() => {
    if (!user) {
      setAttempts([]);
      return;
    }
    apiFetch<{ attempts: QuizAttempt[] }>('/api/quizzes/my-progress')
      .then((d) => setAttempts(d.attempts ?? []))
      .catch(() => {});
  }, [user, apiFetch, gradedResults]);

  useEffect(() => {
    if (!timedMode || secondsLeft <= 0 || gradedResults) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timedMode, secondsLeft, gradedResults]);

  const classUnits = useMemo(
    () => INITIAL_CURRICULUM.filter((u) => u.classLevel === selectedClass),
    [selectedClass]
  );

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (unitFilter !== 'all' && q.unitId !== unitFilter) return false;
      if (difficultyFilter !== 'all' && q.difficulty !== difficultyFilter) return false;
      if (typeFilter !== 'all' && q.type !== typeFilter) return false;
      if (boardOnly && !q.boardExamPattern) return false;
      return true;
    });
  }, [questions, unitFilter, difficultyFilter, typeFilter, boardOnly]);

  const startTimedQuiz = () => {
    setGradedResults(null);
    setAnswers({});
    setTimedMode(true);
    setSecondsLeft(Math.max(120, filteredQuestions.length * 90));
  };

  const handleSubmitQuiz = async () => {
    if (filteredQuestions.length === 0) return;
    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        unitId: unitFilter === 'all' ? 'mixed' : unitFilter,
        classLevel: selectedClass,
        answers: filteredQuestions.map((q) => ({
          questionId: q.id,
          answer: answers[q.id] ?? '',
        })),
      };
      const res = await apiFetch<{
        score: number;
        maxScore: number;
        percentage: number;
        results: GradedResult[];
      }>('/api/quizzes/attempt', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setGradedResults(res);
      setTimedMode(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to grade quiz.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetQuiz = () => {
    setAnswers({});
    setGradedResults(null);
    setTimedMode(false);
    setSecondsLeft(0);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 dark:border-slate-800 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white sm:text-3xl">
            {locale === 'ta' ? 'ChemQuest · பாடவாரியான வினா வங்கி & தேர்வு' : 'ChemQuest · Question Bank & Practice Tests'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Answer keys remain protected on the server until submission. Supports MCQ, Numerical, Assertion-Reason &amp; Descriptive practice.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <SegmentedControl
            value={String(selectedClass)}
            onChange={(v) => {
              setSelectedClass(Number(v) as 11 | 12);
              setUnitFilter('all');
              resetQuiz();
            }}
            options={[
              { value: '11', label: 'Class 11' },
              { value: '12', label: 'Class 12' },
            ]}
          />
          {timedMode ? (
            <div className="inline-flex items-center gap-2 rounded-lg border border-indigo-300 bg-indigo-50 px-3 py-2 font-mono text-sm font-bold tabular-nums text-indigo-800 dark:border-cyan-700 dark:bg-cyan-950/50 dark:text-cyan-300">
              <Clock className="h-4 w-4" />
              <span>{formatTimer(secondsLeft)}</span>
            </div>
          ) : (
            <Button size="sm" variant="outline" onClick={startTimedQuiz} disabled={filteredQuestions.length === 0}>
              <Play className="h-3.5 w-3.5" />
              <span>Start Timed Quiz</span>
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4 grid grid-cols-1 gap-3 sm:grid-cols-4 items-end">
        <div>
          <label className="mb-1 block text-xs font-medium">Unit</label>
          <Select value={unitFilter} onChange={(e) => { setUnitFilter(e.target.value); resetQuiz(); }}>
            <option value="all">All Class {selectedClass} Units</option>
            {classUnits.map((u) => (
              <option key={u.id} value={u.id}>
                Unit {u.unitNumber}: {locale === 'ta' ? u.titleTa : u.titleEn}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">Difficulty</label>
          <Select value={difficultyFilter} onChange={(e) => setDifficultyFilter(e.target.value as typeof difficultyFilter)}>
            <option value="all">All Levels</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </Select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">Question Format</label>
          <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}>
            <option value="all">All Types</option>
            <option value="mcq">MCQ</option>
            <option value="numerical">Numerical</option>
            <option value="assertion-reason">Assertion–Reason</option>
            <option value="short-answer">Short Answer (2–3M)</option>
            <option value="long-answer">Long Answer (5M)</option>
          </Select>
        </div>

        <label className="flex items-center gap-2 text-xs font-medium cursor-pointer pb-2.5">
          <input
            type="checkbox"
            checked={boardOnly}
            onChange={(e) => setBoardOnly(e.target.checked)}
            className="accent-indigo-600"
          />
          <span>Board-Exam Pattern Only</span>
        </label>
      </Card>

      {error && (
        <div className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Score Summary Banner */}
      {gradedResults && (
        <Card className="p-5 border-indigo-300 bg-indigo-50/50 dark:border-cyan-800 dark:bg-cyan-950/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-indigo-700 dark:text-cyan-400">
              Server-Verified Assessment Result
            </div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums">
              {gradedResults.score} / {gradedResults.maxScore} marks ({gradedResults.percentage}%)
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Objective &amp; numerical items were graded automatically; self-compare descriptive answers against the official rubric below.
            </p>
          </div>
          <Button variant="outline" onClick={resetQuiz}>
            <RotateCcw className="h-4 w-4" />
            <span>Retry Set</span>
          </Button>
        </Card>
      )}

      {/* Questions List */}
      {filteredQuestions.length === 0 ? (
        <Card className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          No questions match the selected filters. Try choosing All Units or All Types.
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredQuestions.map((q, idx) => {
            const resItem = gradedResults?.results.find((r) => r.questionId === q.id);
            const options = locale === 'ta' && q.optionsTa ? q.optionsTa : q.optionsEn;

            return (
              <Card key={q.id} className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    Q{idx + 1} · {q.type.toUpperCase()} · Difficulty: {q.difficulty} · {q.marks} mark(s)
                    {q.boardExamPattern && ' · Board Exam Pattern'}
                  </span>
                  <span>
                    {q.tamilVerified ? '' : locale === 'ta' ? 'தமிழ் சரிபார்ப்பு நிலுவையில்' : ''}
                  </span>
                </div>

                <p className="whitespace-pre-line text-sm font-medium leading-relaxed text-slate-950 dark:text-white">
                  {locale === 'ta' ? q.promptTa : q.promptEn}
                </p>

                {(q.type === 'mcq' || q.type === 'assertion-reason') && options && (
                  <div className="space-y-2">
                    {options.map((opt, optIdx) => {
                      const val = String(optIdx);
                      const checked = answers[q.id] === val;
                      return (
                        <label
                          key={optIdx}
                          className={`flex items-start gap-3 rounded-lg border p-3 text-sm cursor-pointer transition-colors ${
                            checked
                              ? 'border-indigo-600 bg-indigo-50/70 dark:border-cyan-500 dark:bg-cyan-950/30'
                              : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                          }`}
                        >
                          <input
                            type="radio"
                            name={q.id}
                            value={val}
                            disabled={Boolean(gradedResults)}
                            checked={checked}
                            onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: val }))}
                            className="mt-1 accent-indigo-600"
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {q.type === 'numerical' && (
                  <div className="max-w-xs">
                    <Input
                      type="text"
                      disabled={Boolean(gradedResults)}
                      value={answers[q.id] ?? ''}
                      onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                      placeholder="Enter numeric value (e.g. 0.40)"
                      className="font-mono"
                    />
                  </div>
                )}

                {(q.type === 'short-answer' || q.type === 'long-answer') && (
                  <textarea
                    rows={q.type === 'long-answer' ? 4 : 3}
                    disabled={Boolean(gradedResults)}
                    value={answers[q.id] ?? ''}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder="Write your chemical reasoning, equations, and explanation..."
                    className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                )}

                {/* Post-submission Feedback & Protected Explanation */}
                {resItem && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-1.5 dark:border-slate-800 dark:bg-slate-950">
                    <div className="flex items-center gap-2 font-semibold">
                      {resItem.isCorrect === true ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          <span className="text-emerald-700 dark:text-emerald-400">
                            Correct (+{resItem.earnedMarks}/{resItem.maxMarks})
                          </span>
                        </>
                      ) : resItem.isCorrect === false ? (
                        <>
                          <XCircle className="h-4 w-4 text-rose-600" />
                          <span className="text-rose-700 dark:text-rose-400">
                            Incorrect (0/{resItem.maxMarks}) · Correct answer:{' '}
                            {options && options[Number(resItem.correctAnswer)]
                              ? options[Number(resItem.correctAnswer)]
                              : resItem.correctAnswer}
                          </span>
                        </>
                      ) : (
                        <>
                          <HelpCircle className="h-4 w-4 text-indigo-600 dark:text-cyan-400" />
                          <span className="text-indigo-700 dark:text-cyan-300">
                            Descriptive Rubric ({resItem.maxMarks} marks)
                          </span>
                        </>
                      )}
                    </div>
                    <p className="leading-relaxed text-slate-700 dark:text-slate-300">
                      {locale === 'ta' ? resItem.explanationTa : resItem.explanationEn}
                    </p>
                  </div>
                )}
              </Card>
            );
          })}

          {!gradedResults && (
            <div className="flex justify-end">
              <Button size="lg" onClick={handleSubmitQuiz} disabled={submitting}>
                {submitting ? 'Grading on Server...' : 'Submit Answers for Grading'}
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Personal Performance Analytics */}
      {user && attempts.length > 0 && (
        <Card className="p-5 space-y-3">
          <h2 className="font-display text-lg font-semibold">My Recent Quiz Progress</h2>
          <PlotlyChart
            height={250}
            data={[
              {
                x: attempts.map((a, i) => `Attempt ${i + 1} (${a.unitId})`),
                y: attempts.map((a) => a.percentage),
                type: 'bar',
                marker: { color: '#4338CA' },
              },
            ]}
            layout={{
              yaxis: { title: { text: 'Score (%)' }, range: [0, 100] },
            }}
          />
        </Card>
      )}
    </div>
  );
};
