export type ElementBlock = 's' | 'p' | 'd' | 'f';

export type ElementCategory =
  | 'alkali-metal'
  | 'alkaline-earth'
  | 'transition-metal'
  | 'post-transition'
  | 'metalloid'
  | 'reactive-nonmetal'
  | 'noble-gas'
  | 'lanthanide'
  | 'actinide';

export interface ChemicalElement {
  atomicNumber: number;
  symbol: string;
  name: string;
  tamilName: string;
  tamilVerified: boolean;
  atomicMass: number;
  group: number; // 1..18 (3 for La-Lu, Ac-Lr in standard placement; f-block display handled by layout)
  period: number; // 1..7
  block: ElementBlock;
  category: ElementCategory;
  stateAtSTP: 'Solid' | 'Liquid' | 'Gas';
  electronegativity: number | null; // Pauling scale
  ionizationEnergy: number | null; // First IE in kJ/mol
  atomicRadius: number | null; // Empirical/calculated covalent/metallic radius in pm
  meltingPointK: number | null;
  boilingPointK: number | null;
  density: number | null; // g/cm^3 (or g/L for gases at STP noted in UI)
  cpkColor: string;
  shells: number[];
  source: string;
}

// Compact tuple format: [Z, symbol, name, tamilName, tamilVerified, mass, group, period, block, category, state, en, ie_kJmol, radius_pm, mpK, bpK, density, cpk]
type RawElement = [
  number,
  string,
  string,
  string,
  boolean,
  number,
  number,
  number,
  ElementBlock,
  ElementCategory,
  'Solid' | 'Liquid' | 'Gas',
  number | null,
  number | null,
  number | null,
  number | null,
  number | null,
  number | null,
  string
];

