import React, { useEffect, useMemo, useState } from 'react';
import { BookMarked, Droplets, Info, RotateCcw } from 'lucide-react';
import {
  ANALYTES,
  calculateConcentrationAtTime,
  calculateColligativeProperties,
  calculateDilutionVolume,
  calculateFaradayMassDeposited,
  calculateHalfLife,
  calculateHendersonHasselbalchAcidBuffer,
  calculateKpFromKc,
  calculateMolarityFromMass,
  calculateNernstPotential,
  calculateStandardCellPotential,
  calculateStrongAcidPH,
  calculateTitrationPH,
  calculateWeakAcidPH,
  generateTitrationCurve,
  getEquivalencePoints,
  getIndicatorVisualState,
  INDICATORS,
  predictEquilibriumShift,
  solveQuadraticEquilibriumABto2C,
  STANDARD_HALF_CELLS,
  TITRATION_ASSUMPTIONS,
  TITRANTS,
  type AnalyteId,
  type IndicatorId,
  type ReactionOrder,
  type TitrantId,
} from '../chemistry-core';
import { useApp } from '../context/AppContext';
import { FEATURES } from '../config/features';
import { PlotlyChart } from '../components/PlotlyChart';
import { Button, Card, Input, Select, SegmentedControl } from '../components/ui/Primitives';

type LabExperimentKey =
  | 'titration'
  | 'ph-buffers'
  | 'equilibrium'
  | 'kinetics'
  | 'electrochemistry'
  | 'solutions';

interface SavedLabNote {
  id: string;
  experimentType: string;
  title: string;
  observations: string;
  results: Record<string, unknown>;
  createdAt: string;
}

