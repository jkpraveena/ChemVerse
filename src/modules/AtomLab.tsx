import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  ELEMENTS,
  ELEMENT_BY_NUMBER,
  getElectronConfiguration,
  type ChemicalElement,
  type ElementBlock,
  type ElementCategory,
} from '../chemistry-core';
import { useApp } from '../context/AppContext';
import { PlotlyChart } from '../components/PlotlyChart';
import { Card, Input, SegmentedControl } from '../components/ui/Primitives';

const CATEGORY_STYLES: Record<ElementCategory, string> = {
  'alkali-metal': 'bg-rose-50 border-rose-300 text-rose-900 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200',
  'alkaline-earth': 'bg-amber-50 border-amber-300 text-amber-900 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-200',
  'transition-metal': 'bg-indigo-50 border-indigo-300 text-indigo-900 dark:bg-indigo-950/40 dark:border-indigo-800 dark:text-indigo-200',
  'post-transition': 'bg-sky-50 border-sky-300 text-sky-900 dark:bg-sky-950/40 dark:border-sky-800 dark:text-sky-200',
  metalloid: 'bg-teal-50 border-teal-300 text-teal-900 dark:bg-teal-950/40 dark:border-teal-800 dark:text-teal-200',
  'reactive-nonmetal': 'bg-emerald-50 border-emerald-300 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200',
  'noble-gas': 'bg-violet-50 border-violet-300 text-violet-900 dark:bg-violet-950/40 dark:border-violet-800 dark:text-violet-200',
  lanthanide: 'bg-fuchsia-50 border-fuchsia-300 text-fuchsia-900 dark:bg-fuchsia-950/40 dark:border-fuchsia-800 dark:text-fuchsia-200',
  actinide: 'bg-orange-50 border-orange-300 text-orange-900 dark:bg-orange-950/40 dark:border-orange-800 dark:text-orange-200',
};

function getGridPosition(el: ChemicalElement): { row: number; col: number } {
  if (el.atomicNumber >= 57 && el.atomicNumber <= 71) {
    return { row: 9, col: el.atomicNumber - 57 + 4 };
  }
  if (el.atomicNumber >= 89 && el.atomicNumber <= 103) {
    return { row: 10, col: el.atomicNumber - 89 + 4 };
  }
  return { row: el.period, col: el.group };
}

