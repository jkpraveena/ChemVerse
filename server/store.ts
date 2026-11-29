import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { INITIAL_CURRICULUM, CURRICULUM_METADATA, type CurriculumUnit } from '../src/data/curriculum';
import { INITIAL_QUESTIONS, type QuestionRecord } from '../src/data/questions';
import type { UserRole } from './auth';
import { getSupabaseServerClient, isSupabaseConfigured } from '../src/lib/supabase';

export interface UserAccount {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  classLevel?: 11 | 12;
  schoolName?: string;
  passwordHash?: string; // Present for password-registered users
  isDemo: boolean;
  createdAt: string;
}

export interface ClassRoom {
  id: string;
  name: string;
  classLevel: 11 | 12;
  academicYear: string;
  joinCode: string;
  teacherId: string;
  teacherName: string;
  studentIds: string[];
  createdAt: string;
}

export interface AssignmentRecord {
  id: string;
  classId: string;
  teacherId: string;
  title: string;
  dueDate: string;
  questionIds: string[];
  createdAt: string;
}

export interface SubmissionAnswerDetail {
  questionId: string;
  studentAnswer: string;
  isCorrect: boolean | null; // null for subjective short/long answers awaiting teacher review
  earnedMarks: number;
  maxMarks: number;
}

export interface SubmissionRecord {
  id: string;
  assignmentId: string;
  studentId: string;
  studentName: string;
  answers: SubmissionAnswerDetail[];
  totalScore: number;
  maxScore: number;
  teacherFeedback: string;
  graded: boolean;
  submittedAt: string;
}

export interface QuizAttemptRecord {
  id: string;
  userId: string;
  unitId: string;
  classLevel: 11 | 12;
  score: number;
  maxScore: number;
  percentage: number;
  completedAt: string;
}

export interface LabNoteRecord {
  id: string;
  userId: string;
  experimentType: string;
  title: string;
  parameters: Record<string, unknown>;
  observations: string;
  results: Record<string, unknown>;
  createdAt: string;
}

export interface ManagedQuestion extends QuestionRecord {
  aiGenerated?: boolean;
  teacherReviewed: boolean;
  createdBy?: string;
}

export interface TranslationReviewItem {
  key: string;
  en: string;
  ta: string;
  verified: boolean;
  verifiedBy?: string;
}

export interface ChemVerseDatabase {
  curriculumMetadata: typeof CURRICULUM_METADATA;
  curriculum: CurriculumUnit[];
  users: UserAccount[];
  classes: ClassRoom[];
  questions: ManagedQuestion[];
  assignments: AssignmentRecord[];
  submissions: SubmissionRecord[];
  quizAttempts: QuizAttemptRecord[];
  labNotes: LabNoteRecord[];
  translationReviews: TranslationReviewItem[];
}

const IS_SERVERLESS = Boolean(
  process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.NETLIFY
);
const DATA_DIR = IS_SERVERLESS ? '/tmp/chemverse-data' : path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'chemverse-db.json');

