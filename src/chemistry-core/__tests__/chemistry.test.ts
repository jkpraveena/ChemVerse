import { describe, expect, it } from 'vitest';
import katex from 'katex';
import {
  balanceChemicalEquation,
  calculateActivationEnergyFromTwoTemps,
  calculateArrheniusRateConstant,
  calculateColligativeProperties,
  calculateConcentrationAtTime,
  calculateDilutionVolume,
  calculateFaradayMassDeposited,
  calculateHalfLife,
  calculateHendersonHasselbalchAcidBuffer,
  calculateKpFromKc,
  calculateMolality,
  calculateMolarityFromMass,
  calculateNernstPotential,
  calculateRaoultVaporPressure,
  calculateStandardCellPotential,
  calculateStrongAcidPH,
  calculateTitrationPH,
  calculateWeakAcidPH,
  ELEMENTS,
  formatFormulaToLatex,
  generateTitrationCurve,
  getElectronConfiguration,
  getEquivalencePoints,
  parseChemicalFormula,
  predictEquilibriumShift,
  solveQuadraticEquilibriumABto2C,
} from '../index';

describe('chemistry-core: periodic table & electron configuration', () => {
  it('contains all 118 IUPAC elements', () => {
    expect(ELEMENTS).toHaveLength(118);
    expect(ELEMENTS[0].symbol).toBe('H');
    expect(ELEMENTS[117].symbol).toBe('Og');
  });

  it('computes Aufbau and NIST ground-state exceptions (Cr Z=24, Cu Z=29)', () => {
    const cr = getElectronConfiguration(24);
    expect(cr.isException).toBe(true);
    expect(cr.condensedConfig).toBe('[Ar] 3d⁵ 4s¹');
    expect(cr.unpairedElectrons).toBe(6);
    expect(cr.magneticMomentBM).toBeCloseTo(6.93, 2);

    const cu = getElectronConfiguration(29);
    expect(cu.isException).toBe(true);
    expect(cu.condensedConfig).toBe('[Ar] 3d¹⁰ 4s¹');
    expect(cu.unpairedElectrons).toBe(1);

    const carbon = getElectronConfiguration(6);
    expect(carbon.isException).toBe(false);
    expect(carbon.fullConfig).toBe('1s² 2s² 2p²');
    expect(carbon.unpairedElectrons).toBe(2);
  });

  it('throws on invalid atomic numbers', () => {
    expect(() => getElectronConfiguration(0)).toThrow();
    expect(() => getElectronConfiguration(119)).toThrow();
  });
});