const RAW_ELEMENTS: RawElement[] = [
  [1, 'H', 'Hydrogen', 'ஹைட்ரஜன்', true, 1.008, 1, 1, 's', 'reactive-nonmetal', 'Gas', 2.20, 1312.0, 53, 14.01, 20.28, 0.00008988, '#FFFFFF'],
  [2, 'He', 'Helium', 'ஹீலியம்', true, 4.0026, 18, 1, 's', 'noble-gas', 'Gas', null, 2372.3, 31, 0.95, 4.22, 0.0001785, '#D9FFFF'],
  [3, 'Li', 'Lithium', 'லித்தியம்', true, 6.94, 1, 2, 's', 'alkali-metal', 'Solid', 0.98, 520.2, 167, 453.69, 1615, 0.534, '#CC80FF'],
  [4, 'Be', 'Beryllium', 'பெரிலியம்', true, 9.0122, 2, 2, 's', 'alkaline-earth', 'Solid', 1.57, 899.5, 112, 1560, 2742, 1.85, '#C2FF00'],
  [5, 'B', 'Boron', 'போரான்', true, 10.81, 13, 2, 'p', 'metalloid', 'Solid', 2.04, 800.6, 87, 2349, 4200, 2.34, '#FFB5B5'],
  [6, 'C', 'Carbon', 'கார்பன்', true, 12.011, 14, 2, 'p', 'reactive-nonmetal', 'Solid', 2.55, 1086.5, 67, 3800, 4300, 2.267, '#404040'],
  [7, 'N', 'Nitrogen', 'நைட்ரஜன்', true, 14.007, 15, 2, 'p', 'reactive-nonmetal', 'Gas', 3.04, 1402.3, 56, 63.15, 77.36, 0.001251, '#3050F8'],
  [8, 'O', 'Oxygen', 'ஆக்ஸிஜன்', true, 15.999, 16, 2, 'p', 'reactive-nonmetal', 'Gas', 3.44, 1313.9, 48, 54.36, 90.20, 0.001429, '#FF0D0D'],
  [9, 'F', 'Fluorine', 'ஃப்ளூரின்', true, 18.998, 17, 2, 'p', 'reactive-nonmetal', 'Gas', 3.98, 1681.0, 42, 53.53, 85.03, 0.001696, '#90E050'],
  [10, 'Ne', 'Neon', 'நியான்', true, 20.180, 18, 2, 'p', 'noble-gas', 'Gas', null, 2080.7, 38, 24.56, 27.07, 0.0008999, '#B3E3F5'],
  [11, 'Na', 'Sodium', 'சோடியம்', true, 22.990, 1, 3, 's', 'alkali-metal', 'Solid', 0.93, 495.8, 190, 370.87, 1156, 0.968, '#AB5CF2'],
  [12, 'Mg', 'Magnesium', 'மெக்னீசியம்', true, 24.305, 2, 3, 's', 'alkaline-earth', 'Solid', 1.31, 737.7, 145, 923, 1363, 1.738, '#8AFF00'],
  [13, 'Al', 'Aluminium', 'அலுமினியம்', true, 26.982, 13, 3, 'p', 'post-transition', 'Solid', 1.61, 577.5, 118, 933.47, 2792, 2.70, '#BFA6A6'],
  [14, 'Si', 'Silicon', 'சிலிக்கான்', true, 28.085, 14, 3, 'p', 'metalloid', 'Solid', 1.90, 786.5, 111, 1687, 3538, 2.329, '#F0C8A0'],
  [15, 'P', 'Phosphorus', 'பாஸ்பரஸ்', true, 30.974, 15, 3, 'p', 'reactive-nonmetal', 'Solid', 2.19, 1011.8, 98, 317.30, 553.6, 1.823, '#FF8000'],
  [16, 'S', 'Sulfur', 'சல்பர் (கந்தகம்)', true, 32.06, 16, 3, 'p', 'reactive-nonmetal', 'Solid', 2.58, 999.6, 88, 388.36, 717.8, 2.07, '#FFFF30'],
  [17, 'Cl', 'Chlorine', 'குளோரின்', true, 35.45, 17, 3, 'p', 'reactive-nonmetal', 'Gas', 3.16, 1251.2, 79, 171.6, 239.11, 0.0032, '#1FF01F'],
  [18, 'Ar', 'Argon', 'ஆர்கான்', true, 39.948, 18, 3, 'p', 'noble-gas', 'Gas', null, 1520.6, 71, 83.80, 87.30, 0.001784, '#80D1E3'],
  [19, 'K', 'Potassium', 'பொட்டாசியம்', true, 39.098, 1, 4, 's', 'alkali-metal', 'Solid', 0.82, 418.8, 243, 336.53, 1032, 0.862, '#8F40D4'],
  [20, 'Ca', 'Calcium', 'கால்சியம்', true, 40.078, 2, 4, 's', 'alkaline-earth', 'Solid', 1.00, 589.8, 194, 1115, 1757, 1.55, '#3DFF00'],
  [21, 'Sc', 'Scandium', 'ஸ்காண்டியம்', true, 44.956, 3, 4, 'd', 'transition-metal', 'Solid', 1.36, 633.1, 184, 1814, 3109, 2.985, '#E6E6E6'],
  [22, 'Ti', 'Titanium', 'டைட்டானியம்', true, 47.867, 4, 4, 'd', 'transition-metal', 'Solid', 1.54, 658.8, 176, 1941, 3560, 4.506, '#BFC2C7'],
  [23, 'V', 'Vanadium', 'வனேடியம்', true, 50.942, 5, 4, 'd', 'transition-metal', 'Solid', 1.63, 650.9, 171, 2183, 3680, 6.11, '#A6A6AB'],
  [24, 'Cr', 'Chromium', 'குரோமியம்', true, 51.996, 6, 4, 'd', 'transition-metal', 'Solid', 1.66, 652.9, 166, 2180, 2944, 7.15, '#8A99C7'],
  [25, 'Mn', 'Manganese', 'மாங்கனீசு', true, 54.938, 7, 4, 'd', 'transition-metal', 'Solid', 1.55, 717.3, 161, 1519, 2334, 7.21, '#9C7AC7'],
  [26, 'Fe', 'Iron', 'இரும்பு', true, 55.845, 8, 4, 'd', 'transition-metal', 'Solid', 1.83, 762.5, 156, 1811, 3134, 7.874, '#E06633'],
  [27, 'Co', 'Cobalt', 'கோபால்ட்', true, 58.933, 9, 4, 'd', 'transition-metal', 'Solid', 1.88, 760.4, 152, 1768, 3200, 8.90, '#F090A0'],
  [28, 'Ni', 'Nickel', 'நிக்கல்', true, 58.693, 10, 4, 'd', 'transition-metal', 'Solid', 1.91, 737.1, 149, 1728, 3186, 8.908, '#50D050'],
  [29, 'Cu', 'Copper', 'தாமிரம்', true, 63.546, 11, 4, 'd', 'transition-metal', 'Solid', 1.90, 745.5, 145, 1357.77, 2835, 8.96, '#C88033'],
  [30, 'Zn', 'Zinc', 'துத்தநாகம்', true, 65.38, 12, 4, 'd', 'transition-metal', 'Solid', 1.65, 906.4, 142, 692.68, 1180, 7.14, '#7D80B0'],
  [31, 'Ga', 'Gallium', 'காலியம்', false, 69.723, 13, 4, 'p', 'post-transition', 'Solid', 1.81, 578.8, 136, 302.91, 2477, 5.91, '#C28F8F'],
  [32, 'Ge', 'Germanium', 'ஜெர்மானியம்', false, 72.630, 14, 4, 'p', 'metalloid', 'Solid', 2.01, 762.0, 125, 1211.40, 3106, 5.323, '#668F8F'],
  [33, 'As', 'Arsenic', 'ஆர்சனிக்', true, 74.922, 15, 4, 'p', 'metalloid', 'Solid', 2.18, 947.0, 114, 1090, 887, 5.727, '#BD80E3'],
  [34, 'Se', 'Selenium', 'செலினியம்', false, 78.971, 16, 4, 'p', 'reactive-nonmetal', 'Solid', 2.55, 941.0, 103, 494, 958, 4.81, '#FFA100'],
  [35, 'Br', 'Bromine', 'புரோமின்', true, 79.904, 17, 4, 'p', 'reactive-nonmetal', 'Liquid', 2.96, 1139.9, 94, 265.8, 332.0, 3.1028, '#A62929'],
  [36, 'Kr', 'Krypton', 'கிரிப்டான்', false, 83.798, 18, 4, 'p', 'noble-gas', 'Gas', 3.00, 1350.8, 88, 115.79, 119.93, 0.003749, '#5CB8D1'],
  [37, 'Rb', 'Rubidium', 'ருபிடியம்', false, 85.468, 1, 5, 's', 'alkali-metal', 'Solid', 0.82, 403.0, 265, 312.46, 961, 1.532, '#702EB0'],
  [38, 'Sr', 'Strontium', 'ஸ்ட்ரான்சியம்', false, 87.62, 2, 5, 's', 'alkaline-earth', 'Solid', 0.95, 549.5, 219, 1050, 1655, 2.64, '#00FF00'],
  [39, 'Y', 'Yttrium', 'இட்ரியம்', false, 88.906, 3, 5, 'd', 'transition-metal', 'Solid', 1.22, 600.0, 212, 1799, 3609, 4.472, '#94FFFF'],
  [40, 'Zr', 'Zirconium', 'சிர்கோனியம்', false, 91.224, 4, 5, 'd', 'transition-metal', 'Solid', 1.33, 640.1, 206, 2128, 4682, 6.52, '#94E0E0'],
  [41, 'Nb', 'Niobium', 'நியோபியம்', false, 92.906, 5, 5, 'd', 'transition-metal', 'Solid', 1.60, 652.1, 198, 2750, 5017, 8.57, '#73C2C9'],
  [42, 'Mo', 'Molybdenum', 'மாலிப்டினம்', true, 95.95, 6, 5, 'd', 'transition-metal', 'Solid', 2.16, 684.3, 190, 2896, 4912, 10.28, '#54B5B5'],
  [43, 'Tc', 'Technetium', 'டெக்னீசியம்', false, 98, 7, 5, 'd', 'transition-metal', 'Solid', 1.90, 702.0, 183, 2430, 4538, 11.0, '#3B9E9E'],
  [44, 'Ru', 'Ruthenium', 'ருத்தேனியம்', false, 101.07, 8, 5, 'd', 'transition-metal', 'Solid', 2.20, 710.2, 178, 2607, 4423, 12.45, '#248F8F'],
  [45, 'Rh', 'Rhodium', 'ரோடியம்', false, 102.91, 9, 5, 'd', 'transition-metal', 'Solid', 2.28, 719.7, 173, 2237, 3968, 12.41, '#0A7D8C'],
  [46, 'Pd', 'Palladium', 'பல்லேடியம்', true, 106.42, 10, 5, 'd', 'transition-metal', 'Solid', 2.20, 804.4, 169, 1828.05, 3236, 12.023, '#006985'],
  [47, 'Ag', 'Silver', 'வெள்ளி', true, 107.87, 11, 5, 'd', 'transition-metal', 'Solid', 1.93, 731.0, 165, 1234.93, 2435, 10.49, '#C0C0C0'],
  [48, 'Cd', 'Cadmium', 'காட்மியம்', true, 112.41, 12, 5, 'd', 'transition-metal', 'Solid', 1.69, 867.8, 161, 594.22, 1040, 8.65, '#FFD98F'],
  [49, 'In', 'Indium', 'இண்டியம்', false, 114.82, 13, 5, 'p', 'post-transition', 'Solid', 1.78, 558.3, 156, 429.75, 2345, 7.31, '#A67573'],
  [50, 'Sn', 'Tin', 'வெள்ளீயம்', true, 118.71, 14, 5, 'p', 'post-transition', 'Solid', 1.96, 708.6, 145, 505.08, 2875, 7.265, '#668080'],
  [51, 'Sb', 'Antimony', 'ஆண்டிமனி', true, 121.76, 15, 5, 'p', 'metalloid', 'Solid', 2.05, 834.0, 133, 903.78, 1860, 6.697, '#9E63B5'],
  [52, 'Te', 'Tellurium', 'டெல்லூரியம்', false, 127.60, 16, 5, 'p', 'metalloid', 'Solid', 2.10, 869.3, 123, 722.66, 1261, 6.24, '#D47A00'],
  [53, 'I', 'Iodine', 'அயோடின்', true, 126.90, 17, 5, 'p', 'reactive-nonmetal', 'Solid', 2.66, 1008.4, 115, 386.85, 457.4, 4.933, '#940094'],
  [54, 'Xe', 'Xenon', 'செனான்', true, 131.29, 18, 5, 'p', 'noble-gas', 'Gas', 2.60, 1170.4, 108, 161.4, 165.03, 0.005894, '#429EB0'],
  [55, 'Cs', 'Cesium', 'சீசியம்', true, 132.91, 1, 6, 's', 'alkali-metal', 'Solid', 0.79, 375.7, 298, 301.59, 944, 1.93, '#57178F'],
  [56, 'Ba', 'Barium', 'பேரியம்', true, 137.33, 2, 6, 's', 'alkaline-earth', 'Solid', 0.89, 502.9, 253, 1000, 2170, 3.51, '#00C900'],
  [57, 'La', 'Lanthanum', 'லாந்தனம்', true, 138.91, 3, 6, 'f', 'lanthanide', 'Solid', 1.10, 538.1, 195, 1193, 3737, 6.162, '#70D4FF'],
  [58, 'Ce', 'Cerium', 'சீரியம்', true, 140.12, 3, 6, 'f', 'lanthanide', 'Solid', 1.12, 534.4, 185, 1068, 3716, 6.770, '#FFFFC7'],
  [59, 'Pr', 'Praseodymium', 'பிரசியோடைமியம்', false, 140.91, 3, 6, 'f', 'lanthanide', 'Solid', 1.13, 527.0, 247, 1208, 3793, 6.77, '#D9FFC7'],
  [60, 'Nd', 'Neodymium', 'நியோடைமியம்', false, 144.24, 3, 6, 'f', 'lanthanide', 'Solid', 1.14, 533.1, 206, 1297, 3347, 7.01, '#C7FFC7'],
  [61, 'Pm', 'Promethium', 'புரோமித்தியம்', false, 145, 3, 6, 'f', 'lanthanide', 'Solid', 1.13, 540.0, 205, 1315, 3273, 7.26, '#A3FFC7'],
  [62, 'Sm', 'Samarium', 'சமாரியம்', false, 150.36, 3, 6, 'f', 'lanthanide', 'Solid', 1.17, 544.5, 238, 1345, 2067, 7.52, '#8FFFC7'],
  [63, 'Eu', 'Europium', 'யூரோப்பியம்', false, 151.96, 3, 6, 'f', 'lanthanide', 'Solid', 1.20, 547.1, 231, 1099, 1802, 5.244, '#61FFC7'],
  [64, 'Gd', 'Gadolinium', 'கடோலினியம்', false, 157.25, 3, 6, 'f', 'lanthanide', 'Solid', 1.20, 593.4, 233, 1585, 3546, 7.90, '#45FFC7'],
  [65, 'Tb', 'Terbium', 'டெர்பியம்', false, 158.93, 3, 6, 'f', 'lanthanide', 'Solid', 1.20, 565.8, 225, 1629, 3503, 8.23, '#30FFC7'],
  [66, 'Dy', 'Dysprosium', 'டிஸ்ப்ரோசியம்', false, 162.50, 3, 6, 'f', 'lanthanide', 'Solid', 1.22, 573.0, 228, 1680, 2840, 8.540, '#1FFFC7'],
  [67, 'Ho', 'Holmium', 'ஹோல்மியம்', false, 164.93, 3, 6, 'f', 'lanthanide', 'Solid', 1.23, 581.0, 226, 1734, 2993, 8.79, '#00FF9C'],
  [68, 'Er', 'Erbium', 'எர்பியம்', false, 167.26, 3, 6, 'f', 'lanthanide', 'Solid', 1.24, 589.3, 226, 1802, 3141, 9.066, '#00E675'],
  [69, 'Tm', 'Thulium', 'தூலியம்', false, 168.93, 3, 6, 'f', 'lanthanide', 'Solid', 1.25, 596.7, 222, 1818, 2223, 9.32, '#00D452'],
  [70, 'Yb', 'Ytterbium', 'இட்டர்பியம்', false, 173.05, 3, 6, 'f', 'lanthanide', 'Solid', 1.10, 603.4, 222, 1097, 1469, 6.90, '#00BF38'],
  [71, 'Lu', 'Lutetium', 'லுட்டீசியம்', false, 174.97, 3, 6, 'd', 'lanthanide', 'Solid', 1.27, 523.5, 217, 1925, 3675, 9.841, '#00AB24'],
  [72, 'Hf', 'Hafnium', 'ஹாஃப்னியம்', false, 178.49, 4, 6, 'd', 'transition-metal', 'Solid', 1.30, 658.5, 208, 2506, 4876, 13.31, '#4DC2FF'],
  [73, 'Ta', 'Tantalum', 'டாண்டலம்', false, 180.95, 5, 6, 'd', 'transition-metal', 'Solid', 1.50, 761.0, 200, 3290, 5731, 16.69, '#4DA6FF'],
  [74, 'W', 'Tungsten', 'டங்ஸ்டன்', true, 183.84, 6, 6, 'd', 'transition-metal', 'Solid', 2.36, 770.0, 193, 3695, 5828, 19.25, '#2194D6'],
  [75, 'Re', 'Rhenium', 'ரீனியம்', false, 186.21, 7, 6, 'd', 'transition-metal', 'Solid', 1.90, 760.0, 188, 3459, 5869, 21.02, '#267DAB'],
  [76, 'Os', 'Osmium', 'ஆஸ்மியம்', false, 190.23, 8, 6, 'd', 'transition-metal', 'Solid', 2.20, 840.0, 185, 3306, 5285, 22.59, '#266696'],
  [77, 'Ir', 'Iridium', 'இரிடியம்', false, 192.22, 9, 6, 'd', 'transition-metal', 'Solid', 2.20, 880.0, 180, 2719, 4701, 22.56, '#175487'],
  [78, 'Pt', 'Platinum', 'பிளாட்டினம்', true, 195.08, 10, 6, 'd', 'transition-metal', 'Solid', 2.28, 870.0, 177, 2041.4, 4098, 21.45, '#D0D0E0'],
  [79, 'Au', 'Gold', 'தங்கம்', true, 196.97, 11, 6, 'd', 'transition-metal', 'Solid', 2.54, 890.1, 174, 1337.33, 3129, 19.30, '#FFD123'],
  [80, 'Hg', 'Mercury', 'பாதரசம்', true, 200.59, 12, 6, 'd', 'transition-metal', 'Liquid', 2.00, 1007.1, 171, 234.32, 629.88, 13.534, '#B8B8D0'],
  [81, 'Tl', 'Thallium', 'தாலியம்', false, 204.38, 13, 6, 'p', 'post-transition', 'Solid', 1.62, 589.4, 156, 577, 1746, 11.85, '#A6544D'],
  [82, 'Pb', 'Lead', 'ஈயம்', true, 207.2, 14, 6, 'p', 'post-transition', 'Solid', 1.87, 715.6, 154, 600.61, 2022, 11.34, '#575961'],
  [83, 'Bi', 'Bismuth', 'பிஸ்மத்', true, 208.98, 15, 6, 'p', 'post-transition', 'Solid', 2.02, 703.0, 143, 544.7, 1837, 9.78, '#9E4FB5'],
  [84, 'Po', 'Polonium', 'பொலோனியம்', false, 209, 16, 6, 'p', 'post-transition', 'Solid', 2.00, 812.1, 135, 527, 1235, 9.196, '#AB5C00'],
  [85, 'At', 'Astatine', 'அஸ்டாடைன்', false, 210, 17, 6, 'p', 'metalloid', 'Solid', 2.20, 899.0, 127, 575, 610, 7.0, '#754F45'],
  [86, 'Rn', 'Radon', 'ரேடான்', true, 222, 18, 6, 'p', 'noble-gas', 'Gas', 2.20, 1037.0, 120, 202, 211.3, 0.00973, '#428296'],
  [87, 'Fr', 'Francium', 'பிரான்சியம்', false, 223, 1, 7, 's', 'alkali-metal', 'Solid', 0.70, 380.0, null, 300, 950, 1.87, '#420066'],
  [88, 'Ra', 'Radium', 'ரேடியம்', true, 226, 2, 7, 's', 'alkaline-earth', 'Solid', 0.90, 509.3, null, 973, 2010, 5.5, '#007D00'],
  [89, 'Ac', 'Actinium', 'ஆக்டினியம்', true, 227, 3, 7, 'f', 'actinide', 'Solid', 1.10, 499.0, null, 1323, 3471, 10.0, '#70ABFA'],
  [90, 'Th', 'Thorium', 'தோரியம்', true, 232.04, 3, 7, 'f', 'actinide', 'Solid', 1.30, 587.0, null, 2115, 5061, 11.72, '#00BAFF'],
  [91, 'Pa', 'Protactinium', 'புரோட்டாக்டினியம்', false, 231.04, 3, 7, 'f', 'actinide', 'Solid', 1.50, 568.0, null, 1841, 4300, 15.37, '#00A1FF'],
  [92, 'U', 'Uranium', 'யுரேனியம்', true, 238.03, 3, 7, 'f', 'actinide', 'Solid', 1.38, 597.6, null, 1405.3, 4404, 19.1, '#008FFF'],
  [93, 'Np', 'Neptunium', 'நெப்டியூனியம்', false, 237, 3, 7, 'f', 'actinide', 'Solid', 1.36, 604.5, null, 917, 4273, 20.45, '#0080FF'],
  [94, 'Pu', 'Plutonium', 'புளூட்டோனியம்', true, 244, 3, 7, 'f', 'actinide', 'Solid', 1.28, 584.7, null, 912.5, 3501, 19.816, '#006BFF'],
  [95, 'Am', 'Americium', 'அமெரிசியம்', false, 243, 3, 7, 'f', 'actinide', 'Solid', 1.13, 578.0, null, 1449, 2880, 12.0, '#545CF2'],
  [96, 'Cm', 'Curium', 'கியூரியம்', false, 247, 3, 7, 'f', 'actinide', 'Solid', 1.28, 581.0, null, 1613, 3383, 13.51, '#785CE3'],
  [97, 'Bk', 'Berkelium', 'பெர்க்கிலியம்', false, 247, 3, 7, 'f', 'actinide', 'Solid', 1.30, 601.0, null, 1259, 2900, 14.78, '#8A4FE3'],
  [98, 'Cf', 'Californium', 'கலிபோர்னியம்', false, 251, 3, 7, 'f', 'actinide', 'Solid', 1.30, 608.0, null, 1173, 1743, 15.1, '#A136D4'],
  [99, 'Es', 'Einsteinium', 'ஐன்ஸ்டீனியம்', false, 252, 3, 7, 'f', 'actinide', 'Solid', 1.30, 619.0, null, 1133, 1269, 8.84, '#B31FD4'],
  [100, 'Fm', 'Fermium', 'ஃபெர்மியம்', false, 257, 3, 7, 'f', 'actinide', 'Solid', 1.30, 627.0, null, 1800, null, null, '#B31FBA'],
  [101, 'Md', 'Mendelevium', 'மெண்டலீவியம்', false, 258, 3, 7, 'f', 'actinide', 'Solid', 1.30, 635.0, null, 1100, null, null, '#B30DA6'],
  [102, 'No', 'Nobelium', 'நோபிலியம்', false, 259, 3, 7, 'f', 'actinide', 'Solid', 1.30, 642.0, null, 1100, null, null, '#BD0D87'],
  [103, 'Lr', 'Lawrencium', 'லாரன்சியம்', false, 266, 3, 7, 'd', 'actinide', 'Solid', 1.30, 470.0, null, 1900, null, null, '#C70066'],
  [104, 'Rf', 'Rutherfordium', 'ரதர்ஃபோர்டியம்', false, 267, 4, 7, 'd', 'transition-metal', 'Solid', null, 580.0, null, null, null, null, '#CC0059'],
  [105, 'Db', 'Dubnium', 'டப்னியம்', false, 268, 5, 7, 'd', 'transition-metal', 'Solid', null, null, null, null, null, null, '#D1004F'],
  [106, 'Sg', 'Seaborgium', 'சீபோர்கியம்', false, 269, 6, 7, 'd', 'transition-metal', 'Solid', null, null, null, null, null, null, '#D90045'],
  [107, 'Bh', 'Bohrium', 'போரியம்', false, 270, 7, 7, 'd', 'transition-metal', 'Solid', null, null, null, null, null, null, '#E00038'],
  [108, 'Hs', 'Hassium', 'ஹாசியம்', false, 277, 8, 7, 'd', 'transition-metal', 'Solid', null, null, null, null, null, null, '#E6002E'],
  [109, 'Mt', 'Meitnerium', 'மெய்ட்னீரியம்', false, 278, 9, 7, 'd', 'transition-metal', 'Solid', null, null, null, null, null, null, '#EB0026'],
  [110, 'Ds', 'Darmstadtium', 'டார்ம்ஸ்டாடியம்', false, 281, 10, 7, 'd', 'transition-metal', 'Solid', null, null, null, null, null, null, '#EB0026'],
  [111, 'Rg', 'Roentgenium', 'ரோண்ட்ஜெனியம்', false, 282, 11, 7, 'd', 'transition-metal', 'Solid', null, null, null, null, null, null, '#EB0026'],
  [112, 'Cn', 'Copernicium', 'கோப்பர்நீசியம்', false, 285, 12, 7, 'd', 'transition-metal', 'Liquid', null, null, null, null, null, null, '#EB0026'],
  [113, 'Nh', 'Nihonium', 'நிகோனியம்', false, 286, 13, 7, 'p', 'post-transition', 'Solid', null, null, null, null, null, null, '#EB0026'],
  [114, 'Fl', 'Flerovium', 'ஃபிளெரோவியம்', false, 289, 14, 7, 'p', 'post-transition', 'Solid', null, null, null, null, null, null, '#EB0026'],
  [115, 'Mc', 'Moscovium', 'மாஸ்கோவியம்', false, 290, 15, 7, 'p', 'post-transition', 'Solid', null, null, null, null, null, null, '#EB0026'],
  [116, 'Lv', 'Livermorium', 'லிவர்மோரியம்', false, 293, 16, 7, 'p', 'post-transition', 'Solid', null, null, null, null, null, null, '#EB0026'],
  [117, 'Ts', 'Tennessine', 'டென்னசின்', false, 294, 17, 7, 'p', 'reactive-nonmetal', 'Solid', null, null, null, null, null, null, '#EB0026'],
  [118, 'Og', 'Oganesson', 'ஒகனெசான்', false, 294, 18, 7, 'p', 'noble-gas', 'Solid', null, null, null, null, null, null, '#EB0026'],
];