function createInitialDb(): ChemVerseDatabase {
  const teacherId = 'demo-teacher-1';
  const student12Id = 'demo-student-12';
  const student11Id = 'demo-student-11';
  const adminId = 'demo-admin-1';
  const class12Id = 'class-12a';
  const class11Id = 'class-11b';
  const assign1Id = 'assign-c12-electro-1';

  return {
    curriculumMetadata: CURRICULUM_METADATA,
    curriculum: INITIAL_CURRICULUM,
    users: [
      {
        id: teacherId,
        email: 'kavitha.chemistry@school.edu.in',
        fullName: 'Mrs. Kavitha R. (PGT Chemistry)',
        role: 'teacher',
        schoolName: 'Government Higher Secondary School, Chennai',
        isDemo: true,
        createdAt: '2026-06-01T08:00:00.000Z',
      },
      {
        id: student12Id,
        email: 'ananya.12a@student.edu.in',
        fullName: 'Ananya S. (Class 12-A)',
        role: 'student',
        classLevel: 12,
        schoolName: 'Government Higher Secondary School, Chennai',
        isDemo: true,
        createdAt: '2026-06-02T08:00:00.000Z',
      },
      {
        id: student11Id,
        email: 'arjun.11b@student.edu.in',
        fullName: 'Arjun K. (Class 11-B)',
        role: 'student',
        classLevel: 11,
        schoolName: 'Government Higher Secondary School, Chennai',
        isDemo: true,
        createdAt: '2026-06-02T08:15:00.000Z',
      },
      {
        id: adminId,
        email: 'curriculum.admin@chemverse.edu.in',
        fullName: 'SCERT Curriculum Reviewer',
        role: 'admin',
        schoolName: 'ChemVerse Academic Board',
        isDemo: true,
        createdAt: '2026-06-01T07:30:00.000Z',
      },
    ],
    classes: [
      {
        id: class12Id,
        name: 'XII-A Bio-Maths Chemistry',
        classLevel: 12,
        academicYear: '2025–2026',
        joinCode: 'CHEM12A',
        teacherId,
        teacherName: 'Mrs. Kavitha R. (PGT Chemistry)',
        studentIds: [student12Id],
        createdAt: '2026-06-05T09:00:00.000Z',
      },
      {
        id: class11Id,
        name: 'XI-B Pure Science Chemistry',
        classLevel: 11,
        academicYear: '2025–2026',
        joinCode: 'CHEM11B',
        teacherId,
        teacherName: 'Mrs. Kavitha R. (PGT Chemistry)',
        studentIds: [student11Id],
        createdAt: '2026-06-05T09:10:00.000Z',
      },
    ],
    questions: INITIAL_QUESTIONS.map((q) => ({ ...q, teacherReviewed: true, aiGenerated: false })),
    assignments: [
      {
        id: assign1Id,
        classId: class12Id,
        teacherId,
        title: 'Unit 7–9 Practice: Kinetics, Ionic Equilibrium & Daniell Cell',
        dueDate: '2026-12-10',
        questionIds: ['q-c12-u7-1', 'q-c12-u8-1', 'q-c12-u9-1'],
        createdAt: '2026-11-20T10:00:00.000Z',
      },
    ],
    submissions: [
      {
        id: 'sub-demo-1',
        assignmentId: assign1Id,
        studentId: student12Id,
        studentName: 'Ananya S. (Class 12-A)',
        answers: [
          { questionId: 'q-c12-u7-1', studentAnswer: '600', isCorrect: true, earnedMarks: 2, maxMarks: 2 },
          { questionId: 'q-c12-u8-1', studentAnswer: '2', isCorrect: true, earnedMarks: 1, maxMarks: 1 },
          { questionId: 'q-c12-u9-1', studentAnswer: '1.10', isCorrect: true, earnedMarks: 3, maxMarks: 3 },
        ],
        totalScore: 6,
        maxScore: 6,
        teacherFeedback: 'Excellent numerical precision and correct indicator selection.',
        graded: true,
        submittedAt: '2026-11-22T14:30:00.000Z',
      },
    ],
    quizAttempts: [
      {
        id: 'qa-demo-1',
        userId: student12Id,
        unitId: 'c12-u8',
        classLevel: 12,
        score: 3,
        maxScore: 3,
        percentage: 100,
        completedAt: '2026-11-21T11:00:00.000Z',
      },
      {
        id: 'qa-demo-2',
        userId: student11Id,
        unitId: 'c11-u2',
        classLevel: 11,
        score: 2,
        maxScore: 2,
        percentage: 100,
        completedAt: '2026-11-23T16:15:00.000Z',
      },
    ],
    labNotes: [
      {
        id: 'note-demo-1',
        userId: student12Id,
        experimentType: 'Acid-Base Titration',
        title: '0.1 M CH₃COOH vs 0.1 M NaOH (Phenolphthalein)',
        parameters: { analyte: 'ch3cooh', titrant: 'naoh', analyteConcM: 0.1, analyteVolMl: 25, titrantConcM: 0.1 },
        observations: 'Observed buffer region around 12.5 mL (pH 4.76). Sharp pale-pink endpoint at 25.0 mL (pH 8.72).',
        results: { equivalenceVolumeMl: 25.0, equivalencePH: 8.72 },
        createdAt: '2026-11-24T09:30:00.000Z',
      },
    ],
    translationReviews: [
      {
        key: 'hero_subtitle',
        en: 'Bilingual Samacheer Kalvi Class 11 & 12 platform uniting interactive 3D structures, virtual titrations, exact stoichiometry, and teacher-ready assessments.',
        ta: 'சமச்சீர் கல்வி வகுப்பு 11 & 12 வேதியியலுக்கான முப்பரிமாண மூலக்கூறுகள், மெய்நிகர் ஆய்வகம், சமன்பாடு சமன்செய்தல் மற்றும் ஆசிரியர் மதிப்பீட்டு தளம்.',
        verified: false,
      },
      {
        key: 'permanganate_titration_title',
        en: 'Permanganate–Ferrous Redox Titration',
        ta: 'பெர்மாங்கனேட்–ஃபெர்ரஸ் ஆக்ஸிஜனேற்ற ஒடுக்க தரம் பார்த்தல்',
        verified: false,
      },
      {
        key: 'nicn4_name',
        en: 'Tetracyanonickelate(II) Ion',
        ta: 'டெட்ராசயனோநிக்கலேட்(II) அயனி',
        verified: false,
      },
    ],
  };
}

