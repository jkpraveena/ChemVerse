import React, { useState } from 'react';
import { AlertCircle, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Button, Card, Input, Select, SegmentedControl } from '../components/ui/Primitives';

export const ChemMentorAI: React.FC = () => {
  const { locale, selectedClass, setSelectedClass, health, apiFetch } = useApp();
  const [mode, setMode] = useState<'explain' | 'practice-question' | 'worksheet' | 'misconception'>('explain');
  const [topic, setTopic] = useState('Ostwald Dilution Law & Common Ion Effect');
  const [studentWork, setStudentWork] = useState('');
  const [loading, setLoading] = useState(false);
  const [responseText, setResponseText] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setNotice(null);
    setResponseText(null);
    try {
      const res = await apiFetch<{
        configured: boolean;
        aiGenerated: boolean;
        requiresTeacherReview: boolean;
        content: string;
      }>('/api/ai/mentor', {
        method: 'POST',
        body: JSON.stringify({
          mode,
          classLevel: selectedClass,
          locale,
          topic,
          studentWork: mode === 'misconception' ? studentWork : undefined,
        }),
      });
      setResponseText(res.content);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to reach ChemMentor AI.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 dark:border-slate-800 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white sm:text-3xl">
            {locale === 'ta' ? 'ChemMentor AI · கற்பித்தல் துணை (விருப்பத்தேர்வு)' : 'ChemMentor AI · Optional Teaching Assistant'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Powered by server-side Gemini API when configured. Core calculators, 3D viewers, labs, and quizzes never depend on AI.
          </p>
        </div>

        <SegmentedControl
          value={String(selectedClass)}
          onChange={(v) => setSelectedClass(Number(v) as 11 | 12)}
          options={[
            { value: '11', label: 'Class 11' },
            { value: '12', label: 'Class 12' },
          ]}
        />
      </div>

      {!health.geminiConfigured && (
        <Card className="p-4 border-amber-300 bg-amber-50/70 text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
          <div className="flex items-start gap-3 text-xs">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">Optional Gemini API Key Not Configured</div>
              <p className="mt-1">
                Set <code className="font-mono">GEMINI_API_KEY</code> in the server environment (Settings &gt; Secrets) to enable live AI concept explanations and worksheet drafting. All deterministic ChemVerse modules work completely without it.
              </p>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-5 lg:col-span-5 space-y-4">
          <form onSubmit={handleGenerate} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium">Assistance Mode</label>
              <Select value={mode} onChange={(e) => setMode(e.target.value as typeof mode)}>
                <option value="explain">Explain Class {selectedClass} Concept</option>
                <option value="practice-question">Draft Practice Questions</option>
                <option value="worksheet">Draft Classroom Mini-Worksheet</option>
                <option value="misconception">Analyze Student Misconception</option>
              </Select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">Syllabus Topic</label>
              <Input
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., Nernst Equation or Aldol Condensation"
              />
            </div>

            {mode === 'misconception' && (
              <div>
                <label className="mb-1 block text-xs font-medium">Student Reasoning / Incorrect Answer (optional)</label>
                <textarea
                  rows={3}
                  value={studentWork}
                  onChange={(e) => setStudentWork(e.target.value)}
                  placeholder="Paste student explanation to diagnose misconceptions..."
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              <Sparkles className="h-4 w-4" />
              <span>{loading ? 'Generating...' : 'Generate Draft'}</span>
            </Button>
          </form>

          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Safety Rule: AI outputs are always flagged as AI-generated and must be reviewed by a teacher before publishing to students.
          </p>
        </Card>

        <Card className="p-5 lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold">Output</h2>
            {responseText && (
              <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                AI-Generated Draft · Teacher Review Required
              </span>
            )}
          </div>

          {notice && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
              {notice}
            </div>
          )}

          {responseText ? (
            <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-200">
              {responseText}
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
              Select a topic and mode on the left to generate a bilingual teaching draft.
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
