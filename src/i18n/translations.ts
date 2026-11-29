export type Locale = 'en' | 'ta';

export interface BilingualEntry {
  en: string;
  ta: string;
  verified: boolean; // True when verified against Tamil Nadu SCERT glossary / teacher review
}

export const UI_STRINGS: Record<string, BilingualEntry> = {
  brand: { en: 'ChemVerse', ta: 'ChemVerse', verified: true },
  navHome: { en: 'Overview', ta: 'முகப்பு', verified: true },
  navCurriculum: { en: 'Curriculum', ta: 'பாடத்திட்டம்', verified: true },
  navLabs: { en: 'Labs & Tools', ta: 'ஆய்வகங்கள்', verified: true },
  navQuizzes: { en: 'ChemQuest', ta: 'வினாத்தாள்', verified: true },
  navWorkspace: { en: 'Workspace', ta: 'பணியிடம்', verified: true },
  signIn: { en: 'Sign In', ta: 'உள்நுழை', verified: true },
  signOut: { en: 'Sign Out', ta: 'வெளியேறு', verified: true },
  class11: { en: 'Class 11', ta: 'வகுப்பு 11', verified: true },
  class12: { en: 'Class 12', ta: 'வகுப்பு 12', verified: true },
  heroTitle: {
    en: 'Precision Chemistry for Tamil Nadu Higher Secondary',
    ta: 'தமிழ்நாடு மேல்நிலைப் பள்ளிகளுக்கான துல்லிய வேதியியல் தளம்',
    verified: true,
  },
  heroSubtitle: {
    en: 'Bilingual Samacheer Kalvi Class 11 & 12 platform uniting interactive 3D structures, virtual titrations, exact stoichiometry, and teacher-ready assessments.',
    ta: 'சமச்சீர் கல்வி வகுப்பு 11 & 12 வேதியியலுக்கான முப்பரிமாண மூலக்கூறுகள், மெய்நிகர் ஆய்வகம், சமன்பாடு சமன்செய்தல் மற்றும் ஆசிரியர் மதிப்பீட்டு தளம்.',
    verified: false,
  },
  exploreClass11: { en: 'Explore Class 11', ta: 'வகுப்பு 11 பாடங்கள்', verified: true },
  exploreClass12: { en: 'Explore Class 12', ta: 'வகுப்பு 12 பாடங்கள்', verified: true },
  pendingVerification: {
    en: 'Pending Teacher Verification',
    ta: 'ஆசிரியர் சரிபார்ப்பு நிலுவையில்',
    verified: true,
  },
  verifiedTerm: {
    en: 'SCERT Verified',
    ta: 'சரிபார்க்கப்பட்ட சொல்',
    verified: true,
  },
  modAtomLab: { en: 'AtomLab', ta: 'AtomLab · அணு ஆய்வகம்', verified: true },
  modMoleculeX: { en: 'MoleculeX 3D', ta: 'MoleculeX · மூலக்கூறு காட்சி', verified: true },
  modReactionVerse: { en: 'ReactionVerse', ta: 'ReactionVerse · வினை சமன்படுத்தி', verified: true },
  modChemLab360: { en: 'ChemLab 360', ta: 'ChemLab 360 · மெய்நிகர் ஆய்வகம்', verified: true },
  modChemGraph: { en: 'ChemGraph', ta: 'ChemGraph · வேதியியல் வரைபடம்', verified: true },
  modChemQuest: { en: 'ChemQuest', ta: 'ChemQuest · வினா வங்கி', verified: true },
  modTeacherStudio: { en: 'Teacher Studio', ta: 'ஆசிரியர் பணிமனை', verified: true },
  modChemMentor: { en: 'ChemMentor AI', ta: 'ChemMentor AI · வழிகாட்டி', verified: true },
  save: { en: 'Save', ta: 'சேமி', verified: true },
  reset: { en: 'Reset', ta: 'மீட்டமை', verified: true },
  submit: { en: 'Submit', ta: 'சமர்ப்பி', verified: true },
  cancel: { en: 'Cancel', ta: 'ரத்து செய்', verified: true },
  printWorksheet: { en: 'Print Worksheet', ta: 'பயிற்சித்தாள் அச்சிடு', verified: true },
  assumptionsTitle: {
    en: 'Model Assumptions & Limitations',
    ta: 'மாதிரி அனுமானங்கள் மற்றும் வரம்புகள்',
    verified: false,
  },
};

export function t(key: keyof typeof UI_STRINGS, locale: Locale): string {
  const entry = UI_STRINGS[key];
  if (!entry) return String(key);
  return locale === 'ta' ? entry.ta : entry.en;
}

export function isTermVerified(key: keyof typeof UI_STRINGS): boolean {
  return UI_STRINGS[key]?.verified ?? true;
}
