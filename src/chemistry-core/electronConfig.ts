export interface SubshellOccupancy {
  label: string; // e.g. '3d'
  n: number;
  l: number; // 0=s, 1=p, 2=d, 3=f
  subshell: 's' | 'p' | 'd' | 'f';
  electrons: number;
  capacity: number;
  orbitals: Array<{ ml: number; spins: Array<'up' | 'down'> }>; // Hund's rule filling
}

export interface ElectronConfigResult {
  atomicNumber: number;
  fullConfig: string;
  condensedConfig: string;
  subshells: SubshellOccupancy[];
  shells: number[];
  valenceElectrons: number;
  unpairedElectrons: number;
  magneticMomentBM: number;
  isException: boolean;
  exceptionReason?: string;
  lastElectronQuantumNumbers: {
    n: number;
    l: number;
    ml: number;
    ms: '+1/2' | '-1/2';
  } | null;
}

interface SubshellDef {
  label: string;
  n: number;
  l: number;
  subshell: 's' | 'p' | 'd' | 'f';
  capacity: number;
}

const AUFBAU_ORDER: SubshellDef[] = [
  { label: '1s', n: 1, l: 0, subshell: 's', capacity: 2 },
  { label: '2s', n: 2, l: 0, subshell: 's', capacity: 2 },
  { label: '2p', n: 2, l: 1, subshell: 'p', capacity: 6 },
  { label: '3s', n: 3, l: 0, subshell: 's', capacity: 2 },
  { label: '3p', n: 3, l: 1, subshell: 'p', capacity: 6 },
  { label: '4s', n: 4, l: 0, subshell: 's', capacity: 2 },
  { label: '3d', n: 3, l: 2, subshell: 'd', capacity: 10 },
  { label: '4p', n: 4, l: 1, subshell: 'p', capacity: 6 },
  { label: '5s', n: 5, l: 0, subshell: 's', capacity: 2 },
  { label: '4d', n: 4, l: 2, subshell: 'd', capacity: 10 },
  { label: '5p', n: 5, l: 1, subshell: 'p', capacity: 6 },
  { label: '6s', n: 6, l: 0, subshell: 's', capacity: 2 },
  { label: '4f', n: 4, l: 3, subshell: 'f', capacity: 14 },
  { label: '5d', n: 5, l: 2, subshell: 'd', capacity: 10 },
  { label: '6p', n: 6, l: 1, subshell: 'p', capacity: 6 },
  { label: '7s', n: 7, l: 0, subshell: 's', capacity: 2 },
  { label: '5f', n: 5, l: 3, subshell: 'f', capacity: 14 },
  { label: '6d', n: 6, l: 2, subshell: 'd', capacity: 10 },
  { label: '7p', n: 7, l: 1, subshell: 'p', capacity: 6 },
];

// Ground-state experimental exceptions per NIST Atomic Spectra Database
const EXCEPTIONS: Record<number, { overrides: Record<string, number>; reason: string }> = {
  24: { overrides: { '4s': 1, '3d': 5 }, reason: 'Extra stability of half-filled 3d5 subshell (exchange energy & symmetry).' },
  29: { overrides: { '4s': 1, '3d': 10 }, reason: 'Extra stability of completely filled 3d10 subshell.' },
  41: { overrides: { '5s': 1, '4d': 4 }, reason: 'Reduced inter-electronic repulsion promotes 5s electron to 4d.' },
  42: { overrides: { '5s': 1, '4d': 5 }, reason: 'Extra stability of half-filled 4d5 subshell.' },
  44: { overrides: { '5s': 1, '4d': 7 }, reason: 'Relativistic & exchange stabilization favors 4d7 5s1.' },
  45: { overrides: { '5s': 1, '4d': 8 }, reason: 'Subshell energy minimization favors 4d8 5s1.' },
  46: { overrides: { '5s': 0, '4d': 10 }, reason: 'Completely filled 4d10 subshell with 5s0.' },
  47: { overrides: { '5s': 1, '4d': 10 }, reason: 'Extra stability of completely filled 4d10 subshell.' },
  57: { overrides: { '4f': 0, '5d': 1 }, reason: '5d orbital is slightly lower in energy than 4f at Z=57.' },
  58: { overrides: { '4f': 1, '5d': 1 }, reason: 'Close 4f/5d energy levels result in [Xe] 4f1 5d1 6s2.' },
  64: { overrides: { '4f': 7, '5d': 1 }, reason: 'Extra stability of half-filled 4f7 subshell.' },
  78: { overrides: { '6s': 1, '5d': 9 }, reason: 'Relativistic stabilization favors 5d9 6s1.' },
  79: { overrides: { '6s': 1, '5d': 10 }, reason: 'Relativistic stabilization + filled 5d10 subshell.' },
  89: { overrides: { '5f': 0, '6d': 1 }, reason: '6d orbital precedes 5f at Z=89.' },
  90: { overrides: { '5f': 0, '6d': 2 }, reason: '6d2 7s2 is lower in energy than 5f2 7s2 at Z=90.' },
  91: { overrides: { '5f': 2, '6d': 1 }, reason: 'Near-degenerate 5f/6d orbitals yield [Rn] 5f2 6d1 7s2.' },
  92: { overrides: { '5f': 3, '6d': 1 }, reason: 'Near-degenerate 5f/6d orbitals yield [Rn] 5f3 6d1 7s2.' },
  93: { overrides: { '5f': 4, '6d': 1 }, reason: 'Near-degenerate 5f/6d orbitals yield [Rn] 5f4 6d1 7s2.' },
  96: { overrides: { '5f': 7, '6d': 1 }, reason: 'Extra stability of half-filled 5f7 subshell.' },
  103: { overrides: { '6d': 0, '7p': 1 }, reason: 'Relativistic effects stabilize 7p1 over 6d1 in Lawrencium.' },
};

