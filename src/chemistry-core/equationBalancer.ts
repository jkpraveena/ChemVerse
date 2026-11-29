import { ParsedFormula, parseChemicalFormula } from './formulaParser';

export interface BalancedTerm {
  coefficient: number;
  formula: string;
  parsed: ParsedFormula;
}

export type ReactionClassification =
  | 'Combustion'
  | 'Acid-Base Neutralization'
  | 'Redox'
  | 'Combination'
  | 'Decomposition'
  | 'Single Displacement'
  | 'Double Displacement'
  | 'Balanced Transformation';

export interface OxidationDetail {
  formula: string;
  states: Record<string, number>;
}

export interface BalancedEquationResult {
  valid: boolean;
  balancedEquation: string;
  equationLatex: string;
  reactants: BalancedTerm[];
  products: BalancedTerm[];
  classification: ReactionClassification;
  atomConservation: Array<{ element: string; reactantCount: number; productCount: number; balanced: boolean }>;
  chargeConservation: { reactantCharge: number; productCharge: number; balanced: boolean };
  steps: string[];
  oxidationStates: OxidationDetail[];
  error?: string;
}

export function formatFormulaToLatex(parsed: ParsedFormula): string {
  if (parsed.isElectron) {
    return 'e^{-}';
  }

  const stateMatch = parsed.raw.match(/\((aq|s|l|g)\)$/i);
  const stateSuffix = stateMatch ? `(${stateMatch[1].toLowerCase()})` : '';

  const segments = parsed.formulaWithoutCharge.split('.');
  const formattedBody = segments
    .map((segment, segIdx) => {
      let rest = segment;
      let hydratePrefix = '';
      if (segIdx > 0) {
        const leadingCoeff = rest.match(/^(\d+)/);
        if (leadingCoeff) {
          hydratePrefix = `${leadingCoeff[1]}\\,`;
          rest = rest.slice(leadingCoeff[1].length);
        }
      }

      const tokenized = rest.replace(/([A-Za-z()[\]]+)|(\d+)/g, (_m, textPart: string | undefined, numPart: string | undefined) => {
        if (textPart) return `\\mathrm{${textPart}}`;
        if (numPart) return `_{${numPart}}`;
        return '';
      });

      return `${hydratePrefix}${tokenized}`;
    })
    .join('\\cdot ');

  let chargeLatex = '';
  if (parsed.charge === 1) chargeLatex = '^{+}';
  else if (parsed.charge === -1) chargeLatex = '^{-}';
  else if (parsed.charge > 1) chargeLatex = `^{${parsed.charge}+}`;
  else if (parsed.charge < -1) chargeLatex = `^{${Math.abs(parsed.charge)}-}`;

  return `${formattedBody}${chargeLatex}${stateSuffix}`;
}

function formatEquationSideLatex(terms: BalancedTerm[]): string {
  return terms
    .map((term) => {
      const coeffPrefix = term.coefficient === 1 ? '' : `${term.coefficient}\\,`;
      return `${coeffPrefix}${formatFormulaToLatex(term.parsed)}`;
    })
    .join(' + ');
}

// Exact BigInt rational arithmetic for guaranteed exact stoichiometry
interface Frac {
  num: bigint;
  den: bigint;
}

