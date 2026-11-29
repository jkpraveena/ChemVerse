import React, { useState } from 'react';
import {
  Atom,
  ArrowRight,
  BookOpen,
  FlaskConical,
  GraduationCap,
  LineChart,
  Scale,
  Sparkles,
  Box,
} from 'lucide-react';
import { ELEMENTS, getElectronConfiguration } from '../chemistry-core';
import { CURRICULUM_METADATA } from '../data/curriculum';
import { useApp, type AppRoute } from '../context/AppContext';
import { t } from '../i18n/translations';
import { Button, Card } from '../components/ui/Primitives';

const HERO_ELEMENT_NUMBERS = [1, 6, 7, 8, 11, 17, 24, 26, 29, 47, 54, 79];

const MODULES: Array<{
  route: AppRoute;
  titleEn: string;
  titleTa: string;
  descEn: string;
  descTa: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    route: 'atomlab',
    titleEn: 'AtomLab',
    titleTa: 'AtomLab · அணு ஆய்வகம்',
    descEn: 'Interactive 118-element periodic table, Bohr shell models, Aufbau orbital boxes, and periodic trend charts.',
    descTa: '118 தனிமங்களின் ஆவர்த்தன அட்டவணை, போர் அணு மாதிரி, ஆஃபா ஆர்பிட்டால் மற்றும் ஆவர்த்தன போக்கு வரைபடங்கள்.',
    icon: Atom,
  },
  {
    route: 'moleculex',
    titleEn: 'MoleculeX 3D',
    titleTa: 'MoleculeX · முப்பரிமாண மூலக்கூறு',
    descEn: 'Three.js 3D & 2D VSEPR molecular structures, hybridization, bond angles, lone pairs, and dipole polarity.',
    descTa: '3D மற்றும் 2D VSEPR மூலக்கூறு வடிவங்கள், இனக்கலப்பு, பிணைப்புக் கோணங்கள் மற்றும் முனைவுத்தன்மை.',
    icon: Box,
  },
  {
    route: 'reactionverse',
    titleEn: 'ReactionVerse',
    titleTa: 'ReactionVerse · வினை சமன்படுத்தி',
    descEn: 'Exact stoichiometric & ionic charge balancer, oxidation states, and Class 11/12 organic name reactions.',
    descTa: 'துல்லிய சமன்பாடு மற்றும் மின்சுமை சமன்படுத்தி, ஆக்ஸிஜனேற்ற எண்கள் மற்றும் கரிம வினை வழிமுறைகள்.',
    icon: Scale,
  },
  {
    route: 'chemlab360',
    titleEn: 'ChemLab 360',
    titleTa: 'ChemLab 360 · மெய்நிகர் ஆய்வகம்',
    descEn: 'Live acid-base titration workbench with burette, indicator shifts, pH curve, electrochemistry, and lab notebook.',
    descTa: 'அமில-கார தரம் பார்த்தல், pH வளைகோடு, மின்வேதியியல் மின்கலம் மற்றும் டிஜிட்டல் ஆய்வகக் குறிப்பேடு.',
    icon: FlaskConical,
  },
  {
    route: 'chemgraph',
    titleEn: 'ChemGraph',
    titleTa: 'ChemGraph · வேதியியல் வரைபடங்கள்',
    descEn: 'Interactive Plotly curves for reaction kinetics, Arrhenius, thermodynamics ΔG, equilibrium, and Nernst.',
    descTa: 'வினைவேகவியல், அர்ஹீனியஸ், வெப்ப இயக்கவியல் ΔG, சமநிலை மற்றும் நெர்ன்ஸ்ட் வரைபடங்கள்.',
    icon: LineChart,
  },
  {
    route: 'chemquest',
    titleEn: 'ChemQuest & Teacher Studio',
    titleTa: 'ChemQuest & ஆசிரியர் பணிமனை',
    descEn: 'Server-graded chapter quizzes, board-exam practice, class join codes, analytics, and printable worksheets.',
    descTa: 'பாடவாரியான தேர்வுகள், வகுப்புக் குறியீடுகள், மதிப்பெண் பகுப்பாய்வு மற்றும் அச்சிடக்கூடிய பயிற்சித்தாள்கள்.',
    icon: GraduationCap,
  },
];

