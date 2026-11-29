export type AnalyteId = 'hcl' | 'ch3cooh' | 'hcooh' | 'h2c2o4';
export type TitrantId = 'naoh' | 'nh4oh';
export type IndicatorId = 'phenolphthalein' | 'methyl-orange' | 'bromothymol-blue';

export interface AnalyteSpec {
  id: AnalyteId;
  formula: string;
  name: string;
  tamilName: string;
  type: 'strong-monoprotic' | 'weak-monoprotic' | 'weak-diprotic';
  ka1?: number;
  ka2?: number;
}

export interface TitrantSpec {
  id: TitrantId;
  formula: string;
  name: string;
  tamilName: string;
  type: 'strong-monobasic' | 'weak-monobasic';
  kb?: number;
}

export interface IndicatorSpec {
  id: IndicatorId;
  name: string;
  tamilName: string;
  pHRange: [number, number];
  acidColor: string;
  midColor: string;
  baseColor: string;
  acidLabel: string;
  baseLabel: string;
}

export const ANALYTES: Record<AnalyteId, AnalyteSpec> = {
  hcl: {
    id: 'hcl',
    formula: 'HCl',
    name: 'Hydrochloric Acid (Strong)',
    tamilName: 'ஹைட்ரோகுளோரிக் அமிலம் (வலிமை மிகு)',
    type: 'strong-monoprotic',
  },
  ch3cooh: {
    id: 'ch3cooh',
    formula: 'CH₃COOH',
    name: 'Acetic Acid (Weak, Ka = 1.75×10⁻⁵)',
    tamilName: 'அசிட்டிக் அமிலம் (வலிமை குறை)',
    type: 'weak-monoprotic',
    ka1: 1.75e-5,
  },
  hcooh: {
    id: 'hcooh',
    formula: 'HCOOH',
    name: 'Formic Acid (Weak, Ka = 1.80×10⁻⁴)',
    tamilName: 'ஃபார்மிக் அமிலம் (வலிமை குறை)',
    type: 'weak-monoprotic',
    ka1: 1.80e-4,
  },
  h2c2o4: {
    id: 'h2c2o4',
    formula: 'H₂C₂O₄',
    name: 'Oxalic Acid (Diprotic, Ka1 = 5.6×10⁻², Ka2 = 5.4×10⁻⁵)',
    tamilName: 'ஆக்ஸாலிக் அமிலம் (இரு காரத்துவ)',
    type: 'weak-diprotic',
    ka1: 5.6e-2,
    ka2: 5.42e-5,
  },
};

export const TITRANTS: Record<TitrantId, TitrantSpec> = {
  naoh: {
    id: 'naoh',
    formula: 'NaOH',
    name: 'Sodium Hydroxide (Strong Base)',
    tamilName: 'சோடியம் ஹைட்ராக்சைடு (வலிமை மிகு காரம்)',
    type: 'strong-monobasic',
  },
  nh4oh: {
    id: 'nh4oh',
    formula: 'NH₄OH',
    name: 'Ammonium Hydroxide (Weak Base, Kb = 1.8×10⁻⁵)',
    tamilName: 'அம்மோனியம் ஹைட்ராக்சைடு (வலிமை குறை காரம்)',
    type: 'weak-monobasic',
    kb: 1.8e-5,
  },
};

export const INDICATORS: Record<IndicatorId, IndicatorSpec> = {
  phenolphthalein: {
    id: 'phenolphthalein',
    name: 'Phenolphthalein',
    tamilName: 'பினாஃப்தலீன்',
    pHRange: [8.2, 10.0],
    acidColor: '#E0F2FE', // Clear aqueous look
    midColor: '#FBCFE8',
    baseColor: '#DB2777',
    acidLabel: 'Colourless',
    baseLabel: 'Pink / Magenta',
  },
  'methyl-orange': {
    id: 'methyl-orange',
    name: 'Methyl Orange',
    tamilName: 'மெத்தில் ஆரஞ்சு',
    pHRange: [3.1, 4.4],
    acidColor: '#EF4444',
    midColor: '#F97316',
    baseColor: '#FACC15',
    acidLabel: 'Red',
    baseLabel: 'Yellow',
  },
  'bromothymol-blue': {
    id: 'bromothymol-blue',
    name: 'Bromothymol Blue',
    tamilName: 'புரோமோதைமால் நீலம்',
    pHRange: [6.0, 7.6],
    acidColor: '#FACC15',
    midColor: '#22C55E',
    baseColor: '#2563EB',
    acidLabel: 'Yellow',
    baseLabel: 'Blue',
  },
};

export interface TitrationConfig {
  analyteId: AnalyteId;
  analyteConcM: number;
  analyteVolMl: number;
  titrantId: TitrantId;
  titrantConcM: number;
  titrantAddedMl: number;
}

const KW = 1e-14;

/**
 * Exact charge-balance solver via bisection over pH in [0, 14] at 25°C (Kw = 1.0e-14).
 * Handles strong/weak monoprotic, diprotic acids, and strong/weak monobasic titrants uniformly!
 */
