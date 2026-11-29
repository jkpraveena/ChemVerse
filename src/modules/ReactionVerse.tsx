import React, { useMemo, useState } from 'react';
import { CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import { balanceChemicalEquation, SYLLABUS_REACTIONS } from '../chemistry-core';
import { useApp } from '../context/AppContext';
import { Button, Card, Input, KaTeXBlock, SegmentedControl } from '../components/ui/Primitives';

const PRESET_EQUATIONS = [
  { label: 'Iron Rusting', eq: 'Fe + O2 -> Fe2O3' },
  { label: 'Propane Combustion', eq: 'C3H8 + O2 -> CO2 + H2O' },
  { label: 'Haber Process', eq: 'N2 + H2 -> NH3' },
  { label: 'Redox (KMnO₄ + Fe²⁺)', eq: 'MnO4^- + Fe^2+ + H+ -> Mn^2+ + Fe^3+ + H2O' },
  { label: 'Dichromate Redox', eq: 'Cr2O7^2- + Fe^2+ + H+ -> Cr^3+ + Fe^3+ + H2O' },
  { label: 'Acid–Base Neutralization', eq: 'H2SO4 + NaOH -> Na2SO4 + H2O' },
];

export const ReactionVerse: React.FC = () => {
  const { locale } = useApp();
  const [tab, setTab] = useState<'balancer' | 'pathways'>('balancer');
  const [equationInput, setEquationInput] = useState('MnO4^- + Fe^2+ + H+ -> Mn^2+ + Fe^3+ + H2O');
  const [classFilter, setClassFilter] = useState<'all' | '11' | '12'>('all');

  const result = useMemo(() => balanceChemicalEquation(equationInput), [equationInput]);

  const latexBalanced = useMemo(() => {
    if (!result.valid) return '';
    const formatLatexTerm = (coeff: number, formula: string) => {
      const clean = formula
        .replace(/\^(\d*[+-])/g, '^{$1}')
        .replace(/([A-Za-z)\]])(\d+)/g, '$1_{$2}')
        .replace(/([+-])$/, '^{$1}');
      return `${coeff === 1 ? '' : `${coeff}\\,`}\\text{${clean}}`;
    };
    const left = result.reactants.map((r) => formatLatexTerm(r.coefficient, r.formula)).join(' + ');
    const right = result.products.map((p) => formatLatexTerm(p.coefficient, p.formula)).join(' + ');
    return `${left} \\longrightarrow ${right}`;
  }, [result]);

  const filteredReactions = SYLLABUS_REACTIONS.filter((r) =>
    classFilter === 'all' ? true : String(r.classLevel) === classFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 dark:border-slate-800 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white sm:text-3xl">
            {locale === 'ta'
              ? 'ReactionVerse · சமன்பாடு சமன்படுத்தி & வினை வழிமுறைகள்'
              : 'ReactionVerse · Equation Balancer & Syllabus Pathways'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {locale === 'ta'
              ? 'அணு மற்றும் மின்சுமை அழியாமை விதிகளைச் சரிபார்த்து சமன்பாடுகளை சமன்செய்யவும்.'
              : 'Exact linear-algebra stoichiometry verifying atom conservation, ionic charge, and oxidation numbers.'}
          </p>
        </div>

        <SegmentedControl
          value={tab}
          onChange={(v) => setTab(v as 'balancer' | 'pathways')}
          options={[
            { value: 'balancer', label: locale === 'ta' ? 'சமன்பாடு சமன்படுத்தி' : 'Equation Balancer' },
            { value: 'pathways', label: locale === 'ta' ? 'பாடத்திட்ட வினைகள்' : 'Syllabus Reactions' },
          ]}
        />
      </div>

      {tab === 'balancer' ? (
        <div className="space-y-6">
          <Card className="p-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                {locale === 'ta'
                  ? 'வேதிச் சமன்பாட்டை உள்ளிடவும் (அயனிகளுக்கு ^2+, ^-, + பயன்படுத்தவும்):'
                  : 'Enter unbalanced molecular or ionic equation (use -> or =, and ^2+ / ^- for charges):'}
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  value={equationInput}
                  onChange={(e) => setEquationInput(e.target.value)}
                  className="font-mono"
                  placeholder="e.g., KMnO4 + HCl -> KCl + MnCl2 + H2O + Cl2"
                />
                <Button variant="outline" onClick={() => setEquationInput('')}>
                  Clear
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {PRESET_EQUATIONS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setEquationInput(p.eq)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-cyan-500 cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </Card>

          {result.valid ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <Card className="p-5 lg:col-span-7 space-y-5">
                <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
                  <div className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Balanced &amp; Verified</span>
                  </div>
                  <div className="text-xs font-medium text-indigo-700 dark:text-cyan-400">
                    Type: {result.classification}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                  <KaTeXBlock math={latexBalanced} />
                  <div className="mt-2 text-center font-mono text-xs text-slate-500 dark:text-slate-400">
                    {result.balancedEquation}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
                    Step-by-Step Balancing Logic
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {result.steps.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>

                {/* Oxidation States */}
                <div>
                  <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
                    Oxidation Numbers by Species
                  </h3>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {result.oxidationStates.map((ox, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-950"
                      >
                        <div className="font-mono font-semibold">{ox.formula}</div>
                        <div className="mt-1 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                          {Object.entries(ox.states).length > 0
                            ? Object.entries(ox.states)
                                .map(([el, val]) => `${el}: ${val > 0 ? `+${val}` : val}`)
                                .join(', ')
                            : 'Multi-center / Organic'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>

              {/* Conservation Verification Table */}
              <Card className="p-5 lg:col-span-5 space-y-4">
                <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
                  Conservation Verification
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <tr>
                        <th className="py-2">Conserved Quantity</th>
                        <th className="py-2 text-right">Reactants</th>
                        <th className="py-2 text-right">Products</th>
                        <th className="py-2 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {result.atomConservation.map((row) => (
                        <tr key={row.element}>
                          <td className="py-2 font-mono font-semibold">{row.element} atoms</td>
                          <td className="py-2 text-right font-mono tabular-nums">{row.reactantCount}</td>
                          <td className="py-2 text-right font-mono tabular-nums">{row.productCount}</td>
                          <td className="py-2 text-right text-emerald-700 dark:text-emerald-400">Match</td>
                        </tr>
                      ))}
                      <tr>
                        <td className="py-2 font-mono font-semibold">Net Charge</td>
                        <td className="py-2 text-right font-mono tabular-nums">
                          {result.chargeConservation.reactantCharge >= 0
                            ? `+${result.chargeConservation.reactantCharge}`
                            : result.chargeConservation.reactantCharge}
                        </td>
                        <td className="py-2 text-right font-mono tabular-nums">
                          {result.chargeConservation.productCharge >= 0
                            ? `+${result.chargeConservation.productCharge}`
                            : result.chargeConservation.productCharge}
                        </td>
                        <td className="py-2 text-right text-emerald-700 dark:text-emerald-400">Conserved</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          ) : (
            <Card className="p-5 border-amber-300 bg-amber-50/70 text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-sm">Cannot Validate / Balance Equation</div>
                  <p className="mt-1 text-xs">{result.error}</p>
                </div>
              </div>
            </Card>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <SegmentedControl
              value={classFilter}
              onChange={(v) => setClassFilter(v as 'all' | '11' | '12')}
              options={[
                { value: 'all', label: 'All Reactions' },
                { value: '11', label: 'Class 11' },
                { value: '12', label: 'Class 12' },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredReactions.map((rxn) => (
              <Card key={rxn.id} className="p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>Class {rxn.classLevel} · {rxn.unit}</span>
                    <span>{rxn.category}</span>
                  </div>
                  <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                    {locale === 'ta' ? rxn.tamilName : rxn.name}
                  </h2>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                    <KaTeXBlock math={rxn.equationLatex} />
                  </div>
                  <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                    <div><span className="font-semibold">Reagents:</span> {rxn.reagents}</div>
                    <div><span className="font-semibold">Conditions:</span> {rxn.conditions}</div>
                    <div><span className="font-semibold">Mechanism:</span> {rxn.mechanismSummary}</div>
                    <div className="text-indigo-700 dark:text-cyan-300"><span className="font-semibold">Exam Focus:</span> {rxn.keyExamTip}</div>
                  </div>
                </div>

                {rxn.plainEquation && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEquationInput(rxn.plainEquation!);
                        setTab('balancer');
                      }}
                    >
                      <span>Open in Balancer</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