export const AtomLab: React.FC = () => {
  const { locale } = useApp();
  const [selectedZ, setSelectedZ] = useState<number>(24);
  const [query, setQuery] = useState('');
  const [blockFilter, setBlockFilter] = useState<'all' | ElementBlock>('all');
  const [activeView, setActiveView] = useState<'table' | 'trends'>('table');
  const [trendMetric, setTrendMetric] = useState<'ionizationEnergy' | 'electronegativity' | 'atomicRadius'>('ionizationEnergy');

  const selected = ELEMENT_BY_NUMBER[selectedZ] ?? ELEMENTS[0];
  const config = useMemo(() => getElectronConfiguration(selected.atomicNumber), [selected.atomicNumber]);
  const estimatedNeutrons = Math.max(0, Math.round(selected.atomicMass) - selected.atomicNumber);

  const matchesFilter = (el: ChemicalElement): boolean => {
    if (blockFilter !== 'all' && el.block !== blockFilter) return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      el.symbol.toLowerCase().includes(q) ||
      el.name.toLowerCase().includes(q) ||
      el.tamilName.toLowerCase().includes(q) ||
      String(el.atomicNumber) === q
    );
  };

  const trendData = useMemo(() => {
    const subset = ELEMENTS.filter((e) => e.atomicNumber <= 54 && e[trendMetric] !== null);
    const labelMap = {
      ionizationEnergy: 'First Ionization Energy (kJ/mol)',
      electronegativity: 'Pauling Electronegativity',
      atomicRadius: 'Atomic Radius (pm)',
    };
    return {
      title: labelMap[trendMetric],
      x: subset.map((e) => `${e.atomicNumber} ${e.symbol}`),
      y: subset.map((e) => e[trendMetric] as number),
    };
  }, [trendMetric]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 dark:border-slate-800 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white sm:text-3xl">
            {locale === 'ta' ? 'AtomLab · ஆவர்த்தன அட்டவணை & அணு அமைப்பு' : 'AtomLab · Periodic Table & Atomic Structure'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {locale === 'ta'
              ? '118 IUPAC தனிமங்கள், போர் கூடு பகிர்வு, ஆஃபா ஆர்பிட்டால்கள் மற்றும் ஆவர்த்தன போக்குகள்.'
              : '118 IUPAC elements, Bohr shell distribution, Hund-rule orbital diagrams, and NIST periodic trends.'}
          </p>
        </div>

        <SegmentedControl
          value={activeView}
          onChange={(v) => setActiveView(v as 'table' | 'trends')}
          options={[
            { value: 'table', label: locale === 'ta' ? 'ஆவர்த்தன அட்டவணை' : 'Periodic Table & Atom' },
            { value: 'trends', label: locale === 'ta' ? 'ஆவர்த்தன போக்குகள்' : 'Periodic Trends Graph' },
          ]}
        />
      </div>

      {activeView === 'table' ? (
        <>
          {/* Filter Bar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={locale === 'ta' ? 'தனிமம், குறியீடு அல்லது Z தேடு...' : 'Search symbol, name, or Z...'}
                className="pl-9"
              />
            </div>

            <SegmentedControl
              value={blockFilter}
              onChange={(v) => setBlockFilter(v as 'all' | ElementBlock)}
              options={[
                { value: 'all', label: 'All Blocks' },
                { value: 's', label: 's-Block' },
                { value: 'p', label: 'p-Block' },
                { value: 'd', label: 'd-Block' },
                { value: 'f', label: 'f-Block' },
              ]}
            />
          </div>

          {/* 18-Column Periodic Table */}
          <Card className="p-3 sm:p-4 overflow-x-auto">
            <div
              className="grid gap-1 min-w-[820px]"
              style={{
                gridTemplateColumns: 'repeat(18, minmax(0, 1fr))',
                gridTemplateRows: 'repeat(10, auto)',
              }}
            >
              {ELEMENTS.map((el) => {
                const { row, col } = getGridPosition(el);
                const matched = matchesFilter(el);
                const isSelected = el.atomicNumber === selectedZ;
                return (
                  <button
                    key={el.atomicNumber}
                    type="button"
                    onClick={() => setSelectedZ(el.atomicNumber)}
                    style={{ gridRow: row, gridColumn: col }}
                    className={`rounded-md border p-1 text-left transition-all cursor-pointer ${CATEGORY_STYLES[el.category]} ${
                      isSelected ? 'ring-2 ring-indigo-600 dark:ring-cyan-400 scale-105 z-10' : ''
                    } ${matched ? 'opacity-100' : 'opacity-20'}`}
                    title={`${el.atomicNumber} ${el.name} (${el.symbol})`}
                  >
                    <div className="text-[9px] font-mono tabular-nums leading-none opacity-80">
                      {el.atomicNumber}
                    </div>
                    <div className="mt-0.5 font-display text-xs font-bold leading-tight">
                      {el.symbol}
                    </div>
                    <div className="truncate text-[8px] leading-tight opacity-75">
                      {locale === 'ta' ? el.tamilName : el.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Element Detail & Atomic/Orbital Visualizer */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Bohr Shell Visualization & Nucleons */}
            <Card className="p-5 lg:col-span-5 flex flex-col justify-between">
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Z = {selected.atomicNumber} · Group {selected.group} · Period {selected.period} · {selected.block}-block
                  </div>
                  <h2 className="mt-1 font-display text-2xl font-bold text-slate-950 dark:text-white">
                    {locale === 'ta' ? selected.tamilName : selected.name} ({selected.symbol})
                  </h2>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {locale === 'ta' ? selected.name : selected.tamilName}
                    {!selected.tamilVerified && (
                      <span className="ml-2 text-amber-600 dark:text-amber-400">
                        · {locale === 'ta' ? 'ஆசிரியர் சரிபார்ப்பு நிலுவையில்' : 'Tamil term pending teacher verification'}
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-right font-mono text-sm font-semibold tabular-nums text-indigo-700 dark:text-cyan-400">
                  {selected.atomicMass.toFixed(3)} u
                </div>
              </div>

              {/* SVG Bohr Shell Diagram */}
              <div className="my-4 flex items-center justify-center">
                <svg viewBox="0 0 280 280" className="h-64 w-64" role="img" aria-label={`Bohr shell model of ${selected.name}`}>
                  <circle cx="140" cy="140" r="22" className="fill-indigo-700 dark:fill-cyan-500" />
                  <text x="140" y="137" textAnchor="middle" className="fill-white dark:fill-slate-950 text-[10px] font-mono font-bold">
                    {selected.atomicNumber}p⁺
                  </text>
                  <text x="140" y="150" textAnchor="middle" className="fill-indigo-100 dark:fill-slate-900 text-[9px] font-mono">
                    {estimatedNeutrons}n⁰
                  </text>

                  {config.shells.map((eCount, idx) => {
                    const radius = 36 + idx * 14;
                    if (radius > 132) return null;
                    return (
                      <g key={idx}>
                        <circle
                          cx="140"
                          cy="140"
                          r={radius}
                          fill="none"
                          className="stroke-slate-300 dark:stroke-slate-700"
                          strokeWidth="1"
                        />
                        {Array.from({ length: eCount }).map((_, eIdx) => {
                          const angle = (2 * Math.PI * eIdx) / eCount - Math.PI / 2;
                          const cx = 140 + radius * Math.cos(angle);
                          const cy = 140 + radius * Math.sin(angle);
                          return (
                            <circle
                              key={eIdx}
                              cx={cx}
                              cy={cy}
                              r="2.6"
                              className="fill-cyan-600 dark:fill-cyan-300"
                            />
                          );
                        })}
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="grid grid-cols-3 gap-2 border-t border-slate-200 pt-3 text-center text-xs dark:border-slate-800">
                <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-950">
                  <div className="text-slate-500 dark:text-slate-400">Protons</div>
                  <div className="font-mono font-bold tabular-nums">{selected.atomicNumber}</div>
                </div>
                <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-950">
                  <div className="text-slate-500 dark:text-slate-400">Neutrons (est.)</div>
                  <div className="font-mono font-bold tabular-nums">{estimatedNeutrons}</div>
                </div>
                <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-950">
                  <div className="text-slate-500 dark:text-slate-400">Shells</div>
                  <div className="font-mono font-bold tabular-nums">{config.shells.join(' · ')}</div>
                </div>
              </div>
            </Card>

            {/* Orbital Configuration & Physical Properties */}
            <Card className="p-5 lg:col-span-7 space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
                  {locale === 'ta' ? 'எலக்ட்ரான் அமைப்பு & ஆர்பிட்டால் வரைபடம்' : 'Electronic Configuration & Hund Orbital Explorer'}
                </h3>
                <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-slate-800 dark:bg-slate-950">
                  <div className="text-slate-500 dark:text-slate-400">Condensed: <span className="font-semibold text-slate-950 dark:text-cyan-300">{config.condensedConfig}</span></div>
                  <div className="mt-1 text-slate-500 dark:text-slate-400">Full: <span className="text-slate-800 dark:text-slate-200">{config.fullConfig}</span></div>
                  {config.isException && (
                    <div className="mt-1.5 text-amber-700 dark:text-amber-300">
                      Aufbau Exception: {config.exceptionReason}
                    </div>
                  )}
                </div>
              </div>

              {/* Orbital Box Diagram for outer subshells */}
              <div>
                <div className="mb-2 text-xs text-slate-500 dark:text-slate-400">
                  Outer Subshell Filling (Hund’s Rule · Unpaired e⁻ = {config.unpairedElectrons} · μ = {config.magneticMomentBM} BM)
                </div>
                <div className="flex flex-wrap gap-3">
                  {config.subshells.slice(-4).map((sub) => (
                    <div key={sub.label} className="rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
                      <div className="mb-1.5 font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {sub.label} ({sub.electrons}/{sub.capacity})
                      </div>
                      <div className="flex gap-1">
                        {sub.orbitals.map((orb) => (
                          <div
                            key={orb.ml}
                            className="flex h-8 w-8 items-center justify-center rounded border border-slate-300 bg-white font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
                            title={`ml = ${orb.ml}`}
                          >
                            <span>{orb.spins.includes('up') ? '↑' : ''}</span>
                            <span>{orb.spins.includes('down') ? '↓' : ''}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                {config.lastElectronQuantumNumbers && (
                  <div className="mt-2 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    Last electron quantum numbers: n={config.lastElectronQuantumNumbers.n}, l={config.lastElectronQuantumNumbers.l}, mₗ={config.lastElectronQuantumNumbers.ml}, mₛ={config.lastElectronQuantumNumbers.ms}
                  </div>
                )}
              </div>

              {/* Properties Table */}
              <div className="grid grid-cols-2 gap-3 border-t border-slate-200 pt-4 text-xs sm:grid-cols-3 dark:border-slate-800">
                <div>
                  <div className="text-slate-500 dark:text-slate-400">State at STP</div>
                  <div className="mt-0.5 font-medium">{selected.stateAtSTP}</div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Electronegativity (Pauling)</div>
                  <div className="mt-0.5 font-mono tabular-nums">{selected.electronegativity ?? '—'}</div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">First Ionization Energy</div>
                  <div className="mt-0.5 font-mono tabular-nums">{selected.ionizationEnergy ? `${selected.ionizationEnergy} kJ/mol` : '—'}</div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Atomic Radius</div>
                  <div className="mt-0.5 font-mono tabular-nums">{selected.atomicRadius ? `${selected.atomicRadius} pm` : '—'}</div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Melting / Boiling (K)</div>
                  <div className="mt-0.5 font-mono tabular-nums">
                    {selected.meltingPointK ?? '—'} / {selected.boilingPointK ?? '—'} K
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Valence Electrons</div>
                  <div className="mt-0.5 font-mono tabular-nums">{config.valenceElectrons}</div>
                </div>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Source: {selected.source}
              </div>
            </Card>
          </div>
        </>
      ) : (
        <Card className="p-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
                {trendData.title} (Z = 1 to 54)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Inspect periodic maxima at noble gases (IE₁) and minima at alkali metals.
              </p>
            </div>
            <SegmentedControl
              value={trendMetric}
              onChange={(v) => setTrendMetric(v as typeof trendMetric)}
              options={[
                { value: 'ionizationEnergy', label: 'Ionization Energy' },
                { value: 'electronegativity', label: 'Electronegativity' },
                { value: 'atomicRadius', label: 'Atomic Radius' },
              ]}
            />
          </div>
          <PlotlyChart
            height={420}
            data={[
              {
                x: trendData.x,
                y: trendData.y,
                type: 'scatter',
                mode: 'lines+markers',
                line: { color: '#0284C7', width: 2 },
                marker: { size: 6, color: '#4338CA' },
              },
            ]}
            layout={{
              title: { text: trendData.title },
              xaxis: { title: { text: 'Element (Z & Symbol)' }, tickangle: -45 },
              yaxis: { title: { text: trendData.title } },
            }}
          />
        </Card>
      )}
    </div>
  );
};
