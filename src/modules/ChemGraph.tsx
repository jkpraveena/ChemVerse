import React, { useMemo, useState } from 'react';
import {
  calculateArrheniusRateConstant,
  calculateConcentrationAtTime,
  calculateNernstPotential,
  calculateRaoultVaporPressure,
} from '../chemistry-core';
import { useApp } from '../context/AppContext';
import { PlotlyChart } from '../components/PlotlyChart';
import { Card, KaTeXBlock, SegmentedControl } from '../components/ui/Primitives';

type GraphTopic = 'kinetics' | 'arrhenius' | 'thermodynamics' | 'equilibrium' | 'solutions' | 'electrochemistry';

export const ChemGraph: React.FC = () => {
  const { locale } = useApp();
  const [topic, setTopic] = useState<GraphTopic>('kinetics');

  // Interactive parameters
  const [a0, setA0] = useState(1.0);
  const [kRate, setKRate] = useState(0.08);
  const [eaKJ, setEaKJ] = useState(55);
  const [deltaHKJ, setDeltaHKJ] = useState(-45);
  const [deltaSJ, setDeltaSJ] = useState(-120);
  const [kEq, setKEq] = useState(5.0);
  const [p0A, setP0A] = useState(120);
  const [p0B, setP0B] = useState(60);
  const [e0Cell, setE0Cell] = useState(1.1);
  const [nElectrons, setNElectrons] = useState(2);

  const chartConfig = useMemo(() => {
    if (topic === 'kinetics') {
      const times = Array.from({ length: 61 }, (_, i) => i);
      return {
        title: 'Concentration [A] vs Time (0th, 1st & 2nd Order)',
        latex: String.raw`[A]_0 = ${a0}\text{ M}, \quad k = ${kRate}`,
        xLabel: 'Time t (s)',
        yLabel: '[A] (mol L⁻¹)',
        explanation:
          'Zero-order decays linearly until exhaustion; First-order decays exponentially with constant half-life; Second-order slows rapidly as [A] drops.',
        traces: [
          {
            x: times,
            y: times.map((t) => calculateConcentrationAtTime(0, a0, kRate, t)),
            type: 'scatter' as const,
            mode: 'lines' as const,
            name: 'Zero Order',
            line: { color: '#EA580C', width: 2 },
          },
          {
            x: times,
            y: times.map((t) => calculateConcentrationAtTime(1, a0, kRate, t)),
            type: 'scatter' as const,
            mode: 'lines' as const,
            name: 'First Order',
            line: { color: '#0284C7', width: 2.5 },
          },
          {
            x: times,
            y: times.map((t) => calculateConcentrationAtTime(2, a0, kRate, t)),
            type: 'scatter' as const,
            mode: 'lines' as const,
            name: 'Second Order',
            line: { color: '#7C3AED', width: 2 },
          },
        ],
      };
    }

    if (topic === 'arrhenius') {
      const temps = Array.from({ length: 45 }, (_, i) => 270 + i * 5);
      const invT = temps.map((T) => Number((1000 / T).toFixed(3)));
      const lnK = temps.map((T) => Math.log(calculateArrheniusRateConstant(1e10, eaKJ, T)));
      return {
        title: 'Arrhenius Plot: ln(k) vs 1000/T',
        latex: String.raw`\ln k = \ln A - \frac{E_a}{R}\left(\frac{1}{T}\right), \quad E_a = ${eaKJ}\text{ kJ mol}^{-1}`,
        xLabel: '1000 / T (K⁻¹)',
        yLabel: 'ln(k)',
        explanation:
          'Steeper negative slope indicates higher activation energy Ea. Increasing temperature lowers 1/T (leftward) and increases ln(k).',
        traces: [
          {
            x: invT,
            y: lnK,
            type: 'scatter' as const,
            mode: 'lines+markers' as const,
            name: `Ea = ${eaKJ} kJ/mol`,
            line: { color: '#0284C7', width: 2.5 },
          },
        ],
      };
    }

    if (topic === 'thermodynamics') {
      const temps = Array.from({ length: 61 }, (_, i) => 200 + i * 15);
      const dG = temps.map((T) => deltaHKJ - T * (deltaSJ / 1000));
      return {
        title: 'Gibbs Free Energy ΔG vs Temperature (K)',
        latex: String.raw`\Delta G = \Delta H - T\Delta S = (${deltaHKJ}) - T(${(deltaSJ / 1000).toFixed(3)})\text{ kJ mol}^{-1}`,
        xLabel: 'Temperature T (K)',
        yLabel: 'ΔG (kJ mol⁻¹)',
        explanation:
          'Reaction is spontaneous wherever ΔG < 0 (below zero line). When ΔH and ΔS share the same sign, spontaneity switches at T = ΔH / ΔS.',
        traces: [
          {
            x: temps,
            y: dG,
            type: 'scatter' as const,
            mode: 'lines' as const,
            name: 'ΔG(T)',
            line: { color: '#059669', width: 2.5 },
          },
          {
            x: temps,
            y: temps.map(() => 0),
            type: 'scatter' as const,
            mode: 'lines' as const,
            name: 'ΔG = 0 Threshold',
            line: { color: '#94A3B8', width: 1, dash: 'dash' as const },
          },
        ],
      };
    }

    if (topic === 'equilibrium') {
      const qVals = Array.from({ length: 80 }, (_, i) => 0.1 + i * 0.2);
      const dgVals = qVals.map((Q) => 8.314 * 0.29815 * Math.log(Q / kEq));
      return {
        title: 'Reaction Driving Force ΔG_rxn = RT ln(Q/K) vs Q',
        latex: String.raw`\Delta_r G = RT \ln\!\left(\frac{Q}{K}\right), \quad K = ${kEq}`,
        xLabel: 'Reaction Quotient Q',
        yLabel: 'Δ_r G (kJ mol⁻¹)',
        explanation:
          'When Q < K, ΔG < 0 (forward shift). At Q = K, ΔG = 0 (equilibrium). When Q > K, ΔG > 0 (reverse shift).',
        traces: [
          {
            x: qVals,
            y: dgVals,
            type: 'scatter' as const,
            mode: 'lines' as const,
            name: 'Δ_r G',
            line: { color: '#4338CA', width: 2.5 },
          },
          {
            x: [kEq],
            y: [0],
            type: 'scatter' as const,
            mode: 'markers' as const,
            name: `Equilibrium Q = K (${kEq})`,
            marker: { color: '#DC2626', size: 10 },
          },
        ],
      };
    }

    if (topic === 'solutions') {
      const xVals = Array.from({ length: 21 }, (_, i) => Number((i * 0.05).toFixed(2)));
      const pts = xVals.map((xA) => calculateRaoultVaporPressure(xA, p0A, p0B));
      return {
        title: "Raoult's Law Binary Ideal Vapor Pressure Diagram",
        latex: String.raw`P_{\text{total}} = x_A P_A^\circ + (1 - x_A)P_B^\circ`,
        xLabel: 'Liquid Mole Fraction x_A',
        yLabel: 'Vapor Pressure (mmHg)',
        explanation:
          'For an ideal binary mixture, partial pressures p_A and p_B and total pressure P_total vary linearly across mole fraction x_A.',
        traces: [
          { x: xVals, y: pts.map((p) => p.pTotal), type: 'scatter' as const, mode: 'lines' as const, name: 'P_total', line: { color: '#0F172A', width: 2.5 } },
          { x: xVals, y: pts.map((p) => p.pA), type: 'scatter' as const, mode: 'lines' as const, name: 'p_A', line: { color: '#0284C7', width: 2, dash: 'dot' as const } },
          { x: xVals, y: pts.map((p) => p.pB), type: 'scatter' as const, mode: 'lines' as const, name: 'p_B', line: { color: '#D97706', width: 2, dash: 'dot' as const } },
        ],
      };
    }

    // electrochemistry
    const logQs = Array.from({ length: 41 }, (_, i) => -4 + i * 0.2);
    const eCells = logQs.map((lq) =>
      calculateNernstPotential({
        e0Cell,
        electronsTransferred: nElectrons,
        reactionQuotientQ: Math.pow(10, lq),
      }).eCell
    );
    return {
      title: 'Nernst Cell Potential E_cell vs log₁₀(Q) at 298.15 K',
      latex: String.raw`E_{\text{cell}} = E^\circ_{\text{cell}} - \frac{0.05916}{n}\log_{10} Q`,
      xLabel: 'log₁₀(Q)',
      yLabel: 'E_cell (V)',
      explanation:
        'As products accumulate (log Q increases), cell potential drops linearly with slope −0.05916/n V per decade at 298 K.',
      traces: [
        {
          x: logQs,
          y: eCells,
          type: 'scatter' as const,
          mode: 'lines' as const,
          name: `n = ${nElectrons}`,
          line: { color: '#0284C7', width: 2.5 },
        },
      ],
    };
  }, [topic, a0, kRate, eaKJ, deltaHKJ, deltaSJ, kEq, p0A, p0B, e0Cell, nElectrons]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white sm:text-3xl">
            {locale === 'ta' ? 'ChemGraph · ஊடாடும் வேதியியல் வரைபடங்கள்' : 'ChemGraph · Interactive Physical Chemistry Plots'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Adjust thermodynamic, kinetic, solution, and electrochemical parameters to inspect live Plotly curves.
          </p>
        </div>
        <div className="overflow-x-auto pb-1">
          <SegmentedControl
            value={topic}
            onChange={(v) => setTopic(v as GraphTopic)}
            options={[
              { value: 'kinetics', label: 'Reaction Kinetics' },
              { value: 'arrhenius', label: 'Arrhenius' },
              { value: 'thermodynamics', label: 'Thermodynamics (ΔG)' },
              { value: 'equilibrium', label: 'Equilibrium (Q vs K)' },
              { value: 'solutions', label: "Solutions (Raoult's Law)" },
              { value: 'electrochemistry', label: 'Electrochemistry (Nernst)' },
            ]}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-5 lg:col-span-4 space-y-5">
          <h2 className="font-display text-base font-semibold">Parameters</h2>

          {topic === 'kinetics' && (
            <div className="space-y-4 text-xs">
              <div>
                <div className="flex justify-between mb-1"><span>Initial [A]₀</span><span className="font-mono tabular-nums">{a0.toFixed(1)} mol/L</span></div>
                <input type="range" min={0.2} max={3.0} step={0.1} value={a0} onChange={(e) => setA0(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
              <div>
                <div className="flex justify-between mb-1"><span>Rate Constant k</span><span className="font-mono tabular-nums">{kRate.toFixed(2)}</span></div>
                <input type="range" min={0.01} max={0.3} step={0.01} value={kRate} onChange={(e) => setKRate(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
            </div>
          )}

          {topic === 'arrhenius' && (
            <div className="space-y-4 text-xs">
              <div>
                <div className="flex justify-between mb-1"><span>Activation Energy Ea</span><span className="font-mono tabular-nums">{eaKJ} kJ/mol</span></div>
                <input type="range" min={10} max={150} step={5} value={eaKJ} onChange={(e) => setEaKJ(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
            </div>
          )}

          {topic === 'thermodynamics' && (
            <div className="space-y-4 text-xs">
              <div>
                <div className="flex justify-between mb-1"><span>ΔH</span><span className="font-mono tabular-nums">{deltaHKJ} kJ/mol</span></div>
                <input type="range" min={-150} max={150} step={5} value={deltaHKJ} onChange={(e) => setDeltaHKJ(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
              <div>
                <div className="flex justify-between mb-1"><span>ΔS</span><span className="font-mono tabular-nums">{deltaSJ} J/(K·mol)</span></div>
                <input type="range" min={-300} max={300} step={10} value={deltaSJ} onChange={(e) => setDeltaSJ(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
            </div>
          )}

          {topic === 'equilibrium' && (
            <div className="space-y-4 text-xs">
              <div>
                <div className="flex justify-between mb-1"><span>Equilibrium Constant K</span><span className="font-mono tabular-nums">{kEq.toFixed(1)}</span></div>
                <input type="range" min={0.5} max={15} step={0.5} value={kEq} onChange={(e) => setKEq(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
            </div>
          )}

          {topic === 'solutions' && (
            <div className="space-y-4 text-xs">
              <div>
                <div className="flex justify-between mb-1"><span>Pure Vapor Pressure P°_A</span><span className="font-mono tabular-nums">{p0A} mmHg</span></div>
                <input type="range" min={20} max={250} step={5} value={p0A} onChange={(e) => setP0A(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
              <div>
                <div className="flex justify-between mb-1"><span>Pure Vapor Pressure P°_B</span><span className="font-mono tabular-nums">{p0B} mmHg</span></div>
                <input type="range" min={20} max={250} step={5} value={p0B} onChange={(e) => setP0B(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
            </div>
          )}

          {topic === 'electrochemistry' && (
            <div className="space-y-4 text-xs">
              <div>
                <div className="flex justify-between mb-1"><span>Standard Cell E°_cell</span><span className="font-mono tabular-nums">{e0Cell.toFixed(2)} V</span></div>
                <input type="range" min={0.2} max={2.5} step={0.05} value={e0Cell} onChange={(e) => setE0Cell(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
              <div>
                <div className="flex justify-between mb-1"><span>Electrons Transferred (n)</span><span className="font-mono tabular-nums">{nElectrons}</span></div>
                <input type="range" min={1} max={6} step={1} value={nElectrons} onChange={(e) => setNElectrons(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
            <KaTeXBlock math={chartConfig.latex} />
          </div>

          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {chartConfig.explanation}
          </p>
        </Card>

        <Card className="p-5 lg:col-span-8">
          <PlotlyChart
            height={420}
            data={chartConfig.traces}
            layout={{
              title: { text: chartConfig.title },
              xaxis: { title: { text: chartConfig.xLabel } },
              yaxis: { title: { text: chartConfig.yLabel } },
            }}
          />
        </Card>
      </div>
    </div>
  );
};
