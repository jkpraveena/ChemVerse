export const R_GAS_BAR = 0.08314; // L·bar/(K·mol)

export function calculateKpFromKc(kc: number, deltaNg: number, temperatureK: number): number {
  if (!Number.isFinite(kc) || kc <= 0) throw new Error('Kc must be strictly positive.');
  if (!Number.isFinite(temperatureK) || temperatureK <= 0) throw new Error('Temperature (K) must be strictly positive.');
  return kc * Math.pow(R_GAS_BAR * temperatureK, deltaNg);
}

export function predictEquilibriumShift(q: number, k: number): {
  direction: 'Forward' | 'Reverse' | 'At Equilibrium';
  ratio: number;
} {
  if (q < 0 || k <= 0) throw new Error('Reaction quotient Q must be >= 0 and K must be > 0.');
  const relDiff = Math.abs(q - k) / k;
  if (relDiff < 1e-6) {
    return { direction: 'At Equilibrium', ratio: 1 };
  }
  return {
    direction: q < k ? 'Forward' : 'Reverse',
    ratio: q / k,
  };
}

/**
 * Solves A + B <-> 2C starting with [A]0 = a0, [B]0 = b0, [C]0 = 0
 * Kc = (2x)^2 / ((a0 - x)(b0 - x))
 */
export function solveQuadraticEquilibriumABto2C(a0: number, b0: number, kc: number): {
  x: number;
  eqA: number;
  eqB: number;
  eqC: number;
} {
  if (a0 <= 0 || b0 <= 0 || kc <= 0) {
    throw new Error('Initial concentrations and Kc must be strictly positive.');
  }
  // (4 - Kc)x^2 + Kc(a0 + b0)x - Kc*a0*b0 = 0
  const maxX = Math.min(a0, b0);
  const A = 4 - kc;
  const B = kc * (a0 + b0);
  const C = -kc * a0 * b0;

  let x: number;
  if (Math.abs(A) < 1e-12) {
    x = -C / B;
  } else {
    const disc = B * B - 4 * A * C;
    const sqrtDisc = Math.sqrt(Math.max(0, disc));
    const r1 = (-B + sqrtDisc) / (2 * A);
    const r2 = (-B - sqrtDisc) / (2 * A);
    const valid = [r1, r2].filter((r) => r >= 0 && r <= maxX + 1e-9);
    x = valid[0] ?? 0;
  }

  return {
    x,
    eqA: Math.max(0, a0 - x),
    eqB: Math.max(0, b0 - x),
    eqC: Math.max(0, 2 * x),
  };
}

/**
 * Weak acid HA dissociation including water auto-ionization when dilute:
 * [H+]^3 + Ka[H+]^2 - (Kw + Ka*C)[H+] - Ka*Kw = 0 (solved via bisection)
 */
export function calculateWeakAcidPH(concentrationM: number, ka: number): {
  pH: number;
  hPlus: number;
  degreeOfDissociation: number;
} {
  if (!Number.isFinite(concentrationM) || concentrationM < 0) {
    throw new Error('Acid concentration must be non-negative.');
  }
  if (!Number.isFinite(ka) || ka <= 0) {
    throw new Error('Ka must be strictly positive.');
  }
  const kw = 1e-14;
  if (concentrationM === 0) {
    return { pH: 7, hPlus: 1e-7, degreeOfDissociation: 0 };
  }

  // Exact cubic in [H+] solved cleanly with bisection in log space
  const f = (h: number) => h * h * h + ka * h * h - (kw + ka * concentrationM) * h - ka * kw;
  let lo = 1e-8;
  let hi = concentrationM + 1;
  for (let i = 0; i < 100; i++) {
    const mid = 0.5 * (lo + hi);
    if (f(mid) < 0) lo = mid;
    else hi = mid;
  }
  const hPlus = 0.5 * (lo + hi);
  const alpha = Math.min(1, hPlus / concentrationM);
  return {
    pH: -Math.log10(hPlus),
    hPlus,
    degreeOfDissociation: alpha,
  };
}

export function calculateStrongAcidPH(concentrationM: number, basicity = 1): number {
  if (!Number.isFinite(concentrationM) || concentrationM < 0 || basicity <= 0) {
    throw new Error('Concentration must be non-negative and basicity > 0.');
  }
  const cH = concentrationM * basicity;
  const kw = 1e-14;
  // Exact charge balance: [H+] - Kw/[H+] = cH => [H+]^2 - cH*[H+] - Kw = 0
  const hPlus = (cH + Math.sqrt(cH * cH + 4 * kw)) / 2;
  return -Math.log10(hPlus);
}

export function calculateStrongBasePH(concentrationM: number, acidity = 1): number {
  if (!Number.isFinite(concentrationM) || concentrationM < 0 || acidity <= 0) {
    throw new Error('Concentration must be non-negative and acidity > 0.');
  }
  const cOH = concentrationM * acidity;
  const kw = 1e-14;
  const ohMinus = (cOH + Math.sqrt(cOH * cOH + 4 * kw)) / 2;
  const pOH = -Math.log10(ohMinus);
  return 14 - pOH;
}

export function calculateHendersonHasselbalchAcidBuffer(
  pka: number,
  acidConcM: number,
  saltConcM: number
): number {
  if (acidConcM <= 0 || saltConcM <= 0) {
    throw new Error('Buffer acid and conjugate base concentrations must both be strictly positive.');
  }
  return pka + Math.log10(saltConcM / acidConcM);
}