const NOBLE_GASES = [
  { z: 86, symbol: 'Rn', cutoffLabel: '6p' },
  { z: 54, symbol: 'Xe', cutoffLabel: '5p' },
  { z: 36, symbol: 'Kr', cutoffLabel: '4p' },
  { z: 18, symbol: 'Ar', cutoffLabel: '3p' },
  { z: 10, symbol: 'Ne', cutoffLabel: '2p' },
  { z: 2, symbol: 'He', cutoffLabel: '1s' },
];

function fillOrbitalsHund(l: number, electrons: number): Array<{ ml: number; spins: Array<'up' | 'down'> }> {
  const numOrbitals = 2 * l + 1;
  const orbitals: Array<{ ml: number; spins: Array<'up' | 'down'> }> = [];
  for (let i = 0; i < numOrbitals; i++) {
    orbitals.push({ ml: -l + i, spins: [] });
  }
  let remaining = electrons;
  // First pass: parallel spin up
  for (let i = 0; i < numOrbitals && remaining > 0; i++) {
    orbitals[i].spins.push('up');
    remaining--;
  }
  // Second pass: pair with spin down
  for (let i = 0; i < numOrbitals && remaining > 0; i++) {
    orbitals[i].spins.push('down');
    remaining--;
  }
  return orbitals;
}

const SUPERSCRIPTS: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
};

export function toSuperscript(num: number): string {
  return String(num)
    .split('')
    .map((ch) => SUPERSCRIPTS[ch] ?? ch)
    .join('');
}

export function getElectronConfiguration(atomicNumber: number): ElectronConfigResult {
  if (!Number.isInteger(atomicNumber) || atomicNumber < 1 || atomicNumber > 118) {
    throw new Error(`Invalid atomic number: ${atomicNumber}. Must be an integer between 1 and 118.`);
  }

  let remaining = atomicNumber;
  const counts: Record<string, number> = {};

  for (const sub of AUFBAU_ORDER) {
    if (remaining <= 0) break;
    const take = Math.min(sub.capacity, remaining);
    counts[sub.label] = take;
    remaining -= take;
  }

  const exception = EXCEPTIONS[atomicNumber];
  if (exception) {
    for (const [label, val] of Object.entries(exception.overrides)) {
      if (val === 0) {
        delete counts[label];
      } else {
        counts[label] = val;
      }
    }
  }

  // Build ordered list in spectroscopic order (n ascending, then l ascending)
  const subshells: SubshellOccupancy[] = AUFBAU_ORDER.filter((s) => (counts[s.label] ?? 0) > 0)
    .sort((a, b) => (a.n !== b.n ? a.n - b.n : a.l - b.l))
    .map((s) => {
      const electrons = counts[s.label];
      return {
        label: s.label,
        n: s.n,
        l: s.l,
        subshell: s.subshell,
        electrons,
        capacity: s.capacity,
        orbitals: fillOrbitalsHund(s.l, electrons),
      };
    });

  const fullConfig = subshells.map((s) => `${s.label}${toSuperscript(s.electrons)}`).join(' ');

  // Condensed noble gas notation
  const core = NOBLE_GASES.find((ng) => atomicNumber > ng.z);
  let condensedConfig = fullConfig;
  if (core) {
    const coreIdx = AUFBAU_ORDER.findIndex((s) => s.label === core.cutoffLabel);
    const coreLabels = new Set(AUFBAU_ORDER.slice(0, coreIdx + 1).map((s) => s.label));
    const outer = subshells.filter((s) => !coreLabels.has(s.label));
    condensedConfig = `[${core.symbol}] ${outer.map((s) => `${s.label}${toSuperscript(s.electrons)}`).join(' ')}`;
  }

  // Shells array [K, L, M, ...]
  const maxN = Math.max(...subshells.map((s) => s.n));
  const shells = Array.from({ length: maxN }, (_, idx) => {
    const n = idx + 1;
    return subshells.filter((s) => s.n === n).reduce((sum, s) => sum + s.electrons, 0);
  });

  const valenceElectrons = shells[shells.length - 1] ?? 0;

  let unpairedElectrons = 0;
  for (const s of subshells) {
    for (const orb of s.orbitals) {
      if (orb.spins.length === 1) unpairedElectrons++;
    }
  }

  const magneticMomentBM = Number(Math.sqrt(unpairedElectrons * (unpairedElectrons + 2)).toFixed(2));

  // Differentiating electron (in Aufbau filling order, last filled subshell)
  const lastFilled = [...AUFBAU_ORDER]
    .reverse()
    .find((s) => (counts[s.label] ?? 0) > 0);
  let lastElectronQuantumNumbers: ElectronConfigResult['lastElectronQuantumNumbers'] = null;
  if (lastFilled) {
    const occ = subshells.find((s) => s.label === lastFilled.label);
    if (occ) {
      const eCount = occ.electrons;
      const numOrb = 2 * occ.l + 1;
      const idx = (eCount - 1) % numOrb;
      const ml = -occ.l + idx;
      const ms = eCount <= numOrb ? '+1/2' : '-1/2';
      lastElectronQuantumNumbers = { n: occ.n, l: occ.l, ml, ms };
    }
  }

  return {
    atomicNumber,
    fullConfig,
    condensedConfig,
    subshells,
    shells,
    valenceElectrons,
    unpairedElectrons,
    magneticMomentBM,
    isException: Boolean(exception),
    exceptionReason: exception?.reason,
    lastElectronQuantumNumbers,
  };
}
