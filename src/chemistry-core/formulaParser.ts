import { ELEMENT_BY_SYMBOL } from './elements';

export interface ParsedFormula {
  raw: string;
  formulaWithoutCharge: string;
  elements: Record<string, number>;
  charge: number;
  molarMass: number;
  isElectron: boolean;
  composition: Array<{ symbol: string; count: number; massPercent: number }>;
}

function mergeCounts(target: Record<string, number>, src: Record<string, number>, factor = 1): void {
  for (const [sym, cnt] of Object.entries(src)) {
    target[sym] = (target[sym] ?? 0) + cnt * factor;
  }
}

function parsePart(expr: string): Record<string, number> {
  let i = 0;
  const n = expr.length;

  function parseGroup(): Record<string, number> {
    const counts: Record<string, number> = {};
    while (i < n) {
      const ch = expr[i];
      if (ch === '(' || ch === '[') {
        const closing = ch === '(' ? ')' : ']';
        i++;
        const inner = parseGroup();
        if (expr[i] !== closing) {
          throw new Error(`Unmatched '${ch}' in formula "${expr}".`);
        }
        i++;
        const mult = parseNumber() ?? 1;
        mergeCounts(counts, inner, mult);
      } else if (ch === ')' || ch === ']') {
        break;
      } else if (/[A-Z]/.test(ch)) {
        let sym = ch;
        i++;
        while (i < n && /[a-z]/.test(expr[i])) {
          sym += expr[i];
          i++;
        }
        if (!ELEMENT_BY_SYMBOL[sym]) {
          throw new Error(`Unknown chemical element symbol "${sym}" in "${expr}".`);
        }
        const mult = parseNumber() ?? 1;
        counts[sym] = (counts[sym] ?? 0) + mult;
      } else {
        throw new Error(`Unexpected character '${ch}' at position ${i + 1} in "${expr}".`);
      }
    }
    return counts;
  }

  function parseNumber(): number | null {
    const start = i;
    while (i < n && /[0-9]/.test(expr[i])) {
      i++;
    }
    if (i === start) return null;
    const val = Number.parseInt(expr.slice(start, i), 10);
    if (!Number.isFinite(val) || val <= 0) {
      throw new Error(`Invalid subscript in formula "${expr}".`);
    }
    return val;
  }

  const result = parseGroup();
  if (i !== n) {
    throw new Error(`Unexpected trailing bracket in formula "${expr}".`);
  }
  return result;
}

/**
 * Parses a chemical species such as:
 *   H2O, Ca(OH)2, K4[Fe(CN)6], CuSO4.5H2O, MnO4^-, Cr2O7^2-, Fe^3+, SO4^2-, H+, OH-, e-
 */
export function parseChemicalFormula(input: string): ParsedFormula {
  const raw = input.trim().replace(/\s+/g, '');
  if (!raw) {
    throw new Error('Formula cannot be empty.');
  }

  // Handle electron e- or e^-
  if (raw === 'e-' || raw === 'e^-') {
    return {
      raw,
      formulaWithoutCharge: 'e',
      elements: {},
      charge: -1,
      molarMass: 0.00054858,
      isElectron: true,
      composition: [],
    };
  }

  // Strip physical state tags if supplied like (aq), (s), (l), (g)
  let body = raw.replace(/\((aq|s|l|g)\)$/i, '');

  // Extract charge suffix if present:
  // Forms: ^2+, ^2-, ^+, ^-, or trailing + / - with optional single digit after ^
  let charge = 0;
  const caretCharge = body.match(/\^(\d*)([+-])$/);
  if (caretCharge) {
    const mag = caretCharge[1] ? Number.parseInt(caretCharge[1], 10) : 1;
    charge = caretCharge[2] === '+' ? mag : -mag;
    body = body.slice(0, caretCharge.index);
  } else {
    // Allow trailing +, -, 2+, 2- when unambiguously a charge (e.g. H+, OH-, Fe3+, SO42- is ambiguous so require ^ for multi-digit after number unless single +/-)
    const simpleSign = body.match(/([+-])$/);
    if (simpleSign) {
      // Check if preceded by ^ already handled; check if preceded by digits that look like ^2+ without caret? No, require ^ for >1 charge unless like Fe3+ where user omitted ^?
      // Safely support H+, OH-, Na+, Cl-, NH4+, MnO4-, NO3- (single +/- at end)
      charge = simpleSign[1] === '+' ? 1 : -1;
      body = body.slice(0, -1);
    }
  }

  if (!body) {
    throw new Error(`Invalid chemical formula "${input}".`);
  }

  // Split hydrate parts on '.' or '·'
  const parts = body.split(/[.·]/);
  const elements: Record<string, number> = {};

  for (const part of parts) {
    if (!part) {
      throw new Error(`Invalid hydrate separator in "${input}".`);
    }
    const leadMatch = part.match(/^(\d+)(.+)$/);
    const coeff = leadMatch ? Number.parseInt(leadMatch[1], 10) : 1;
    const formulaPart = leadMatch ? leadMatch[2] : part;
    const parsedPart = parsePart(formulaPart);
    mergeCounts(elements, parsedPart, coeff);
  }

  if (Object.keys(elements).length === 0) {
    throw new Error(`No elements found in formula "${input}".`);
  }

  let molarMass = 0;
  for (const [sym, count] of Object.entries(elements)) {
    molarMass += ELEMENT_BY_SYMBOL[sym].atomicMass * count;
  }

  const composition = Object.entries(elements).map(([symbol, count]) => {
    const partMass = ELEMENT_BY_SYMBOL[symbol].atomicMass * count;
    return {
      symbol,
      count,
      massPercent: molarMass > 0 ? Number(((partMass / molarMass) * 100).toFixed(2)) : 0,
    };
  });

  return {
    raw,
    formulaWithoutCharge: body,
    elements,
    charge,
    molarMass: Number(molarMass.toFixed(4)),
    isElectron: false,
    composition,
  };
}
