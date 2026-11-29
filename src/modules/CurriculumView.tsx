import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { CURRICULUM_METADATA, INITIAL_CURRICULUM, type CurriculumUnit, type ModuleKey } from '../data/curriculum';
import { useApp, type AppRoute } from '../context/AppContext';
import { isRouteEnabled } from '../config/features';
import { Card, KaTeXBlock, SegmentedControl } from '../components/ui/Primitives';

const MODULE_LABELS: Record<ModuleKey, string> = {
  atomlab: 'AtomLab',
  moleculex: 'MoleculeX 3D',
  reactionverse: 'ReactionVerse',
  chemlab360: 'ChemLab 360',
  chemgraph: 'ChemGraph',
  chemquest: 'ChemQuest Quiz',
};

export const CurriculumView: React.FC = () => {
  const { locale, selectedClass, setSelectedClass, selectedUnitId, setSelectedUnitId, navigate, apiFetch } = useApp();
  const [units, setUnits] = useState<CurriculumUnit[]>(INITIAL_CURRICULUM);
  const [volumeFilter, setVolumeFilter] = useState<'all' | '1' | '2'>('all');

  useEffect(() => {
    apiFetch<{ units: CurriculumUnit[] }>('/api/curriculum')
      .then((res) => {
        if (Array.isArray(res.units)) setUnits(res.units);
      })
      .catch(() => {});
  }, [apiFetch]);

  const filteredUnits = units.filter((u) => {
    if (u.classLevel !== selectedClass) return false;
    if (volumeFilter !== 'all' && String(u.volume) !== volumeFilter) return false;
    return true;
  });

  const activeUnit =
    filteredUnits.find((u) => u.id === selectedUnitId) ?? filteredUnits[0] ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-xs font-medium text-indigo-700 dark:text-cyan-400">
            {CURRICULUM_METADATA.board} · {CURRICULUM_METADATA.textbookEdition}
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-950 dark:text-white sm:text-3xl">
            {locale === 'ta'
              ? `வகுப்பு ${selectedClass} வேதியியல் பாடத்திட்டம்`
              : `Class ${selectedClass} Chemistry Curriculum`}
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {CURRICULUM_METADATA.sourceCitation} · Academic Year {CURRICULUM_METADATA.academicYear}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <SegmentedControl
            value={String(selectedClass)}
            onChange={(val) => {
              const cls = Number(val) as 11 | 12;
              setSelectedClass(cls);
              setSelectedUnitId(null);
            }}
            options={[
              { value: '11', label: locale === 'ta' ? 'வகுப்பு 11 (15 அலகுகள்)' : 'Class 11 (15 Units)' },
              { value: '12', label: locale === 'ta' ? 'வகுப்பு 12 (15 அலகுகள்)' : 'Class 12 (15 Units)' },
            ]}
          />
          <SegmentedControl
            value={volumeFilter}
            onChange={(v) => setVolumeFilter(v as 'all' | '1' | '2')}
            options={[
              { value: 'all', label: locale === 'ta' ? 'அனைத்தும்' : 'All Volumes' },
              { value: '1', label: 'Vol I' },
              { value: '2', label: 'Vol II' },
            ]}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Unit List */}
        <div className="space-y-2 lg:col-span-5">
          {filteredUnits.map((unit) => {
            const active = activeUnit?.id === unit.id;
            return (
              <button
                key={unit.id}
                type="button"
                onClick={() => setSelectedUnitId(unit.id)}
                className={`w-full rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-indigo-600 bg-indigo-50/70 dark:border-cyan-500 dark:bg-cyan-950/30'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    Vol {unit.volume} · Unit {unit.unitNumber}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    {unit.contentStatus === 'complete' ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-emerald-700 dark:text-emerald-400">Full Notes</span>
                      </>
                    ) : (
                      <>
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        <span>Syllabus Outline</span>
                      </>
                    )}
                  </span>
                </div>
                <div className="mt-1 font-display text-sm font-semibold text-slate-950 dark:text-white">
                  {locale === 'ta' ? unit.titleTa : unit.titleEn}
                </div>
              </button>
            );
          })}
        </div>

        {/* Unit Detail Workspace */}
        <div className="lg:col-span-7">
          {activeUnit ? (
            <Card className="p-6 space-y-6">
              <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>Class {activeUnit.classLevel}</span>
                  <span aria-hidden="true">·</span>
                  <span>Volume {activeUnit.volume}</span>
                  <span aria-hidden="true">·</span>
                  <span>Unit {activeUnit.unitNumber}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {activeUnit.tamilVerified
                      ? locale === 'ta'
                        ? 'சரிபார்க்கப்பட்ட தமிழ் தலைப்பு'
                        : 'SCERT Tamil Verified'
                      : locale === 'ta'
                        ? 'ஆசிரியர் சரிபார்ப்பு நிலுவையில்'
                        : 'Pending Teacher Verification'}
                  </span>
                </div>
                <h2 className="mt-2 font-display text-2xl font-bold text-slate-950 dark:text-white">
                  {locale === 'ta' ? activeUnit.titleTa : activeUnit.titleEn}
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {locale === 'ta' ? activeUnit.titleEn : activeUnit.titleTa}
                </p>
              </div>

              {/* Topics List */}
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {locale === 'ta' ? 'பாடத்திட்டத் தலைப்புகள்' : 'Official Syllabus Topics'}
                </h3>
                <ul className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(locale === 'ta' ? activeUnit.topicsTa : activeUnit.topicsEn).map((topic, idx) => (
                    <li
                      key={idx}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                    >
                      {idx + 1}. {topic}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Lesson Summary OR Transparent Outline Notice */}
              {activeUnit.contentStatus === 'complete' && activeUnit.summaryEn ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {locale === 'ta' ? 'முக்கியக் கருத்து சுருக்கம்' : 'Core Concept Summary'}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      {locale === 'ta' ? activeUnit.summaryTa : activeUnit.summaryEn}
                    </p>
                  </div>

                  {activeUnit.keyFormulasLatex && activeUnit.keyFormulasLatex.length > 0 && (
                    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
                      <div className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                        {locale === 'ta' ? 'முக்கியச் சமன்பாடுகள்' : 'Key Equations & Relations'}
                      </div>
                      <div className="space-y-2">
                        {activeUnit.keyFormulasLatex.map((tex, i) => (
                          <KaTeXBlock key={i} math={tex} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                  <div className="font-semibold">
                    {locale === 'ta'
                      ? 'பாடத்திட்ட கட்டமைப்பு தயார் நிலையில் உள்ளது'
                      : 'Syllabus Outline Ready for Teacher Content'}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed">
                    {locale === 'ta'
                      ? 'இந்த அலகின் அதிகாரப்பூர்வ தலைப்புகள் இணைக்கப்பட்டுள்ளன. விரிவான குறிப்புகளை ChemMentor AI அல்லது ஆசிரியர் பணிமனை மூலம் சரிபார்த்து சேர்க்கலாம்.'
                      : 'Official Samacheer Kalvi unit topics are structured here without fabricated explanations. Teachers can author notes or practice items via Teacher Studio, or explore the linked interactive tools below.'}
                  </p>
                </div>
              )}

              {/* Linked Interactive Modules */}
              <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                <div className="mb-2.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {locale === 'ta' ? 'தொடர்புடைய ஆய்வகங்கள் & வினாக்கள்' : 'Linked Interactive Labs & Practice'}
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeUnit.linkedModules.map((modKey) => {
                    const enabled = isRouteEnabled(modKey as AppRoute);
                    return (
                      <button
                        key={modKey}
                        type="button"
                        disabled={!enabled}
                        title={!enabled ? 'Coming soon' : undefined}
                        onClick={() => enabled && navigate(modKey as AppRoute, { classLevel: activeUnit.classLevel, unitId: activeUnit.id })}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium ${
                          enabled
                            ? 'border-slate-300 bg-white text-slate-800 hover:border-indigo-500 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-cyan-400 dark:hover:text-cyan-300 cursor-pointer'
                            : 'border-slate-200 bg-slate-100 text-slate-400 opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-600 cursor-not-allowed'
                        }`}
                      >
                        <span>{MODULE_LABELS[modKey]}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
};
