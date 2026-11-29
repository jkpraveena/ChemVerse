export function calculateMolarity(molesSolute: number, volumeLiters: number): number {
  if (!Number.isFinite(molesSolute) || molesSolute < 0) {
    throw new Error('Moles of solute must be a non-negative finite number.');
  }
  if (!Number.isFinite(volumeLiters) || volumeLiters <= 0) {
    throw new Error('Solution volume (L) must be strictly positive.');
  }
  return molesSolute / volumeLiters;
}

export function calculateMolarityFromMass(massGrams: number, molarMassGPerMol: number, volumeMl: number): number {
  if (!Number.isFinite(massGrams) || massGrams < 0) {
    throw new Error('Mass (g) must be non-negative.');
  }
  if (!Number.isFinite(molarMassGPerMol) || molarMassGPerMol <= 0) {
    throw new Error('Molar mass (g/mol) must be strictly positive.');
  }
  if (!Number.isFinite(volumeMl) || volumeMl <= 0) {
    throw new Error('Volume (mL) must be strictly positive.');
  }
  const moles = massGrams / molarMassGPerMol;
  return moles / (volumeMl / 1000);
}

export function calculateMolality(molesSolute: number, solventMassKg: number): number {
  if (!Number.isFinite(molesSolute) || molesSolute < 0) {
    throw new Error('Moles of solute must be non-negative.');
  }
  if (!Number.isFinite(solventMassKg) || solventMassKg <= 0) {
    throw new Error('Mass of solvent (kg) must be strictly positive.');
  }
  return molesSolute / solventMassKg;
}

export function calculateNormality(molarity: number, nFactor: number): number {
  if (!Number.isFinite(molarity) || molarity < 0) {
    throw new Error('Molarity must be non-negative.');
  }
  if (!Number.isFinite(nFactor) || nFactor <= 0) {
    throw new Error('n-factor (equivalence factor) must be strictly positive.');
  }
  return molarity * nFactor;
}

export function calculateDilutionVolume(m1: number, v1: number, m2: number): number {
  if (m1 <= 0 || v1 <= 0 || m2 <= 0) {
    throw new Error('Concentrations and initial volume must be strictly positive.');
  }
  return (m1 * v1) / m2;
}

export function calculateRaoultVaporPressure(xA: number, p0A: number, p0B: number): {
  pA: number;
  pB: number;
  pTotal: number;
  yA: number;
  yB: number;
} {
  if (!Number.isFinite(xA) || xA < 0 || xA > 1) {
    throw new Error('Mole fraction x_A must be between 0 and 1.');
  }
  if (p0A < 0 || p0B < 0) {
    throw new Error('Pure component vapor pressures must be non-negative.');
  }
  const xB = 1 - xA;
  const pA = xA * p0A;
  const pB = xB * p0B;
  const pTotal = pA + pB;
  return {
    pA,
    pB,
    pTotal,
    yA: pTotal > 0 ? pA / pTotal : 0,
    yB: pTotal > 0 ? pB / pTotal : 0,
  };
}

export function calculateColligativeProperties(params: {
  molality: number;
  vantHoffFactor: number;
  kb?: number; // K kg mol^-1 (Water default 0.512)
  kf?: number; // K kg mol^-1 (Water default 1.86)
  molarityForOsmotic?: number;
  temperatureK?: number;
}): {
  deltaTb: number;
  boilingPointC: number;
  deltaTf: number;
  freezingPointC: number;
  osmoticPressureAtm: number;
} {
  const { molality, vantHoffFactor, kb = 0.512, kf = 1.86, molarityForOsmotic = molality, temperatureK = 298.15 } = params;
  if (molality < 0 || vantHoffFactor <= 0 || temperatureK <= 0) {
    throw new Error('Invalid colligative input parameters.');
  }
  const R_ATM = 0.082057;
  const deltaTb = vantHoffFactor * kb * molality;
  const deltaTf = vantHoffFactor * kf * molality;
  const osmoticPressureAtm = vantHoffFactor * molarityForOsmotic * R_ATM * temperatureK;
  return {
    deltaTb,
    boilingPointC: 100 + deltaTb,
    deltaTf,
    freezingPointC: 0 - deltaTf,
    osmoticPressureAtm,
  };
}