export const HomeView: React.FC = () => {
  const { locale, navigate, user, setAuthModalOpen } = useApp();
  const [featuredZ, setFeaturedZ] = useState<number>(24); // Chromium (classic Class 11/12 exception)
  const featuredEl = ELEMENTS.find((e) => e.atomicNumber === featuredZ) ?? ELEMENTS[0];
  const featuredCfg = getElectronConfiguration(featuredEl.atomicNumber);

  return (
    <div className="space-y-12">
      {/* Hero Section: Asymmetric 2-column with Interactive Periodic Preview */}
      <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
        <div className="flex flex-col justify-between gap-6 lg:col-span-7">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-indigo-700 dark:text-cyan-400">
              <span>{CURRICULUM_METADATA.board}</span>
              <span aria-hidden="true">·</span>
              <span>{CURRICULUM_METADATA.academicYear}</span>
            </div>

            <h1 className="font-display text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl lg:text-5xl text-balance leading-[1.15]">
              {t('heroTitle', locale)}
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              {t('heroSubtitle', locale)}
              {locale === 'ta' && (
                <span className="ml-2 text-xs text-amber-700 dark:text-amber-400">
                  ({t('pendingVerification', locale)})
                </span>
              )}
            </p>
          </div>

          {/* Primary Class 11 & Class 12 Entry Points */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => navigate('curriculum', { classLevel: 11 })}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-cyan-500 cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Vol I &amp; II · 15 Units
                </span>
                <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-600 dark:group-hover:text-cyan-400" />
              </div>
              <div className="mt-3">
                <div className="font-display text-lg font-semibold text-slate-950 dark:text-white">
                  {t('exploreClass11', locale)}
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {locale === 'ta'
                    ? 'குவாண்டம் மாதிரி, ஆவர்த்தன விதி, வெப்ப இயக்கவியல், வேதிப் பிணைப்பு & ஹைட்ரோகார்பன்கள்'
                    : 'Atomic Structure, Periodic Trends, Thermodynamics, Equilibrium & Organic Foundations'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate('curriculum', { classLevel: 12 })}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-cyan-500 cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Vol I &amp; II · 15 Units
                </span>
                <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-600 dark:group-hover:text-cyan-400" />
              </div>
              <div className="mt-3">
                <div className="font-display text-lg font-semibold text-slate-950 dark:text-white">
                  {t('exploreClass12', locale)}
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {locale === 'ta'
                    ? 'அணைவு வேதியியல், வினைவேகவியல், அயனிச் சமநிலை, மின் வேதியியல் & கார்பனைல் சேர்மங்கள்'
                    : 'Coordination Chemistry, Kinetics, Ionic Equilibrium, Electrochemistry & Carbonyls'}
                </p>
              </div>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button size="lg" variant="primary" onClick={() => navigate('chemlab360')}>
              <FlaskConical className="h-4 w-4" />
              <span>{locale === 'ta' ? 'மெய்நிகர் ஆய்வகத்தைத் திற' : 'Launch Titration Lab'}</span>
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => (user ? navigate('workspace') : setAuthModalOpen(true))}
            >
              <BookOpen className="h-4 w-4" />
              <span>
                {user
                  ? locale === 'ta'
                    ? 'என் பணியிடம்'
                    : 'Open Workspace'
                  : locale === 'ta'
                    ? 'ஆசிரியர் / மாணவர் உள்நுழைவு'
                    : 'Teacher & Student Sign In'}
              </span>
            </Button>
          </div>
        </div>

        {/* Interactive Periodic-Table-Inspired Hero Stage */}
        <Card className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-5 bg-slate-900 text-slate-100 border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <span className="text-xs font-medium text-cyan-400">
              {locale === 'ta' ? 'ஊடாடும் தனிம ஆய்வு' : 'Interactive Element Spotlight'}
            </span>
            <button
              type="button"
              onClick={() => navigate('atomlab')}
              className="text-xs text-slate-300 hover:text-white underline underline-offset-4 cursor-pointer"
            >
              {locale === 'ta' ? 'முழு அட்டவணை →' : 'Full 118-Element Table →'}
            </button>
          </div>

          {/* Selected Element Readout */}
          <div className="my-4 grid grid-cols-12 items-center gap-4">
            <div className="col-span-4 flex aspect-square flex-col justify-between rounded-xl border border-cyan-500/40 bg-slate-950 p-3">
              <div className="flex items-center justify-between text-xs font-mono tabular-nums text-cyan-300">
                <span>{featuredEl.atomicNumber}</span>
                <span>{featuredEl.block}-blk</span>
              </div>
              <div className="text-center font-display text-4xl font-bold text-white">
                {featuredEl.symbol}
              </div>
              <div className="truncate text-center text-[11px] font-mono tabular-nums text-slate-400">
                {featuredEl.atomicMass.toFixed(2)} u
              </div>
            </div>

            <div className="col-span-8 space-y-2">
              <div>
                <h2 className="font-display text-xl font-semibold text-white">
                  {locale === 'ta' ? featuredEl.tamilName : featuredEl.name}
                </h2>
                <p className="text-xs text-slate-400">
                  {locale === 'ta' ? featuredEl.name : featuredEl.tamilName}
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  Group {featuredEl.group}, Period {featuredEl.period}
                </p>
              </div>
              <div className="rounded-lg bg-slate-950/90 px-3 py-2 font-mono text-xs text-cyan-200 tabular-nums">
                {featuredCfg.condensedConfig}
                {featuredCfg.isException && (
                  <span className="ml-2 text-amber-300">(Aufbau exception)</span>
                )}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300 font-mono tabular-nums">
                <span>IE₁: {featuredEl.ionizationEnergy ?? '—'} kJ/mol</span>
                <span>EN: {featuredEl.electronegativity ?? '—'}</span>
                <span>μ: {featuredCfg.magneticMomentBM} BM</span>
              </div>
            </div>
          </div>

          {/* Clickable Periodic Tile Selector */}
          <div>
            <div className="mb-2 text-[11px] text-slate-400">
              {locale === 'ta' ? 'தனிமத்தைத் தேர்ந்தெடுக்கவும்:' : 'Select an element tile to inspect:'}
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {HERO_ELEMENT_NUMBERS.map((z) => {
                const el = ELEMENTS.find((e) => e.atomicNumber === z)!;
                const active = z === featuredZ;
                return (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setFeaturedZ(z)}
                    className={`rounded-lg border p-2 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-cyan-400 bg-cyan-500/15 text-white'
                        : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="text-[10px] font-mono tabular-nums text-slate-400">{el.atomicNumber}</div>
                    <div className="font-display text-sm font-bold">{el.symbol}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </Card>
      </section>

      {/* Curriculum & Data Provenance Strip */}
      <section className="grid grid-cols-2 gap-4 border-y border-slate-200 py-5 dark:border-slate-800 sm:grid-cols-4">
        <div>
          <div className="font-mono text-2xl font-bold tabular-nums text-slate-950 dark:text-white">30</div>
          <div className="text-xs text-slate-600 dark:text-slate-400">
            {locale === 'ta' ? 'சமச்சீர் பாட அலகுகள் (11 & 12)' : 'Samacheer Kalvi Units (Class 11 & 12)'}
          </div>
        </div>
        <div>
          <div className="font-mono text-2xl font-bold tabular-nums text-slate-950 dark:text-white">118</div>
          <div className="text-xs text-slate-600 dark:text-slate-400">
            {locale === 'ta' ? 'IUPAC தனிமங்கள் & எலக்ட்ரான் அமைப்பு' : 'IUPAC Elements & NIST Configurations'}
          </div>
        </div>
        <div>
          <div className="font-mono text-2xl font-bold tabular-nums text-slate-950 dark:text-white">14</div>
          <div className="text-xs text-slate-600 dark:text-slate-400">
            {locale === 'ta' ? '3D / 2D VSEPR மூலக்கூறுகள்' : '3D / 2D VSEPR Syllabus Molecules'}
          </div>
        </div>
        <div>
          <div className="font-mono text-2xl font-bold tabular-nums text-slate-950 dark:text-white">6</div>
          <div className="text-xs text-slate-600 dark:text-slate-400">
            {locale === 'ta' ? 'மெய்நிகர் வேதியியல் ஆய்வகங்கள்' : 'Interactive Virtual Lab Experiments'}
          </div>
        </div>
      </section>

      {/* Integrated Modules Grid */}
      <section className="space-y-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
              {locale === 'ta' ? 'ஒருங்கிணைந்த கற்றல் மற்றும் கற்பித்தல் தொகுதிகள்' : 'Integrated Scientific Learning Modules'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {locale === 'ta'
                ? 'அனைத்து அறிவியல் கணக்கீடுகளும் துல்லியமான கணித-வேதியியல் இயந்திரத்தால் செயல்படுகின்றன.'
                : 'Every calculation runs deterministically in our verified chemistry-core engine—never fabricated or guessed.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('chemmentor')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 hover:underline dark:text-cyan-400 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{locale === 'ta' ? 'ChemMentor AI (விருப்பத் துணை)' : 'Open Optional ChemMentor AI'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.route}
                type="button"
                onClick={() => navigate(mod.route)}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-cyan-500 cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-indigo-700 dark:bg-slate-800 dark:text-cyan-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-600 dark:group-hover:text-cyan-400" />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-semibold text-slate-950 dark:text-white">
                    {locale === 'ta' ? mod.titleTa : mod.titleEn}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {locale === 'ta' ? mod.descTa : mod.descEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