let cachedDb: ChemVerseDatabase | null = null;
let supabasePersistenceActive = false;
let supabaseWarningLogged = false;

function writeLocalFile(): void {
  if (!cachedDb) return;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${DB_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(cachedDb, null, 2), 'utf8');
    fs.renameSync(tmpPath, DB_PATH);
  } catch (err) {
    if (!IS_SERVERLESS) {
      console.warn('Unable to write local ChemVerse DB file:', err);
    }
  }
}

function readLocalFileOrInit(): ChemVerseDatabase {
  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, 'utf8');
      cachedDb = JSON.parse(raw) as ChemVerseDatabase;
      return cachedDb;
    }
  } catch (err) {
    console.warn('Initializing fresh ChemVerse local DB store:', err);
  }
  cachedDb = createInitialDb();
  writeLocalFile();
  return cachedDb;
}

export async function refreshDb(): Promise<ChemVerseDatabase> {
  const supabase = getSupabaseServerClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('chemverse_app_state')
        .select('data')
        .eq('id', 'main')
        .maybeSingle();

      if (!error) {
        supabasePersistenceActive = true;
        if (data?.data) {
          cachedDb = data.data as ChemVerseDatabase;
          return cachedDb;
        }
        // First boot with empty table: seed initial state
        cachedDb = createInitialDb();
        await supabase.from('chemverse_app_state').upsert({
          id: 'main',
          data: cachedDb,
          updated_at: new Date().toISOString(),
        });
        return cachedDb;
      }

      if (!supabaseWarningLogged) {
        supabaseWarningLogged = true;
        console.warn(
          'Supabase configured but chemverse_app_state query failed (run supabase/migrations/002_vercel_app_persistence.sql):',
          error.message
        );
      }
      supabasePersistenceActive = false;
    } catch (err) {
      if (!supabaseWarningLogged) {
        supabaseWarningLogged = true;
        console.warn('Supabase refresh error, falling back to local store:', err);
      }
      supabasePersistenceActive = false;
    }
  } else {
    supabasePersistenceActive = false;
  }

  return cachedDb ?? readLocalFileOrInit();
}

export function getDb(): ChemVerseDatabase {
  if (cachedDb) return cachedDb;
  return readLocalFileOrInit();
}

export async function saveDb(): Promise<void> {
  if (!cachedDb) return;
  writeLocalFile();

  const supabase = getSupabaseServerClient();
  if (supabase && (supabasePersistenceActive || isSupabaseConfigured())) {
    try {
      const { error } = await supabase.from('chemverse_app_state').upsert({
        id: 'main',
        data: cachedDb,
        updated_at: new Date().toISOString(),
      });
      if (!error) {
        supabasePersistenceActive = true;
      } else if (!supabaseWarningLogged) {
        supabaseWarningLogged = true;
        console.warn('Supabase saveDb skipped (run 002_vercel_app_persistence.sql):', error.message);
      }
    } catch (err) {
      if (!supabaseWarningLogged) {
        supabaseWarningLogged = true;
        console.warn('Supabase saveDb error:', err);
      }
    }
  }
}

export function getStorageMode(): string {
  if (supabasePersistenceActive) return 'supabase-postgres';
  if (IS_SERVERLESS) return 'ephemeral-tmp';
  return 'local-persistent';
}

export function generateId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(5).toString('hex')}`;
}

export function generateJoinCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'CV-';
  for (let i = 0; i < 5; i++) {
    code += chars[crypto.randomInt(0, chars.length)];
  }
  return code;
}