export function calculateTitrationPH(cfg: TitrationConfig): number {
  const { analyteId, analyteConcM, analyteVolMl, titrantId, titrantConcM, titrantAddedMl } = cfg;
  if (analyteConcM <= 0 || analyteVolMl <= 0 || titrantConcM <= 0 || titrantAddedMl < 0) {
    throw new Error('Concentrations and analyte volume must be positive; added titrant must be >= 0.');
  }

  const analyte = ANALYTES[analyteId];
  const titrant = TITRANTS[titrantId];
  const totalVol = analyteVolMl + titrantAddedMl;
  const cA = (analyteConcM * analyteVolMl) / totalVol; // analytical total acid concentration
  const cB = (titrantConcM * titrantAddedMl) / totalVol; // analytical total base concentration

  // Charge balance: [H+] + [cation from base] = [OH-] + [anions from acid]
  const chargeBalance = (pH: number): number => {
    const h = Math.pow(10, -pH);
    const oh = KW / h;

    let cationFromBase = 0;
    if (titrant.type === 'strong-monobasic') {
      cationFromBase = cB; // [Na+]
    } else {
      const kb = titrant.kb!;
      // BH+ + H2O <-> B + H3O+ with Ka_conj = Kw/Kb => [BH+] = cB * [H+] / ([H+] + Kw/Kb)
      const kaConj = KW / kb;
      cationFromBase = (cB * h) / (h + kaConj);
    }

    let anionFromAcid = 0;
    if (analyte.type === 'strong-monoprotic') {
      anionFromAcid = cA; // [Cl-]
    } else if (analyte.type === 'weak-monoprotic') {
      const ka1 = analyte.ka1!;
      anionFromAcid = (cA * ka1) / (h + ka1);
    } else {
      // Diprotic H2A
      const ka1 = analyte.ka1!;
      const ka2 = analyte.ka2!;
      const denom = h * h + ka1 * h + ka1 * ka2;
      const alpha1 = (ka1 * h) / denom;
      const alpha2 = (ka1 * ka2) / denom;
      anionFromAcid = cA * (alpha1 + 2 * alpha2);
    }

    // f(pH) = positive charge - negative charge; strictly decreasing with pH
    return h + cationFromBase - oh - anionFromAcid;
  };

  let lo = 0.0;
  let hi = 14.0;
  for (let i = 0; i < 80; i++) {
    const mid = 0.5 * (lo + hi);
    if (chargeBalance(mid) > 0) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return Number((0.5 * (lo + hi)).toFixed(3));
}

export function getEquivalencePoints(cfg: Omit<TitrationConfig, 'titrantAddedMl'>): {
  primaryEqVolumeMl: number;
  primaryEqPH: number;
  firstEqVolumeMl?: number;
  firstEqPH?: number;
} {
  const analyte = ANALYTES[cfg.analyteId];
  const baseVeq = (cfg.analyteConcM * cfg.analyteVolMl) / cfg.titrantConcM;

  if (analyte.type === 'weak-diprotic') {
    const vEq1 = baseVeq;
    const vEq2 = 2 * baseVeq;
    return {
      firstEqVolumeMl: Number(vEq1.toFixed(2)),
      firstEqPH: calculateTitrationPH({ ...cfg, titrantAddedMl: vEq1 }),
      primaryEqVolumeMl: Number(vEq2.toFixed(2)),
      primaryEqPH: calculateTitrationPH({ ...cfg, titrantAddedMl: vEq2 }),
    };
  }

  return {
    primaryEqVolumeMl: Number(baseVeq.toFixed(2)),
    primaryEqPH: calculateTitrationPH({ ...cfg, titrantAddedMl: baseVeq }),
  };
}

export function generateTitrationCurve(
  cfg: Omit<TitrationConfig, 'titrantAddedMl'>,
  maxVolumeMl?: number
): Array<{ volumeMl: number; pH: number }> {
  const eq = getEquivalencePoints(cfg);
  const limit = maxVolumeMl ?? Math.max(50, Math.ceil(eq.primaryEqVolumeMl * 2));
  const points: number[] = [];

  // Coarse grid + fine grid around equivalence points for sharp vertical inflection
  for (let v = 0; v <= limit; v += limit / 80) {
    points.push(Number(v.toFixed(3)));
  }
  const eqTargets = [eq.primaryEqVolumeMl, eq.firstEqVolumeMl].filter((x): x is number => x !== undefined);
  for (const veq of eqTargets) {
    for (let dv = -1.5; dv <= 1.5; dv += 0.1) {
      const candidate = Number((veq + dv).toFixed(3));
      if (candidate >= 0 && candidate <= limit) {
        points.push(candidate);
      }
    }
  }

  const uniqueSorted = [...new Set(points)].sort((a, b) => a - b);
  return uniqueSorted.map((v) => ({
    volumeMl: v,
    pH: calculateTitrationPH({ ...cfg, titrantAddedMl: v }),
  }));
}

export function getIndicatorVisualState(indicatorId: IndicatorId, pH: number): {
  color: string;
  description: string;
  isAtEndpointZone: boolean;
} {
  const ind = INDICATORS[indicatorId];
  const [low, high] = ind.pHRange;
  if (pH < low) {
    return { color: ind.acidColor, description: `${ind.acidLabel} (pH < ${low})`, isAtEndpointZone: false };
  }
  if (pH > high) {
    return { color: ind.baseColor, description: `${ind.baseLabel} (pH > ${high})`, isAtEndpointZone: false };
  }
  return { color: ind.midColor, description: `Transition (${low}–${high})`, isAtEndpointZone: true };
}

export const TITRATION_ASSUMPTIONS = [
  'Temperature is fixed at 298.15 K (25 °C) with Kw = 1.0 × 10⁻¹⁴.',
  'Ideal dilute solution behavior: activity coefficients are approximated as γ = 1 (concentrations used instead of activities).',
  'Volume additivity is assumed (V_total = V_analyte + V_titrant) without excess volume of mixing.',
  'Dissolved atmospheric CO₂ interference in alkaline regions is neglected.',
];