function gcdBig(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

function lcmBig(a: bigint, b: bigint): bigint {
  if (a === 0n || b === 0n) return 0n;
  return (a / gcdBig(a, b)) * b;
}

function makeFrac(num: bigint, den = 1n): Frac {
  if (den === 0n) throw new Error('Division by zero in matrix solver.');
  if (num === 0n) return { num: 0n, den: 1n };
  const sign = den < 0n ? -1n : 1n;
  const g = gcdBig(num, den);
  return { num: (num * sign) / g, den: (den * sign) / g };
}

function subFrac(a: Frac, b: Frac): Frac {
  return makeFrac(a.num * b.den - b.num * a.den, a.den * b.den);
}

function mulFrac(a: Frac, b: Frac): Frac {
  return makeFrac(a.num * b.num, a.den * b.den);
}

function divFrac(a: Frac, b: Frac): Frac {
  return makeFrac(a.num * b.den, a.den * b.num);
}

function computeNullspaceBasis(matrix: number[][]): bigint[][] {
  const rows = matrix.length;
  const cols = matrix[0]?.length ?? 0;
  const m: Frac[][] = matrix.map((r) => r.map((v) => makeFrac(BigInt(v))));

  const pivotCols: number[] = [];
  let pivotRow = 0;

  for (let col = 0; col < cols && pivotRow < rows; col++) {
    let sel = -1;
    for (let r = pivotRow; r < rows; r++) {
      if (m[r][col].num !== 0n) {
        sel = r;
        break;
      }
    }
    if (sel === -1) continue;

    // Swap rows
    [m[pivotRow], m[sel]] = [m[sel], m[pivotRow]];

    // Normalize pivot row
    const pivotVal = m[pivotRow][col];
    for (let c = col; c < cols; c++) {
      m[pivotRow][c] = divFrac(m[pivotRow][c], pivotVal);
    }

    // Eliminate other rows
    for (let r = 0; r < rows; r++) {
      if (r === pivotRow || m[r][col].num === 0n) continue;
      const factor = m[r][col];
      for (let c = col; c < cols; c++) {
        m[r][c] = subFrac(m[r][c], mulFrac(factor, m[pivotRow][c]));
      }
    }

    pivotCols.push(col);
    pivotRow++;
  }

  const pivotSet = new Set(pivotCols);
  const freeCols: number[] = [];
  for (let c = 0; c < cols; c++) {
    if (!pivotSet.has(c)) freeCols.push(c);
  }

  const basis: bigint[][] = [];
  for (const freeCol of freeCols) {
    const vec: Frac[] = Array.from({ length: cols }, () => makeFrac(0n));
    vec[freeCol] = makeFrac(1n);
    for (let i = 0; i < pivotCols.length; i++) {
      const pCol = pivotCols[i];
      vec[pCol] = makeFrac(-m[i][freeCol].num, m[i][freeCol].den);
    }

    // Scale to smallest integer vector
    let commonDen = 1n;
    for (const f of vec) {
      commonDen = lcmBig(commonDen, f.den);
    }
    const intVec = vec.map((f) => (f.num * commonDen) / f.den);
    let g = 0n;
    for (const v of intVec) {
      g = gcdBig(g, v);
    }
    basis.push(intVec.map((v) => v / (g === 0n ? 1n : g)));
  }

  return basis;
}

/**
 * Estimates standard IUPAC oxidation numbers for common inorganic compounds & ions.
 */
export function estimateOxidationStates(parsed: ParsedFormula): Record<string, number> {
  if (parsed.isElectron) return {};
  const entries = Object.entries(parsed.elements);
  if (entries.length === 1) {
    const [sym, count] = entries[0];
    return { [sym]: Number((parsed.charge / count).toFixed(2)) };
  }

  const states: Record<string, number> = {};
  const remaining: Array<[string, number]> = [];

  const alkali = new Set(['Li', 'Na', 'K', 'Rb', 'Cs', 'Fr']);
  const alkalineEarth = new Set(['Be', 'Mg', 'Ca', 'Sr', 'Ba', 'Ra']);

  for (const [sym, count] of entries) {
    if (sym === 'F') {
      states[sym] = -1;
    } else if (alkali.has(sym)) {
      states[sym] = 1;
    } else if (alkalineEarth.has(sym)) {
      states[sym] = 2;
    } else if (sym === 'Al') {
      states[sym] = 3;
    } else if (sym === 'H') {
      // Metal hydrides check
      const hasOnlyActiveMetal = entries.every(([s]) => s === 'H' || alkali.has(s) || alkalineEarth.has(s));
      states[sym] = hasOnlyActiveMetal ? -1 : 1;
    } else if (sym === 'O') {
      // Peroxide check (e.g., H2O2, Na2O2, BaO2)
      const isH2O2 = entries.length === 2 && parsed.elements['H'] === 2 && count === 2 && parsed.charge === 0;
      const isNa2O2 = entries.length === 2 && parsed.elements['Na'] === 2 && count === 2 && parsed.charge === 0;
      const isOF2 = entries.length === 2 && parsed.elements['F'] === 2 && count === 1;
      if (isOF2) states[sym] = 2;
      else if (isH2O2 || isNa2O2) states[sym] = -1;
      else states[sym] = -2;
    } else {
      remaining.push([sym, count]);
    }
  }

  if (remaining.length === 1) {
    const [targetSym, targetCount] = remaining[0];
    let assignedSum = 0;
    for (const [sym, count] of entries) {
      if (sym !== targetSym) {
        assignedSum += (states[sym] ?? 0) * count;
      }
    }
    states[targetSym] = Number(((parsed.charge - assignedSum) / targetCount).toFixed(2));
  }

  return states;
}

function classifyReaction(
  reactants: BalancedTerm[],
  products: BalancedTerm[],
  oxidationStates: OxidationDetail[]
): ReactionClassification {
  const rFormulas = reactants.map((r) => r.parsed.formulaWithoutCharge);
  const pFormulas = products.map((p) => p.parsed.formulaWithoutCharge);

  // Combustion: O2 reactant producing CO2 / H2O
  if (rFormulas.includes('O2') && (pFormulas.includes('CO2') || pFormulas.includes('H2O')) && reactants.length >= 2) {
    return 'Combustion';
  }

  // Acid-Base Neutralization: H2O produced from acid + base / OH- / H+
  const hasWaterProduct = pFormulas.includes('H2O');
  const hasAcidOrBase = rFormulas.some((f) => f === 'H+' || f.startsWith('HCl') || f.startsWith('H2SO4') || f.startsWith('HNO3') || f === 'CH3COOH' || f.includes('OH'));
  if (hasWaterProduct && hasAcidOrBase && reactants.length === 2 && products.length === 2) {
    return 'Acid-Base Neutralization';
  }

  // Check oxidation number changes -> Redox
  const rOx = new Map<string, Set<number>>();
  const pOx = new Map<string, Set<number>>();
  oxidationStates.slice(0, reactants.length).forEach((d) => {
    for (const [el, ox] of Object.entries(d.states)) {
      if (!rOx.has(el)) rOx.set(el, new Set());
      rOx.get(el)!.add(ox);
    }
  });
  oxidationStates.slice(reactants.length).forEach((d) => {
    for (const [el, ox] of Object.entries(d.states)) {
      if (!pOx.has(el)) pOx.set(el, new Set());
      pOx.get(el)!.add(ox);
    }
  });

  for (const [el, rSet] of rOx.entries()) {
    const pSet = pOx.get(el);
    if (!pSet) continue;
    const rVals = [...rSet];
    const pVals = [...pSet];
    if (rVals.length === 1 && pVals.length === 1 && Math.abs(rVals[0] - pVals[0]) > 1e-6) {
      return 'Redox';
    }
  }

  if (reactants.length > 1 && products.length === 1) return 'Combination';
  if (reactants.length === 1 && products.length > 1) return 'Decomposition';
  if (reactants.length === 2 && products.length === 2) {
    const hasFreeElementReactant = reactants.some((r) => Object.keys(r.parsed.elements).length === 1 && r.parsed.charge === 0);
    const hasFreeElementProduct = products.some((p) => Object.keys(p.parsed.elements).length === 1 && p.parsed.charge === 0);
    if (hasFreeElementReactant && hasFreeElementProduct) return 'Single Displacement';
    return 'Double Displacement';
  }

  return 'Balanced Transformation';
}

function stripLeadingCoeff(term: string): string {
  // Remove accidental user-typed stoichiometric coefficient only when separated by space, e.g., "2 H2" -> "H2"
  return term.trim().replace(/^\d+\s+/, '');
}

function splitReactionTerms(side: string): string[] {
  const tokens: string[] = [];
  let current = '';
  const s = side.trim();
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '+') {
      const prev = s[i - 1] ?? '';
      const next = s[i + 1] ?? '';
      const precededBySpace = /\s/.test(prev);
      const followedBySpace = /\s/.test(next);
      const isCharge = !precededBySpace && (followedBySpace || i === s.length - 1 || next === '+');
      if (!isCharge && (precededBySpace || followedBySpace || /[A-Z(\[]/.test(next))) {
        const cleaned = stripLeadingCoeff(current);
        if (cleaned) tokens.push(cleaned);
        current = '';
        continue;
      }
    }
    current += ch;
  }
  const cleaned = stripLeadingCoeff(current);
  if (cleaned) tokens.push(cleaned);
  return tokens;
}

export function balanceChemicalEquation(rawInput: string): BalancedEquationResult {
  try {
    const normalized = rawInput.trim().replace(/->|=>|→|⇌|=/g, '->');
    const sides = normalized.split('->');
    if (sides.length !== 2 || !sides[0].trim() || !sides[1].trim()) {
      return {
        valid: false,
        balancedEquation: '',
        equationLatex: '',
        reactants: [],
        products: [],
        classification: 'Balanced Transformation',
        atomConservation: [],
        chargeConservation: { reactantCharge: 0, productCharge: 0, balanced: false },
        steps: [],
        oxidationStates: [],
        error: 'Enter an equation with reactants and products separated by -> or = (e.g., Fe + O2 -> Fe2O3).',
      };
    }

    const reactantStrs = splitReactionTerms(sides[0]);
    const productStrs = splitReactionTerms(sides[1]);

    if (reactantStrs.length === 0 || productStrs.length === 0) {
      throw new Error('Both reactants and products must contain at least one chemical species.');
    }

    const reactantParsed = reactantStrs.map((s) => parseChemicalFormula(s));
    const productParsed = productStrs.map((s) => parseChemicalFormula(s));
    const allSpecies = [...reactantParsed, ...productParsed];

    const elementSet = new Set<string>();
    for (const sp of allSpecies) {
      for (const el of Object.keys(sp.elements)) {
        elementSet.add(el);
      }
    }
    const elements = [...elementSet];

    // Check every element appears on both sides
    const rElemSet = new Set(reactantParsed.flatMap((p) => Object.keys(p.elements)));
    const pElemSet = new Set(productParsed.flatMap((p) => Object.keys(p.elements)));
    for (const el of elements) {
      if (!rElemSet.has(el) || !pElemSet.has(el)) {
        throw new Error(`Element "${el}" appears on only one side of the equation. Verify your species.`);
      }
    }

    const numCols = allSpecies.length;
    const matrix: number[][] = [];

    for (const el of elements) {
      const row: number[] = [];
      reactantParsed.forEach((sp) => row.push(sp.elements[el] ?? 0));
      productParsed.forEach((sp) => row.push(-(sp.elements[el] ?? 0)));
      matrix.push(row);
    }

    // Charge conservation row if any species is charged
    const hasCharge = allSpecies.some((sp) => sp.charge !== 0);
    if (hasCharge) {
      const chargeRow: number[] = [];
      reactantParsed.forEach((sp) => chargeRow.push(sp.charge));
      productParsed.forEach((sp) => chargeRow.push(-sp.charge));
      matrix.push(chargeRow);
    }

    const basis = computeNullspaceBasis(matrix);
    if (basis.length === 0) {
      throw new Error('No non-trivial stoichiometric balance exists for these species (cannot conserve atoms and charge).');
    }
    if (basis.length > 1) {
      throw new Error('This system has multiple independent reactions (underdetermined). Provide a single reaction.');
    }

    let coeffs = basis[0];
    if (coeffs.every((c) => c < 0n)) {
      coeffs = coeffs.map((c) => -c);
    }
    if (coeffs.some((c) => c <= 0n)) {
      throw new Error('Cannot balance with strictly positive coefficients; check reactants and products.');
    }

    const numCoeffs = coeffs.map((c) => Number(c));
    if (numCoeffs.some((c) => !Number.isSafeInteger(c) || c > 10000)) {
      throw new Error('Stoichiometric coefficients exceed safe bounds.');
    }

    const reactants: BalancedTerm[] = reactantParsed.map((parsed, idx) => ({
      coefficient: numCoeffs[idx],
      formula: parsed.raw,
      parsed,
    }));

    const products: BalancedTerm[] = productParsed.map((parsed, idx) => ({
      coefficient: numCoeffs[reactants.length + idx],
      formula: parsed.raw,
      parsed,
    }));

    // Verify conservation explicitly
    const atomConservation = elements.map((element) => {
      const reactantCount = reactants.reduce((s, t) => s + t.coefficient * (t.parsed.elements[element] ?? 0), 0);
      const productCount = products.reduce((s, t) => s + t.coefficient * (t.parsed.elements[element] ?? 0), 0);
      return {
        element,
        reactantCount,
        productCount,
        balanced: reactantCount === productCount,
      };
    });

    const reactantCharge = reactants.reduce((s, t) => s + t.coefficient * t.parsed.charge, 0);
    const productCharge = products.reduce((s, t) => s + t.coefficient * t.parsed.charge, 0);
    const chargeConservation = {
      reactantCharge,
      productCharge,
      balanced: reactantCharge === productCharge,
    };

    const formatSide = (terms: BalancedTerm[]) =>
      terms.map((t) => (t.coefficient === 1 ? t.formula : `${t.coefficient} ${t.formula}`)).join(' + ');

    const balancedEquation = `${formatSide(reactants)} -> ${formatSide(products)}`;
    const equationLatex = `${formatEquationSideLatex(reactants)} \\longrightarrow ${formatEquationSideLatex(products)}`;

    const oxidationStates: OxidationDetail[] = [...reactants, ...products].map((t) => ({
      formula: t.formula,
      states: estimateOxidationStates(t.parsed),
    }));

    const classification = classifyReaction(reactants, products, oxidationStates);

    const steps: string[] = [
      `1. Parse ${reactants.length} reactant(s) and ${products.length} product(s) across ${elements.length} element(s): ${elements.join(', ')}.`,
      `2. Formulate linear conservation equations for each element${hasCharge ? ' and total ionic charge' : ''}.`,
      `3. Solve the homogeneous linear system via exact rational Gaussian elimination to obtain smallest positive integers: [${numCoeffs.join(', ')}].`,
      `4. Verify conservation: all ${elements.length} atom counts match${hasCharge ? ` and net charge is ${reactantCharge >= 0 ? `+${reactantCharge}` : reactantCharge} on both sides` : ''}.`,
    ];

    return {
      valid: atomConservation.every((a) => a.balanced) && chargeConservation.balanced,
      balancedEquation,
      equationLatex,
      reactants,
      products,
      classification,
      atomConservation,
      chargeConservation,
      steps,
      oxidationStates,
    };
  } catch (err) {
    return {
      valid: false,
      balancedEquation: '',
      equationLatex: '',
      reactants: [],
      products: [],
      classification: 'Balanced Transformation',
      atomConservation: [],
      chargeConservation: { reactantCharge: 0, productCharge: 0, balanced: false },
      steps: [],
      oxidationStates: [],
      error: err instanceof Error ? err.message : 'Unable to balance equation.',
    };
  }
}