describe('chemistry-core: formula parser & equation balancing', () => {
  it('parses complex formulas, hydrates, and ions accurately', () => {
    const hydrate = parseChemicalFormula('CuSO4.5H2O');
    expect(hydrate.elements).toEqual({ Cu: 1, S: 1, O: 9, H: 10 });
    expect(hydrate.molarMass).toBeCloseTo(249.68, 1);

    const permanganate = parseChemicalFormula('MnO4^-');
    expect(permanganate.elements).toEqual({ Mn: 1, O: 4 });
    expect(permanganate.charge).toBe(-1);
  });

  it('balances molecular and combustion equations with atom conservation', () => {
    const res1 = balanceChemicalEquation('Fe + O2 -> Fe2O3');
    expect(res1.valid).toBe(true);
    expect(res1.balancedEquation).toBe('4 Fe + 3 O2 -> 2 Fe2O3');
    expect(res1.atomConservation.every((a) => a.balanced)).toBe(true);

    const comb = balanceChemicalEquation('C3H8 + O2 -> CO2 + H2O');
    expect(comb.valid).toBe(true);
    expect(comb.balancedEquation).toBe('C3H8 + 5 O2 -> 3 CO2 + 4 H2O');
    expect(comb.classification).toBe('Combustion');
  });

  it('balances ionic redox equations while conserving both atoms and charge', () => {
    const redox = balanceChemicalEquation('MnO4^- + Fe^2+ + H+ -> Mn^2+ + Fe^3+ + H2O');
    expect(redox.valid).toBe(true);
    expect(redox.balancedEquation).toBe('MnO4^- + 5 Fe^2+ + 8 H+ -> Mn^2+ + 5 Fe^3+ + 4 H2O');
    expect(redox.chargeConservation.balanced).toBe(true);
    expect(redox.chargeConservation.reactantCharge).toBe(17);
    expect(redox.chargeConservation.productCharge).toBe(17);
    expect(redox.classification).toBe('Redox');
  });

  it('rejects impossible or malformed equations gracefully', () => {
    const bad = balanceChemicalEquation('H2 + O2 -> CO2');
    expect(bad.valid).toBe(false);
    expect(bad.error).toBeTruthy();
    expect(bad.equationLatex).toBe('');
  });

  it('generates valid KaTeX equationLatex for both subscripts and ionic charges', () => {
    const molecular = balanceChemicalEquation('Fe + O2 -> Fe2O3');
    expect(molecular.equationLatex).toContain('\\mathrm{Fe}_{2}\\mathrm{O}_{3}');
    expect(() => katex.renderToString(molecular.equationLatex, { displayMode: true, throwOnError: true })).not.toThrow();

    const redox = balanceChemicalEquation('MnO4^- + Fe^2+ + H+ -> Mn^2+ + Fe^3+ + H2O');
    expect(redox.equationLatex).toContain('\\mathrm{MnO}_{4}^{-}');
    expect(redox.equationLatex).toContain('\\mathrm{Fe}^{2+}');
    expect(redox.equationLatex).toContain('\\mathrm{H}^{+}');
    expect(redox.equationLatex).toContain('\\mathrm{Mn}^{2+}');
    expect(redox.equationLatex).toContain('\\mathrm{Fe}^{3+}');
    expect(redox.equationLatex).toContain('\\mathrm{H}_{2}\\mathrm{O}');
    const rendered = katex.renderToString(redox.equationLatex, { displayMode: true, throwOnError: true });
    expect(rendered).not.toContain('katex-error');

    const dichromate = balanceChemicalEquation('Cr2O7^2- + Fe^2+ + H+ -> Cr^3+ + Fe^3+ + H2O');
    expect(dichromate.equationLatex).toContain('\\mathrm{Cr}_{2}\\mathrm{O}_{7}^{2-}');
    expect(() => katex.renderToString(dichromate.equationLatex, { displayMode: true, throwOnError: true })).not.toThrow();

    const hydrate = parseChemicalFormula('CuSO4.5H2O');
    expect(formatFormulaToLatex(hydrate)).toBe('\\mathrm{CuSO}_{4}\\cdot 5\\,\\mathrm{H}_{2}\\mathrm{O}');
    expect(() => katex.renderToString(formatFormulaToLatex(hydrate), { throwOnError: true })).not.toThrow();
  });
});

describe('chemistry-core: solutions & colligative properties', () => {
  it('calculates molarity, molality, dilution, Raoult, and boiling point elevation', () => {
    // 58.44 g NaCl (1 mol) in 500 mL = 2.0 M
    expect(calculateMolarityFromMass(58.44, 58.44, 500)).toBeCloseTo(2.0, 4);
    expect(calculateMolality(0.5, 0.25)).toBeCloseTo(2.0, 4);
    expect(calculateDilutionVolume(1.0, 250, 0.25)).toBeCloseTo(1000, 4);

    const raoult = calculateRaoultVaporPressure(0.4, 100, 50);
    expect(raoult.pTotal).toBeCloseTo(70, 4);

    const coll = calculateColligativeProperties({ molality: 1.0, vantHoffFactor: 2 });
    expect(coll.deltaTb).toBeCloseTo(1.024, 3);
    expect(coll.deltaTf).toBeCloseTo(3.72, 2);
  });
});

