export const FARADAY_CONSTANT = 96485.33212; // C/mol
export const R_GAS_ELECTRO = 8.314462618; // J/(mol·K)

export interface HalfCellData {
  id: string;
  label: string;
  reaction: string;
  e0Volt: number; // Standard reduction potential at 298 K
  electrons: number;
  oxidizedSpecies: string;
  reducedSpecies: string;
}

export const STANDARD_HALF_CELLS: HalfCellData[] = [
  { id: 'Mg2+/Mg', label: 'Mg²⁺ | Mg', reaction: 'Mg²⁺(aq) + 2e⁻ → Mg(s)', e0Volt: -2.37, electrons: 2, oxidizedSpecies: 'Mg²⁺', reducedSpecies: 'Mg' },
  { id: 'Al3+/Al', label: 'Al³⁺ | Al', reaction: 'Al³⁺(aq) + 3e⁻ → Al(s)', e0Volt: -1.66, electrons: 3, oxidizedSpecies: 'Al³⁺', reducedSpecies: 'Al' },
  { id: 'Zn2+/Zn', label: 'Zn²⁺ | Zn', reaction: 'Zn²⁺(aq) + 2e⁻ → Zn(s)', e0Volt: -0.76, electrons: 2, oxidizedSpecies: 'Zn²⁺', reducedSpecies: 'Zn' },
  { id: 'Fe2+/Fe', label: 'Fe²⁺ | Fe', reaction: 'Fe²⁺(aq) + 2e⁻ → Fe(s)', e0Volt: -0.44, electrons: 2, oxidizedSpecies: 'Fe²⁺', reducedSpecies: 'Fe' },
  { id: 'Ni2+/Ni', label: 'Ni²⁺ | Ni', reaction: 'Ni²⁺(aq) + 2e⁻ → Ni(s)', e0Volt: -0.25, electrons: 2, oxidizedSpecies: 'Ni²⁺', reducedSpecies: 'Ni' },
  { id: 'H+/H2', label: 'H⁺ | H₂ (SHE)', reaction: '2H⁺(aq) + 2e⁻ → H₂(g)', e0Volt: 0.00, electrons: 2, oxidizedSpecies: 'H⁺', reducedSpecies: 'H₂' },
  { id: 'Cu2+/Cu', label: 'Cu²⁺ | Cu', reaction: 'Cu²⁺(aq) + 2e⁻ → Cu(s)', e0Volt: 0.34, electrons: 2, oxidizedSpecies: 'Cu²⁺', reducedSpecies: 'Cu' },
  { id: 'Ag+/Ag', label: 'Ag⁺ | Ag', reaction: 'Ag⁺(aq) + e⁻ → Ag(s)', e0Volt: 0.80, electrons: 1, oxidizedSpecies: 'Ag⁺', reducedSpecies: 'Ag' },
];

export function calculateStandardCellPotential(e0Cathode: number, e0Anode: number): number {
  return e0Cathode - e0Anode;
}

export function calculateNernstPotential(params: {
  e0Cell: number;
  electronsTransferred: number;
  reactionQuotientQ: number;
  temperatureK?: number;
}): {
  eCell: number;
  deltaGKJ: number;
  deltaG0KJ: number;
  log10K: number;
} {
  const { e0Cell, electronsTransferred, reactionQuotientQ, temperatureK = 298.15 } = params;
  if (!Number.isInteger(electronsTransferred) || electronsTransferred <= 0) {
    throw new Error('Number of electrons transferred (n) must be a positive integer.');
  }
  if (!Number.isFinite(reactionQuotientQ) || reactionQuotientQ <= 0) {
    throw new Error('Reaction quotient Q must be strictly positive.');
  }
  if (!Number.isFinite(temperatureK) || temperatureK <= 0) {
    throw new Error('Temperature (K) must be strictly positive.');
  }

  const factor = (R_GAS_ELECTRO * temperatureK) / (electronsTransferred * FARADAY_CONSTANT);
  const eCell = e0Cell - factor * Math.log(reactionQuotientQ);
  const deltaGKJ = (-electronsTransferred * FARADAY_CONSTANT * eCell) / 1000;
  const deltaG0KJ = (-electronsTransferred * FARADAY_CONSTANT * e0Cell) / 1000;
  const log10K = (electronsTransferred * FARADAY_CONSTANT * e0Cell) / (2.302585092994046 * R_GAS_ELECTRO * temperatureK);

  return { eCell, deltaGKJ, deltaG0KJ, log10K };
}

export function calculateFaradayMassDeposited(params: {
  currentAmperes: number;
  timeSeconds: number;
  molarMassGPerMol: number;
  nFactor: number;
}): { chargeCoulombs: number; molesDeposited: number; massGrams: number } {
  const { currentAmperes, timeSeconds, molarMassGPerMol, nFactor } = params;
  if (currentAmperes < 0 || timeSeconds < 0 || molarMassGPerMol <= 0 || nFactor <= 0) {
    throw new Error('Invalid electrolysis parameters.');
  }
  const chargeCoulombs = currentAmperes * timeSeconds;
  const molesDeposited = chargeCoulombs / (nFactor * FARADAY_CONSTANT);
  const massGrams = molesDeposited * molarMassGPerMol;
  return { chargeCoulombs, molesDeposited, massGrams };
}