import { getElectronConfiguration } from './electronConfig';

export const ELEMENTS: ChemicalElement[] = RAW_ELEMENTS.map((raw) => {
  const [
    atomicNumber,
    symbol,
    name,
    tamilName,
    tamilVerified,
    atomicMass,
    group,
    period,
    block,
    category,
    stateAtSTP,
    electronegativity,
    ionizationEnergy,
    atomicRadius,
    meltingPointK,
    boilingPointK,
    density,
    cpkColor,
  ] = raw;

  const cfg = getElectronConfiguration(atomicNumber);

  return {
    atomicNumber,
    symbol,
    name,
    tamilName,
    tamilVerified,
    atomicMass,
    group,
    period,
    block,
    category,
    stateAtSTP,
    electronegativity,
    ionizationEnergy,
    atomicRadius,
    meltingPointK,
    boilingPointK,
    density,
    cpkColor,
    shells: cfg.shells,
    source: 'IUPAC 2021 Atomic Weights & NIST Atomic Spectra Database',
  };
});

export const ELEMENT_BY_SYMBOL: Record<string, ChemicalElement> = Object.fromEntries(
  ELEMENTS.map((el) => [el.symbol, el])
);

export const ELEMENT_BY_NUMBER: Record<number, ChemicalElement> = Object.fromEntries(
  ELEMENTS.map((el) => [el.atomicNumber, el])
);