describe('chemistry-core: pH, buffers & chemical equilibrium', () => {
  it('handles dilute strong acid without unphysical pH > 7', () => {
    const pH = calculateStrongAcidPH(1e-8);
    expect(pH).toBeGreaterThan(6.9);
    expect(pH).toBeLessThan(7.0);
  });

  it('calculates weak acid pH and Henderson-Hasselbalch buffer pH', () => {
    const acetic = calculateWeakAcidPH(0.1, 1.75e-5);
    expect(acetic.pH).toBeCloseTo(2.88, 1);

    const buf = calculateHendersonHasselbalchAcidBuffer(4.76, 0.1, 0.1);
    expect(buf).toBeCloseTo(4.76, 4);
  });

  it('calculates Kp from Kc, reaction direction, and ICE quadratic equilibrium', () => {
    const kp = calculateKpFromKc(0.5, -2, 700);
    expect(kp).toBeCloseTo(0.5 * Math.pow(0.08314 * 700, -2), 6);

    expect(predictEquilibriumShift(0.2, 1.5).direction).toBe('Forward');
    expect(predictEquilibriumShift(3.0, 1.5).direction).toBe('Reverse');

    const ice = solveQuadraticEquilibriumABto2C(1.0, 1.0, 4.0);
    // (2x)^2 / (1-x)^2 = 4 => 2x/(1-x) = 2 => 2x = 2 - 2x => x = 0.5
    expect(ice.x).toBeCloseTo(0.5, 4);
    expect(ice.eqC).toBeCloseTo(1.0, 4);
  });
});

describe('chemistry-core: kinetics & electrochemistry', () => {
  it('computes first-order decay, half-life, and Arrhenius rate constants', () => {
    const k = 0.693147;
    expect(calculateHalfLife(1, 1.0, k)).toBeCloseTo(1.0, 4);
    expect(calculateConcentrationAtTime(1, 2.0, k, 2.0)).toBeCloseTo(0.5, 4);

    const kT = calculateArrheniusRateConstant(1e10, 50, 300);
    expect(kT).toBeGreaterThan(0);

    const k2 = calculateArrheniusRateConstant(1e10, 50, 310);
    const recoveredEa = calculateActivationEnergyFromTwoTemps(kT, 300, k2, 310);
    expect(recoveredEa).toBeCloseTo(50, 4);
  });

  it('computes Daniell cell E0, Nernst potential, ΔG°, and Faraday mass', () => {
    const e0 = calculateStandardCellPotential(0.34, -0.76);
    expect(e0).toBeCloseTo(1.10, 4);

    const nernst = calculateNernstPotential({
      e0Cell: 1.10,
      electronsTransferred: 2,
      reactionQuotientQ: 10,
      temperatureK: 298.15,
    });
    expect(nernst.eCell).toBeCloseTo(1.10 - 0.02958, 3);
    expect(nernst.deltaG0KJ).toBeLessThan(-210);

    const dep = calculateFaradayMassDeposited({
      currentAmperes: 2,
      timeSeconds: 964.8533212,
      molarMassGPerMol: 63.546,
      nFactor: 2,
    });
    expect(dep.molesDeposited).toBeCloseTo(0.01, 4);
  });
});

describe('chemistry-core: acid-base titration solver', () => {
  it('solves Strong Acid + Strong Base equivalence point at pH 7.00', () => {
    const cfg = {
      analyteId: 'hcl' as const,
      analyteConcM: 0.1,
      analyteVolMl: 25,
      titrantId: 'naoh' as const,
      titrantConcM: 0.1,
    };
    const eq = getEquivalencePoints(cfg);
    expect(eq.primaryEqVolumeMl).toBeCloseTo(25.0, 2);
    expect(eq.primaryEqPH).toBeCloseTo(7.0, 2);
  });

  it('solves Weak Acid (CH3COOH) + Strong Base (NaOH) half-equivalence pH ≈ pKa and basic equivalence', () => {
    const cfg = {
      analyteId: 'ch3cooh' as const,
      analyteConcM: 0.1,
      analyteVolMl: 25,
      titrantId: 'naoh' as const,
      titrantConcM: 0.1,
    };
    const halfEqPH = calculateTitrationPH({ ...cfg, titrantAddedMl: 12.5 });
    const expectedPKa = -Math.log10(1.75e-5); // ~4.757
    expect(halfEqPH).toBeCloseTo(expectedPKa, 1);

    const eq = getEquivalencePoints(cfg);
    expect(eq.primaryEqPH).toBeGreaterThan(8.5);

    const curve = generateTitrationCurve(cfg);
    expect(curve.length).toBeGreaterThan(50);
  });
});
