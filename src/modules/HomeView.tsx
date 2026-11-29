import React, { useState } from 'react';
import {
  Atom,
  ArrowRight,
  FlaskConical,
  GraduationCap,
  LineChart,
  Scale,
  Box,
} from 'lucide-react';
import { ELEMENTS, getElectronConfiguration } from '../chemistry-core';
import { useApp, type AppRoute } from '../context/AppContext';
import { t } from '../i18n/translations';
import { isRouteEnabled } from '../config/features';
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
    descEn: '118-element periodic table, Bohr shell models, orbital boxes, and periodic trend charts.',
    descTa: '118 தனிமங்களின் ஆவர்த்தன அட்டவணை, போர் அணு மாதிரி, ஆர்பிட்டால் மற்றும் போக்கு வரைபடங்கள்.',
    icon: Atom,
  },
  {
    route: 'moleculex',
    titleEn: 'MoleculeX 3D',
    titleTa: 'MoleculeX · முப்பரிமாண மூலக்கூறு',
    descEn: '3D & 2D VSEPR molecular structures, hybridization, bond angles, and polarity.',
    descTa: '3D மற்றும் 2D VSEPR மூலக்கூறு வடிவங்கள், இனக்கலப்பு, பிணைப்புக் கோணங்கள்.',
    icon: Box,
  },
  {
    route: 'reactionverse',
    titleEn: 'ReactionVerse',
    titleTa: 'ReactionVerse · வினை சமன்படுத்தி',
    descEn: 'Stoichiometric & ionic charge balancer, oxidation states, and reaction pathways.',
    descTa: 'சமன்பாடு மற்றும் மின்சுமை சமன்படுத்தி, ஆக்ஸிஜனேற்ற எண்கள் மற்றும் வினை வழிமுறைகள்.',
    icon: Scale,
  },
  {
    route: 'chemlab360',
    titleEn: 'ChemLab 360',
    titleTa: 'ChemLab 360 · மெய்நிகர் ஆய்வகம்',
    descEn: 'Acid-base titration workbench with burette, indicators, pH curve, and lab simulations.',
    descTa: 'அமில-கார தரம் பார்த்தல், pH வளைகோடு மற்றும் மெய்நிகர் வேதியியல் சோதனைகள்.',
    icon: FlaskConical,
  },
  {
    route: 'chemgraph',
    titleEn: 'ChemGraph',
    titleTa: 'ChemGraph · வேதியியல் வரைபடங்கள்',
    descEn: 'Interactive curves for kinetics, Arrhenius, thermodynamics, equilibrium, and Nernst.',
    descTa: 'வினைவேகவியல், அர்ஹீனியஸ், வெப்ப இயக்கவியல், சமநிலை மற்றும் நெர்ன்ஸ்ட் வரைபடங்கள்.',
    icon: LineChart,
  },
  {
    route: 'chemquest',
    titleEn: 'ChemQuest',
    titleTa: 'ChemQuest · வினா வங்கி',
    descEn: 'Chapter-wise practice quizzes, numerical problems, and guided feedback.',
    descTa: 'பாடவாரியான பயிற்சி வினாக்கள் மற்றும் மதிப்பீடுகள்.',
    icon: GraduationCap,
  },
];

export const HomeView: React.FC = () => {
  const { locale, navigate } = useApp();
  const [featuredZ, setFeaturedZ] = useState<number>(24);
  const featuredEl = ELEMENTS.find((e) => e.atomicNumber === featuredZ) ?? ELEMENTS[0];
  const featuredCfg = getElectronConfiguration(featuredEl.atomicNumber);

  return (
    <div className="space-y-10">
      {/* Simple, Clean Hero Section */}
      <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="space-y-3">
            <div className="text-xs font-medium text-indigo-700 dark:text-cyan-400">
              {locale === 'ta' ? 'வகுப்பு 11 & 12 வேதியியல்' : 'Class 11 & 12 Chemistry'}
            </div>

            <h1 className="font-display text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl lg:text-5xl text-balance leading-[1.15]">
              {t('heroTitle', locale)}
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              {t('heroSubtitle', locale)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button size="lg" variant="primary" onClick={() => navigate('chemlab360')}>
              <FlaskConical className="h-4 w-4" />
              <span>{locale === 'ta' ? 'மெய்நிகர் ஆய்வகத்தைத் திற' : 'Launch Titration Lab'}</span>
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate('atomlab')}>
              <Atom className="h-4 w-4" />
              <span>{locale === 'ta' ? 'ஆவர்த்தன அட்டவணை' : 'Explore Periodic Table'}</span>
            </Button>
          </div>
        </div>

        {/* Interactive Periodic Spotlight */}
        <Card className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-5 bg-slate-900 text-slate-100 border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <span className="text-xs font-medium text-cyan-400">
              {locale === 'ta' ? 'தனிம ஆய்வு' : 'Element Spotlight'}
            </span>
            <button
              type="button"
              onClick={() => navigate('atomlab')}
              className="text-xs text-slate-300 hover:text-white underline underline-offset-4 cursor-pointer"
            >
              {locale === 'ta' ? 'முழு அட்டவணை →' : 'Full Table →'}
            </button>
          </div>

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
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300 font-mono tabular-nums">
                <span>IE₁: {featuredEl.ionizationEnergy ?? '—'} kJ/mol</span>
                <span>EN: {featuredEl.electronegativity ?? '—'}</span>
              </div>
            </div>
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
        </Card>
      </section>

      {/* Clean Modules Grid */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white sm:text-2xl">
          {locale === 'ta' ? 'வேதியியல் ஆய்வகங்கள் & கருவிகள்' : 'Chemistry Labs & Tools'}
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((mod) => {
            const Icon = mod.icon;
            const enabled = isRouteEnabled(mod.route);
            return (
              <button
                key={mod.route}
                type="button"
                disabled={!enabled}
                title={!enabled ? 'Coming soon' : undefined}
                onClick={() => enabled && navigate(mod.route)}
                className={`group flex flex-col justify-between rounded-xl border p-5 text-left transition-colors ${
                  enabled
                    ? 'border-slate-200 bg-white hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-cyan-500 cursor-pointer'
                    : 'border-slate-200/80 bg-slate-100/70 opacity-55 dark:border-slate-800/80 dark:bg-slate-900/50 cursor-not-allowed'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-indigo-700 dark:bg-slate-800 dark:text-cyan-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    {enabled ? (
                      <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-600 dark:group-hover:text-cyan-400" />
                    ) : (
                      <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                        {locale === 'ta' ? 'விரைவில்' : 'Coming soon'}
                      </span>
                    )}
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