export const ChemLab360: React.FC = () => {
  const { locale, user, setAuthModalOpen, apiFetch } = useApp();
  const [activeLab, setActiveLab] = useState<LabExperimentKey>('titration');

  // --- Titration State ---
  const [analyteId, setAnalyteId] = useState<AnalyteId>('ch3cooh');
  const [analyteConcM, setAnalyteConcM] = useState<number>(0.1);
  const [analyteVolMl, setAnalyteVolMl] = useState<number>(25);
  const [titrantId, setTitrantId] = useState<TitrantId>('naoh');
  const [titrantConcM, setTitrantConcM] = useState<number>(0.1);
  const [indicatorId, setIndicatorId] = useState<IndicatorId>('phenolphthalein');
  const [titrantAddedMl, setTitrantAddedMl] = useState<number>(0);
  const [dropping, setDropping] = useState<boolean>(false);

  // --- Lab Notebook State ---
  const [observationText, setObservationText] = useState<string>('');
  const [savedNotes, setSavedNotes] = useState<SavedLabNote[]>([]);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setSavedNotes([]);
      return;
    }
    apiFetch<{ notes: SavedLabNote[] }>('/api/lab-notes')
      .then((d) => setSavedNotes(d.notes ?? []))
      .catch(() => {});
  }, [user, apiFetch]);

  const currentPH = useMemo(() => {
    try {
      return calculateTitrationPH({
        analyteId,
        analyteConcM,
        analyteVolMl,
        titrantId,
        titrantConcM,
        titrantAddedMl,
      });
    } catch {
      return 7;
    }
  }, [analyteId, analyteConcM, analyteVolMl, titrantId, titrantConcM, titrantAddedMl]);

  const eqPoints = useMemo(() => {
    try {
      return getEquivalencePoints({
        analyteId,
        analyteConcM,
        analyteVolMl,
        titrantId,
        titrantConcM,
      });
    } catch {
      return { primaryEqVolumeMl: 25, primaryEqPH: 7 };
    }
  }, [analyteId, analyteConcM, analyteVolMl, titrantId, titrantConcM]);

  const maxBuretteMl = Math.max(50, Math.ceil(eqPoints.primaryEqVolumeMl * 1.8));
  const titrationCurve = useMemo(() => {
    try {
      return generateTitrationCurve(
        { analyteId, analyteConcM, analyteVolMl, titrantId, titrantConcM },
        maxBuretteMl
      );
    } catch {
      return [];
    }
  }, [analyteId, analyteConcM, analyteVolMl, titrantId, titrantConcM, maxBuretteMl]);

  const indicatorState = getIndicatorVisualState(indicatorId, currentPH);

  const addTitrant = (deltaMl: number) => {
    setDropping(true);
    setTitrantAddedMl((prev) => Number(Math.min(maxBuretteMl, Math.max(0, prev + deltaMl)).toFixed(2)));
    window.setTimeout(() => setDropping(false), 260);
  };

  const handleSaveTitrationNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      if (FEATURES.auth) setAuthModalOpen(true);
      return;
    }
    setSaveMessage(null);
    try {
      const res = await apiFetch<{ note: SavedLabNote }>('/api/lab-notes', {
        method: 'POST',
        body: JSON.stringify({
          experimentType: 'Acid-Base Titration',
          title: `${analyteConcM} M ${ANALYTES[analyteId].formula} (${analyteVolMl} mL) vs ${titrantConcM} M ${TITRANTS[titrantId].formula}`,
          parameters: { analyteId, analyteConcM, analyteVolMl, titrantId, titrantConcM, indicatorId, titrantAddedMl },
          observations:
            observationText.trim() ||
            `Recorded pH ${currentPH.toFixed(2)} at ${titrantAddedMl.toFixed(2)} mL added; indicator ${INDICATORS[indicatorId].name} (${indicatorState.description}).`,
          results: {
            recordedPH: currentPH,
            titrantAddedMl,
            equivalenceVolumeMl: eqPoints.primaryEqVolumeMl,
            equivalencePH: eqPoints.primaryEqPH,
          },
        }),
      });
      setSavedNotes((prev) => [res.note, ...prev]);
      setObservationText('');
      setSaveMessage('Saved to Digital Lab Notebook.');
    } catch (err) {
      setSaveMessage(err instanceof Error ? err.message : 'Unable to save note.');
    }
  };

  // --- Secondary Lab States ---
  const [phMode, setPhMode] = useState<'strong-acid' | 'weak-acid' | 'buffer'>('weak-acid');
  const [phConc, setPhConc] = useState(0.1);
  const [phKa, setPhKa] = useState(1.75e-5);
  const [saltConc, setSaltConc] = useState(0.1);

  const [eqA0, setEqA0] = useState(1.0);
  const [eqB0, setEqB0] = useState(1.0);
  const [eqKc, setEqKc] = useState(4.0);
  const [eqTempK, setEqTempK] = useState(700);

  const [kinOrder, setKinOrder] = useState<ReactionOrder>(1);
  const [kinA0, setKinA0] = useState(1.0);
  const [kinK, setKinK] = useState(0.05);
  const [kinTime, setKinTime] = useState(20);

  const [anodeId, setAnodeId] = useState('Zn2+/Zn');
  const [cathodeId, setCathodeId] = useState('Cu2+/Cu');
  const [cellQ, setCellQ] = useState(1.0);
  const [cellTempK, setCellTempK] = useState(298.15);
  const [faradayAmps, setFaradayAmps] = useState(2.0);
  const [faradaySec, setFaradaySec] = useState(965);

  const [solMassG, setSolMassG] = useState(5.844);
  const [solMolarMass, setSolMolarMass] = useState(58.44);
  const [solVolMl, setSolVolMl] = useState(250);
  const [solVantHoff, setSolVantHoff] = useState(2);

  // Derived values for secondary labs
  const phLabResult = useMemo(() => {
    try {
      if (phMode === 'strong-acid') {
        const pH = calculateStrongAcidPH(phConc);
        return { pH, detail: 'Exact charge-balance strong monoprotic acid' };
      }
      if (phMode === 'weak-acid') {
        const res = calculateWeakAcidPH(phConc, phKa);
        return {
          pH: res.pH,
          detail: `Degree of dissociation α = ${(res.degreeOfDissociation * 100).toFixed(2)}%`,
        };
      }
      const pka = -Math.log10(phKa);
      const pH = calculateHendersonHasselbalchAcidBuffer(pka, phConc, saltConc);
      return { pH, detail: `pKa = ${pka.toFixed(2)} · Henderson–Hasselbalch buffer` };
    } catch (e) {
      return { pH: 7, detail: e instanceof Error ? e.message : 'Invalid input' };
    }
  }, [phMode, phConc, phKa, saltConc]);

  const eqLabResult = useMemo(() => {
    try {
      const ice = solveQuadraticEquilibriumABto2C(eqA0, eqB0, eqKc);
      const kp = calculateKpFromKc(eqKc, 0, eqTempK);
      const shift = predictEquilibriumShift(0.25, eqKc);
      return { ice, kp, shift };
    } catch {
      return null;
    }
  }, [eqA0, eqB0, eqKc, eqTempK]);

  const anode = STANDARD_HALF_CELLS.find((h) => h.id === anodeId) ?? STANDARD_HALF_CELLS[2];
  const cathode = STANDARD_HALF_CELLS.find((h) => h.id === cathodeId) ?? STANDARD_HALF_CELLS[6];
  const e0Cell = calculateStandardCellPotential(cathode.e0Volt, anode.e0Volt);
  const lcmElectrons = anode.electrons === cathode.electrons ? anode.electrons : anode.electrons * cathode.electrons;
  const nernstResult = useMemo(() => {
    try {
      return calculateNernstPotential({
        e0Cell,
        electronsTransferred: lcmElectrons,
        reactionQuotientQ: cellQ,
        temperatureK: cellTempK,
      });
    } catch {
      return null;
    }
  }, [e0Cell, lcmElectrons, cellQ, cellTempK]);

  const faradayResult = useMemo(() => {
    try {
      return calculateFaradayMassDeposited({
        currentAmperes: faradayAmps,
        timeSeconds: faradaySec,
        molarMassGPerMol: 63.546,
        nFactor: 2,
      });
    } catch {
      return null;
    }
  }, [faradayAmps, faradaySec]);

  const buretteFillPct = Math.max(0, Math.min(100, 100 - (titrantAddedMl / maxBuretteMl) * 100));
  const flaskFillPct = Math.min(82, 26 + (titrantAddedMl / maxBuretteMl) * 54);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white sm:text-3xl">
            {locale === 'ta' ? 'ChemLab 360 · மெய்நிகர் வேதியியல் ஆய்வகம்' : 'ChemLab 360 · Virtual Chemistry Laboratory'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {locale === 'ta'
              ? 'அமில-கார தரம் பார்த்தல், pH அளவீடு, சமநிலை, வினைவேகவியல், மின்வேதியியல் & கரைசல் ஆய்வுகள்.'
              : 'Interactive simulations backed by exact analytical chemistry models with explicit assumptions.'}
          </p>
        </div>

        <div className="overflow-x-auto pb-1">
          <SegmentedControl
            value={activeLab}
            onChange={(v) => setActiveLab(v as LabExperimentKey)}
            options={[
              { value: 'titration', label: locale === 'ta' ? 'தரம் பார்த்தல்' : 'Acid-Base Titration' },
              { value: 'ph-buffers', label: 'pH & Buffers' },
              { value: 'equilibrium', label: 'Equilibrium' },
              { value: 'kinetics', label: 'Kinetics' },
              { value: 'electrochemistry', label: 'Electrochemical Cell' },
              { value: 'solutions', label: 'Solutions & Colligative' },
            ]}
          />
        </div>
      </div>

      {/* ================= 1. FLAGSHIP TITRATION LAB ================= */}
      {activeLab === 'titration' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Apparatus + Controls */}
            <Card className="p-5 lg:col-span-5 space-y-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Analyte (Flask)
                  </label>
                  <Select
                    value={analyteId}
                    onChange={(e) => {
                      setAnalyteId(e.target.value as AnalyteId);
                      setTitrantAddedMl(0);
                    }}
                  >
                    {Object.values(ANALYTES).map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.formula} — {a.name.split('(')[0].trim()}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Titrant (Burette)
                  </label>
                  <Select
                    value={titrantId}
                    onChange={(e) => {
                      setTitrantId(e.target.value as TitrantId);
                      setTitrantAddedMl(0);
                    }}
                  >
                    {Object.values(TITRANTS).map((tItem) => (
                      <option key={tItem.id} value={tItem.id}>
                        {tItem.formula} — {tItem.name.split('(')[0].trim()}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Analyte Conc. (mol/L)
                  </label>
                  <Input
                    type="number"
                    step="0.02"
                    min="0.02"
                    max="1.0"
                    value={analyteConcM}
                    onChange={(e) => {
                      setAnalyteConcM(Math.max(0.01, Number(e.target.value) || 0.1));
                      setTitrantAddedMl(0);
                    }}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Titrant Conc. (mol/L)
                  </label>
                  <Input
                    type="number"
                    step="0.02"
                    min="0.02"
                    max="1.0"
                    value={titrantConcM}
                    onChange={(e) => {
                      setTitrantConcM(Math.max(0.01, Number(e.target.value) || 0.1));
                      setTitrantAddedMl(0);
                    }}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Analyte Volume (mL)
                  </label>
                  <Input
                    type="number"
                    step="5"
                    min="10"
                    max="50"
                    value={analyteVolMl}
                    onChange={(e) => {
                      setAnalyteVolMl(Math.max(5, Number(e.target.value) || 25));
                      setTitrantAddedMl(0);
                    }}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Indicator
                  </label>
                  <Select value={indicatorId} onChange={(e) => setIndicatorId(e.target.value as IndicatorId)}>
                    {Object.values(INDICATORS).map((ind) => (
                      <option key={ind.id} value={ind.id}>
                        {ind.name} ({ind.pHRange[0]}–{ind.pHRange[1]})
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              {/* Burette + Erlenmeyer Flask SVG */}
              <div className="flex items-center justify-around rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                <svg viewBox="0 0 220 270" className="h-64 w-52" role="img" aria-label="Burette and Erlenmeyer titration apparatus">
                  {/* Retort Stand */}
                  <rect x="24" y="10" width="6" height="245" rx="2" className="fill-slate-400 dark:fill-slate-600" />
                  <rect x="12" y="250" width="90" height="8" rx="2" className="fill-slate-500 dark:fill-slate-700" />
                  <rect x="28" y="45" width="70" height="5" rx="1" className="fill-slate-400 dark:fill-slate-600" />

                  {/* Burette Glass */}
                  <rect x="98" y="18" width="22" height="122" rx="3" fill="none" className="stroke-slate-500 dark:stroke-slate-400" strokeWidth="2" />
                  {/* Burette Liquid */}
                  <rect
                    x="100"
                    y={20 + (118 * (100 - buretteFillPct)) / 100}
                    width="18"
                    height={(118 * buretteFillPct) / 100}
                    fill="#BAE6FD"
                    opacity="0.85"
                  />
                  {/* Graduations */}
                  {[0, 1, 2, 3, 4, 5].map((tick) => (
                    <line
                      key={tick}
                      x1="100"
                      y1={28 + tick * 20}
                      x2="108"
                      y2={28 + tick * 20}
                      className="stroke-slate-600 dark:stroke-slate-300"
                      strokeWidth="1"
                    />
                  ))}
                  {/* Stopcock & Tip */}
                  <rect x="93" y="142" width="32" height="6" rx="2" className="fill-indigo-600 dark:fill-cyan-500" />
                  <polygon points="105,148 113,148 110,164 108,164" className="fill-slate-400 dark:fill-slate-500" />

                  {/* Falling Drop */}
                  {dropping && <circle cx="109" cy="176" r="3" fill="#38BDF8" />}

                  {/* Conical Flask */}
                  <clipPath id="flaskClip">
                    <polygon points="96,178 122,178 122,192 152,244 66,244 96,192" />
                  </clipPath>
                  <rect
                    x="60"
                    y={244 - (66 * flaskFillPct) / 100}
                    width="100"
                    height={(66 * flaskFillPct) / 100}
                    fill={indicatorState.color}
                    clipPath="url(#flaskClip)"
                    opacity="0.9"
                  />
                  <polygon
                    points="96,178 122,178 122,192 152,244 66,244 96,192"
                    fill="none"
                    className="stroke-slate-600 dark:stroke-slate-300"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                </svg>

                {/* Live Telemetry Readout */}
                <div className="space-y-3 text-right">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      pH Meter
                    </div>
                    <div className="font-mono text-3xl font-bold tabular-nums text-slate-950 dark:text-white">
                      {currentPH.toFixed(2)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Titrant Added
                    </div>
                    <div className="font-mono text-lg font-semibold tabular-nums text-indigo-700 dark:text-cyan-400">
                      {titrantAddedMl.toFixed(2)} mL
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-left text-xs dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block h-3 w-3 rounded-full border border-slate-400"
                        style={{ backgroundColor: indicatorState.color }}
                      />
                      <span className="font-medium">{INDICATORS[indicatorId].name}</span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {indicatorState.description}
                    </div>
                  </div>
                </div>
              </div>

              {/* Burette Stopcock Controls */}
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="primary" onClick={() => addTitrant(0.1)}>
                    <Droplets className="h-3.5 w-3.5" /> +0.1 mL
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => addTitrant(0.5)}>
                    +0.5 mL
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => addTitrant(1.0)}>
                    +1.0 mL
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => addTitrant(5.0)}>
                    +5.0 mL
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setTitrantAddedMl(0)}>
                    <RotateCcw className="h-3.5 w-3.5" /> Reset
                  </Button>
                </div>

                <div>
                  <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                    <span>Fine Burette Volume Slider</span>
                    <span className="font-mono tabular-nums">{titrantAddedMl.toFixed(1)} / {maxBuretteMl} mL</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={maxBuretteMl}
                    step={0.1}
                    value={titrantAddedMl}
                    onChange={(e) => setTitrantAddedMl(Number(e.target.value))}
                    className="w-full accent-indigo-600 dark:accent-cyan-400 cursor-pointer"
                  />
                </div>
              </div>
            </Card>

            {/* Right Titration Curve + Equivalence & Notebook */}
            <div className="space-y-6 lg:col-span-7">
              <Card className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
                      Titration Curve (pH vs Volume of {TITRANTS[titrantId].formula})
                    </h2>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      Equivalence Point: V_eq = {eqPoints.primaryEqVolumeMl} mL · pH_eq = {eqPoints.primaryEqPH.toFixed(2)}
                      {eqPoints.firstEqVolumeMl !== undefined &&
                        ` (1st Eq: ${eqPoints.firstEqVolumeMl} mL, pH ${eqPoints.firstEqPH?.toFixed(2)})`}
                    </div>
                  </div>
                </div>

                <PlotlyChart
                  height={330}
                  data={[
                    {
                      x: titrationCurve.map((p) => p.volumeMl),
                      y: titrationCurve.map((p) => p.pH),
                      type: 'scatter',
                      mode: 'lines',
                      name: 'Theoretical Curve',
                      line: { color: '#0284C7', width: 2.5 },
                    },
                    {
                      x: [eqPoints.primaryEqVolumeMl],
                      y: [eqPoints.primaryEqPH],
                      type: 'scatter',
                      mode: 'markers',
                      name: 'Equivalence Point',
                      marker: { color: '#DC2626', size: 10, symbol: 'diamond' },
                    },
                    {
                      x: [titrantAddedMl],
                      y: [currentPH],
                      type: 'scatter',
                      mode: 'markers',
                      name: 'Current State',
                      marker: { color: '#059669', size: 11 },
                    },
                  ]}
                  layout={{
                    xaxis: { title: { text: `Volume of ${TITRANTS[titrantId].formula} added (mL)` }, range: [0, maxBuretteMl] },
                    yaxis: { title: { text: 'pH' }, range: [0, 14] },
                    shapes: [
                      {
                        type: 'rect',
                        xref: 'paper',
                        yref: 'y',
                        x0: 0,
                        x1: 1,
                        y0: INDICATORS[indicatorId].pHRange[0],
                        y1: INDICATORS[indicatorId].pHRange[1],
                        fillcolor: 'rgba(219, 39, 119, 0.10)',
                        line: { width: 0 },
                      },
                    ],
                  }}
                />

                {/* Assumptions & Limitations */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
                    <Info className="h-3.5 w-3.5" />
                    <span>Assumptions &amp; Limitations</span>
                  </div>
                  <ul className="list-disc pl-4 space-y-1">
                    {TITRATION_ASSUMPTIONS.map((a, idx) => (
                      <li key={idx}>{a}</li>
                    ))}
                  </ul>
                </div>
              </Card>

              {/* Digital Lab Notebook */}
              <Card className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-display text-base font-semibold">
                    <BookMarked className="h-4 w-4 text-indigo-700 dark:text-cyan-400" />
                    <span>Digital Lab Notebook</span>
                  </div>
                  {!user && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!FEATURES.auth}
                      title={!FEATURES.auth ? 'Coming soon' : undefined}
                      onClick={() => setAuthModalOpen(true)}
                    >
                      Sign In to Save Notes
                    </Button>
                  )}
                </div>

                <form onSubmit={handleSaveTitrationNote} className="space-y-3">
                  <textarea
                    rows={2}
                    value={observationText}
                    disabled={!FEATURES.auth}
                    onChange={(e) => setObservationText(e.target.value)}
                    placeholder={
                      FEATURES.auth
                        ? 'Record your endpoint color change, buffer region pH, and normality calculation...'
                        : 'Cloud lab notebook saving will be enabled soon.'
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white p-3 text-xs text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 disabled:opacity-60 disabled:cursor-not-allowed dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-emerald-700 dark:text-emerald-400">{saveMessage}</span>
                    <Button type="submit" size="sm" disabled={!FEATURES.auth}>
                      Save Observation
                    </Button>
                  </div>
                </form>

                {savedNotes.length > 0 && (
                  <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                    {savedNotes.slice(0, 3).map((note) => (
                      <div key={note.id} className="rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-800">
                        <div className="font-semibold text-slate-900 dark:text-white">{note.title}</div>
                        <p className="mt-1 text-slate-600 dark:text-slate-400">{note.observations}</p>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* ================= 2. pH & BUFFERS ================= */}
      {activeLab === 'ph-buffers' && (
        <Card className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold">pH, Weak Acid Dissociation &amp; Henderson–Hasselbalch Buffer</h2>
            <SegmentedControl
              value={phMode}
              onChange={(v) => setPhMode(v as typeof phMode)}
              options={[
                { value: 'strong-acid', label: 'Strong Acid (HCl)' },
                { value: 'weak-acid', label: 'Weak Acid (Ostwald)' },
                { value: 'buffer', label: 'Acidic Buffer' },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Acid Concentration (mol/L)</label>
              <Input type="number" step="0.01" min="1e-8" value={phConc} onChange={(e) => setPhConc(Number(e.target.value) || 0.001)} />
            </div>
            {phMode !== 'strong-acid' && (
              <div>
                <label className="mb-1 block text-xs font-medium">Acid Dissociation Constant (Ka)</label>
                <Input type="number" step="1e-6" min="1e-12" value={phKa} onChange={(e) => setPhKa(Number(e.target.value) || 1.75e-5)} />
              </div>
            )}
            {phMode === 'buffer' && (
              <div>
                <label className="mb-1 block text-xs font-medium">Conjugate Base Salt [A⁻] (mol/L)</label>
                <Input type="number" step="0.01" min="0.001" value={saltConc} onChange={(e) => setSaltConc(Number(e.target.value) || 0.1)} />
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Calculated pH (25 °C, Kw = 1.0 × 10⁻¹⁴)</div>
              <div className="mt-1 font-mono text-4xl font-bold tabular-nums">{phLabResult.pH.toFixed(3)}</div>
              <div className="mt-1 text-xs text-slate-600 dark:text-slate-300">{phLabResult.detail}</div>
            </div>
            {/* Universal indicator scale */}
            <div className="w-full sm:w-72">
              <div className="text-xs mb-1.5 text-slate-500 dark:text-slate-400">Universal Indicator pH Position (0–14)</div>
              <div className="relative h-4 rounded-md bg-gradient-to-r from-red-600 via-emerald-500 to-violet-700">
                <div
                  className="absolute -top-1 h-6 w-1.5 rounded bg-slate-950 dark:bg-white"
                  style={{ left: `${Math.min(98, Math.max(0, (phLabResult.pH / 14) * 100))}%` }}
                />
              </div>
            </div>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Assumptions: Dilute aqueous solution at 298.15 K with unit activity coefficients (γ = 1); includes water auto-ionization for dilute strong/weak acids.
          </p>
        </Card>
      )}

      {/* ================= 3. CHEMICAL EQUILIBRIUM ================= */}
      {activeLab === 'equilibrium' && (
        <Card className="p-6 space-y-5">
          <h2 className="font-display text-xl font-bold">ICE Table Solver (A + B ⇌ 2C) &amp; Kp / Kc Conversion</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium">Initial [A]₀ (M)</label>
              <Input type="number" step="0.1" min="0.05" value={eqA0} onChange={(e) => setEqA0(Number(e.target.value) || 0.1)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Initial [B]₀ (M)</label>
              <Input type="number" step="0.1" min="0.05" value={eqB0} onChange={(e) => setEqB0(Number(e.target.value) || 0.1)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Equilibrium Constant Kc</label>
              <Input type="number" step="0.5" min="0.01" value={eqKc} onChange={(e) => setEqKc(Number(e.target.value) || 1)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Temperature (K)</label>
              <Input type="number" step="10" min="200" value={eqTempK} onChange={(e) => setEqTempK(Number(e.target.value) || 298)} />
            </div>
          </div>

          {eqLabResult && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                <div className="text-xs text-slate-500">Equilibrium [A]</div>
                <div className="font-mono text-xl font-bold tabular-nums">{eqLabResult.ice.eqA.toFixed(4)} M</div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                <div className="text-xs text-slate-500">Equilibrium [B]</div>
                <div className="font-mono text-xl font-bold tabular-nums">{eqLabResult.ice.eqB.toFixed(4)} M</div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                <div className="text-xs text-slate-500">Equilibrium [C]</div>
                <div className="font-mono text-xl font-bold tabular-nums">{eqLabResult.ice.eqC.toFixed(4)} M</div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                <div className="text-xs text-slate-500">Kp (Δn_g = 0)</div>
                <div className="font-mono text-xl font-bold tabular-nums">{eqLabResult.kp.toFixed(3)}</div>
              </div>
            </div>
          )}
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Assumptions: Homogeneous gas/solution phase at constant temperature; ideal gas / ideal dilute solution activities.
          </p>
        </Card>
      )}

      {/* ================= 4. CHEMICAL KINETICS ================= */}
      {activeLab === 'kinetics' && (
        <Card className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold">Integrated Rate Law Workbench</h2>
            <SegmentedControl
              value={String(kinOrder)}
              onChange={(v) => setKinOrder(Number(v) as ReactionOrder)}
              options={[
                { value: '0', label: 'Zero Order' },
                { value: '1', label: 'First Order' },
                { value: '2', label: 'Second Order' },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium">[A]₀ (mol/L)</label>
              <Input type="number" step="0.1" min="0.1" value={kinA0} onChange={(e) => setKinA0(Number(e.target.value) || 1)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Rate Constant k</label>
              <Input type="number" step="0.01" min="0.001" value={kinK} onChange={(e) => setKinK(Number(e.target.value) || 0.05)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Elapsed Time t (s)</label>
              <Input type="number" step="1" min="0" value={kinTime} onChange={(e) => setKinTime(Number(e.target.value) || 0)} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
              <div className="text-xs text-slate-500">[A] at t = {kinTime} s</div>
              <div className="font-mono text-2xl font-bold tabular-nums">
                {calculateConcentrationAtTime(kinOrder, kinA0, kinK, kinTime).toFixed(4)} mol/L
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
              <div className="text-xs text-slate-500">Half-Life t₁/₂</div>
              <div className="font-mono text-2xl font-bold tabular-nums">
                {calculateHalfLife(kinOrder, kinA0, kinK).toFixed(2)} s
              </div>
            </div>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Assumptions: Irreversible isothermal reaction A → Products with constant rate constant k.
          </p>
        </Card>
      )}

      {/* ================= 5. ELECTROCHEMICAL CELLS ================= */}
      {activeLab === 'electrochemistry' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="p-6 lg:col-span-7 space-y-5">
            <h2 className="font-display text-xl font-bold">Galvanic Cell Builder &amp; Nernst Equation</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">Anode (Oxidation Half-Cell)</label>
                <Select value={anodeId} onChange={(e) => setAnodeId(e.target.value)}>
                  {STANDARD_HALF_CELLS.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.label} (E° = {h.e0Volt.toFixed(2)} V)
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Cathode (Reduction Half-Cell)</label>
                <Select value={cathodeId} onChange={(e) => setCathodeId(e.target.value)}>
                  {STANDARD_HALF_CELLS.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.label} (E° = {h.e0Volt.toFixed(2)} V)
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Reaction Quotient Q</label>
                <Input type="number" step="0.1" min="0.0001" value={cellQ} onChange={(e) => setCellQ(Math.max(1e-6, Number(e.target.value) || 1))} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Temperature (K)</label>
                <Input type="number" step="5" min="200" value={cellTempK} onChange={(e) => setCellTempK(Math.max(100, Number(e.target.value) || 298.15))} />
              </div>
            </div>

            {nernstResult && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                  <div className="text-xs text-slate-500">E°_cell</div>
                  <div className="font-mono text-lg font-bold tabular-nums">{e0Cell.toFixed(3)} V</div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                  <div className="text-xs text-slate-500">Nernst E_cell</div>
                  <div className="font-mono text-lg font-bold tabular-nums text-indigo-700 dark:text-cyan-400">
                    {nernstResult.eCell.toFixed(4)} V
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                  <div className="text-xs text-slate-500">ΔG (kJ/mol)</div>
                  <div className="font-mono text-lg font-bold tabular-nums">{nernstResult.deltaGKJ.toFixed(1)}</div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                  <div className="text-xs text-slate-500">Spontaneity</div>
                  <div className="text-sm font-semibold">
                    {nernstResult.eCell > 0 ? 'Spontaneous' : 'Non-spontaneous'}
                  </div>
                </div>
              </div>
            )}
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Assumptions: Liquid junction potential at salt bridge is negligible; ionic activities equal molar concentrations.
            </p>
          </Card>

          <Card className="p-6 lg:col-span-5 space-y-4">
            <h3 className="font-display text-lg font-semibold">Faraday’s First Law (Cu²⁺ Electrolysis)</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Current I (A)</label>
                <Input type="number" step="0.5" min="0.1" value={faradayAmps} onChange={(e) => setFaradayAmps(Number(e.target.value) || 1)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Time t (s)</label>
                <Input type="number" step="60" min="1" value={faradaySec} onChange={(e) => setFaradaySec(Number(e.target.value) || 60)} />
              </div>
            </div>
            {faradayResult && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs dark:border-slate-800 dark:bg-slate-950">
                <div className="flex justify-between">
                  <span>Charge Q = I × t</span>
                  <span className="font-mono font-semibold tabular-nums">{faradayResult.chargeCoulombs.toFixed(1)} C</span>
                </div>
                <div className="flex justify-between">
                  <span>Moles of Cu deposited (n = 2)</span>
                  <span className="font-mono font-semibold tabular-nums">{faradayResult.molesDeposited.toFixed(5)} mol</span>
                </div>
                <div className="flex justify-between text-sm font-semibold text-indigo-700 dark:text-cyan-400">
                  <span>Mass of Cu deposited</span>
                  <span className="font-mono tabular-nums">{faradayResult.massGrams.toFixed(4)} g</span>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ================= 6. SOLUTIONS & COLLIGATIVE ================= */}
      {activeLab === 'solutions' && (
        <Card className="p-6 space-y-5">
          <h2 className="font-display text-xl font-bold">Molarity, Dilution &amp; Aqueous Colligative Properties</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium">Solute Mass (g)</label>
              <Input type="number" step="0.5" min="0" value={solMassG} onChange={(e) => setSolMassG(Number(e.target.value) || 0)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Molar Mass (g/mol)</label>
              <Input type="number" step="1" min="1" value={solMolarMass} onChange={(e) => setSolMolarMass(Number(e.target.value) || 58.44)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Solution Volume (mL)</label>
              <Input type="number" step="25" min="10" value={solVolMl} onChange={(e) => setSolVolMl(Number(e.target.value) || 250)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">van ’t Hoff factor (i)</label>
              <Input type="number" step="0.5" min="1" max="5" value={solVantHoff} onChange={(e) => setSolVantHoff(Number(e.target.value) || 1)} />
            </div>
          </div>

          {(() => {
            const M = calculateMolarityFromMass(solMassG, solMolarMass, solVolMl);
            const coll = calculateColligativeProperties({ molality: M, vantHoffFactor: solVantHoff });
            const dilVol = calculateDilutionVolume(Math.max(0.01, M), solVolMl, 0.1);
            return (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                  <div className="text-xs text-slate-500">Molarity (M)</div>
                  <div className="font-mono text-xl font-bold tabular-nums">{M.toFixed(4)} M</div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                  <div className="text-xs text-slate-500">Boiling Point (Water)</div>
                  <div className="font-mono text-xl font-bold tabular-nums">{coll.boilingPointC.toFixed(3)} °C</div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                  <div className="text-xs text-slate-500">Freezing Point (Water)</div>
                  <div className="font-mono text-xl font-bold tabular-nums">{coll.freezingPointC.toFixed(3)} °C</div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                  <div className="text-xs text-slate-500">Final Vol for 0.1 M</div>
                  <div className="font-mono text-xl font-bold tabular-nums">{dilVol.toFixed(0)} mL</div>
                </div>
              </div>
            );
          })()}
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Assumptions: Dilute aqueous solution (density ≈ 1.00 g/mL so molality ≈ molarity), Kb(H₂O) = 0.512 K·kg/mol, Kf(H₂O) = 1.86 K·kg/mol.
          </p>
        </Card>
      )}
    </div>
  );
};
