export const R_GAS_JOULE = 8.314462618; // J/(mol·K)

export type ReactionOrder = 0 | 1 | 2;

export function calculateConcentrationAtTime(
  order: ReactionOrder,
  a0: number,
  k: number,
  t: number
): number {
  if (a0 <= 0) throw new Error('Initial concentration [A]0 must be strictly positive.');
  if (k < 0) throw new Error('Rate constant k must be non-negative.');
  if (t < 0) throw new Error('Time t must be non-negative.');

  if (order === 0) {
    return Math.max(0, a0 - k * t);
  }
  if (order === 1) {
    return a0 * Math.exp(-k * t);
  }
  // Second order: 1/[A] = 1/[A]0 + kt
  return a0 / (1 + a0 * k * t);
}

export function calculateHalfLife(order: ReactionOrder, a0: number, k: number): number {
  if (a0 <= 0) throw new Error('Initial concentration [A]0 must be strictly positive.');
  if (k <= 0) throw new Error('Rate constant k must be strictly positive.');

  if (order === 0) return a0 / (2 * k);
  if (order === 1) return Math.LN2 / k;
  return 1 / (k * a0);
}

export function calculateArrheniusRateConstant(
  preExponentialA: number,
  activationEnergyKJPerMol: number,
  temperatureK: number
): number {
  if (preExponentialA <= 0) throw new Error('Pre-exponential factor A must be strictly positive.');
  if (activationEnergyKJPerMol < 0) throw new Error('Activation energy Ea must be non-negative.');
  if (temperatureK <= 0) throw new Error('Temperature (K) must be strictly positive.');

  const eaJ = activationEnergyKJPerMol * 1000;
  return preExponentialA * Math.exp(-eaJ / (R_GAS_JOULE * temperatureK));
}

export function calculateActivationEnergyFromTwoTemps(
  k1: number,
  t1K: number,
  k2: number,
  t2K: number
): number {
  if (k1 <= 0 || k2 <= 0 || t1K <= 0 || t2K <= 0 || t1K === t2K) {
    throw new Error('Rate constants and distinct temperatures (K) must be strictly positive.');
  }
  // ln(k2/k1) = (Ea/R)(1/T1 - 1/T2) => returns Ea in kJ/mol
  const eaJ = (R_GAS_JOULE * Math.log(k2 / k1)) / (1 / t1K - 1 / t2K);
  return eaJ / 1000;
}
