import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';
import {
  extractAuthOptional,
  hashPassword,
  requireAuth,
  requireRole,
  signSessionToken,
  verifyPassword,
  type AuthenticatedRequest,
  type UserRole,
} from './server/auth';
import {
  generateId,
  generateJoinCode,
  getDb,
  saveDb,
  type ManagedQuestion,
  type SubmissionAnswerDetail,
} from './server/store';
import { isSupabaseConfigured } from './src/lib/supabase';

const PORT = 3000;

function sanitizeUser(u: {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  classLevel?: 11 | 12;
  schoolName?: string;
  isDemo: boolean;
}) {
  return {
    id: u.id,
    email: u.email,
    fullName: u.fullName,
    role: u.role,
    classLevel: u.classLevel,
    schoolName: u.schoolName,
    isDemo: u.isDemo,
  };
}

function stripQuestionForStudent(q: ManagedQuestion) {
  return {
    id: q.id,
    classLevel: q.classLevel,
    unitId: q.unitId,
    type: q.type,
    difficulty: q.difficulty,
    marks: q.marks,
    promptEn: q.promptEn,
    promptTa: q.promptTa,
    tamilVerified: q.tamilVerified,
    optionsEn: q.optionsEn,
    optionsTa: q.optionsTa,
    boardExamPattern: q.boardExamPattern,
    aiGenerated: q.aiGenerated,
    teacherReviewed: q.teacherReviewed,
  };
}

function gradeAnswer(q: ManagedQuestion, studentAnswer: string): { isCorrect: boolean | null; earnedMarks: number } {
  const trimmed = studentAnswer.trim();
  if (q.type === 'mcq' || q.type === 'assertion-reason') {
    const ok = trimmed === q.correctAnswer;
    return { isCorrect: ok, earnedMarks: ok ? q.marks : 0 };
  }
  if (q.type === 'numerical') {
    const num = Number.parseFloat(trimmed);
    const target = Number.parseFloat(q.correctAnswer);
    const tol = q.numericTolerance ?? Math.max(0.02, Math.abs(target) * 0.03);
    const ok = Number.isFinite(num) && Number.isFinite(target) && Math.abs(num - target) <= tol;
    return { isCorrect: ok, earnedMarks: ok ? q.marks : 0 };
  }
  // Subjective short/long answers require teacher review or self-evaluation rubric
  return { isCorrect: null, earnedMarks: 0 };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health & Environment status (never leaks secret values)
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      storageMode: isSupabaseConfigured() ? 'supabase+local' : 'local-persistent',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0),
      supabaseConfigured: isSupabaseConfigured(),
    });
  });

  // ================= AUTHENTICATION =================
  app.get('/api/auth/demo-accounts', (_req: Request, res: Response) => {
    const db = getDb();
    res.json({
      accounts: db.users.filter((u) => u.isDemo).map(sanitizeUser),
    });
  });

  app.post('/api/auth/demo-login', (req: Request, res: Response) => {
    const schema = z.object({ userId: z.string().min(1) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid demo userId is required.' });
      return;
    }
    const db = getDb();
    const user = db.users.find((u) => u.id === parsed.data.userId && u.isDemo);
    if (!user) {
      res.status(404).json({ error: 'Demo account not found.' });
      return;
    }
    const token = signSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    });
    res.json({ token, user: sanitizeUser(user) });
  });

  app.post('/api/auth/register', (req: Request, res: Response) => {
    const schema = z.object({
      email: z.string().email(),
      fullName: z.string().min(2).max(100),
      password: z.string().min(6).max(128),
      role: z.enum(['student', 'teacher']),
      classLevel: z.union([z.literal(11), z.literal(12)]).optional(),
      schoolName: z.string().max(140).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid registration details.', details: parsed.error.flatten() });
      return;
    }
    const db = getDb();
    const normalizedEmail = parsed.data.email.toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const newUser = {
      id: generateId('usr'),
      email: normalizedEmail,
      fullName: parsed.data.fullName.trim(),
      role: parsed.data.role,
      classLevel: parsed.data.classLevel,
      schoolName: parsed.data.schoolName?.trim(),
      passwordHash: hashPassword(parsed.data.password),
      isDemo: false,
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    saveDb();

    const token = signSessionToken({
      userId: newUser.id,
      email: newUser.email,
      role: newUser.role,
      fullName: newUser.fullName,
    });
    res.status(201).json({ token, user: sanitizeUser(newUser) });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const schema = z.object({
      email: z.string().email(),
      password: z.string().min(1),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const db = getDb();
    const user = db.users.find((u) => u.email.toLowerCase() === parsed.data.email.toLowerCase());
    if (!user || !user.passwordHash || !verifyPassword(parsed.data.password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const token = signSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    });
    res.json({ token, user: sanitizeUser(user) });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.user!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: sanitizeUser(user) });
  });

  // ================= CURRICULUM =================
  app.get('/api/curriculum', extractAuthOptional, (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const canSeeUnpublished = req.user?.role === 'admin' || req.user?.role === 'teacher';
    const units = canSeeUnpublished ? db.curriculum : db.curriculum.filter((u) => u.published);
    res.json({
      metadata: db.curriculumMetadata,
      units,
    });
  });

  // ================= CLASSES & ROSTER =================
  app.get('/api/classes', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const user = req.user!;
    let visibleClasses = db.classes;
    if (user.role === 'teacher') {
      visibleClasses = db.classes.filter((c) => c.teacherId === user.userId);
    } else if (user.role === 'student') {
      visibleClasses = db.classes.filter((c) => c.studentIds.includes(user.userId));
    }

    const enriched = visibleClasses.map((c) => ({
      id: c.id,
      name: c.name,
      classLevel: c.classLevel,
      academicYear: c.academicYear,
      joinCode: c.joinCode,
      teacherId: c.teacherId,
      teacherName: c.teacherName,
      studentCount: c.studentIds.length,
      // Only expose student roster to teacher owning the class or admin
      students:
        user.role === 'teacher' || user.role === 'admin'
          ? c.studentIds
              .map((sid) => db.users.find((u) => u.id === sid))
              .filter(Boolean)
              .map((u) => sanitizeUser(u!))
          : undefined,
    }));
    res.json({ classes: enriched });
  });

  app.post('/api/classes', requireAuth, requireRole('teacher', 'admin'), (req: AuthenticatedRequest, res: Response) => {
    const schema = z.object({
      name: z.string().min(2).max(100),
      classLevel: z.union([z.literal(11), z.literal(12)]),
      academicYear: z.string().min(4).max(20).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid class details.' });
      return;
    }
    const db = getDb();
    let joinCode = generateJoinCode();
    while (db.classes.some((c) => c.joinCode === joinCode)) {
      joinCode = generateJoinCode();
    }
    const newClass = {
      id: generateId('cls'),
      name: parsed.data.name.trim(),
      classLevel: parsed.data.classLevel,
      academicYear: parsed.data.academicYear ?? db.curriculumMetadata.academicYear,
      joinCode,
      teacherId: req.user!.userId,
      teacherName: req.user!.fullName,
      studentIds: [],
      createdAt: new Date().toISOString(),
    };
    db.classes.push(newClass);
    saveDb();
    res.status(201).json({ classRoom: { ...newClass, studentCount: 0, students: [] } });
  });

  app.post('/api/classes/join', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const schema = z.object({ joinCode: z.string().min(3).max(20) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Join code is required.' });
      return;
    }
    const db = getDb();
    const code = parsed.data.joinCode.trim().toUpperCase();
    const target = db.classes.find((c) => c.joinCode.toUpperCase() === code);
    if (!target) {
      res.status(404).json({ error: `No class found with code "${code}".` });
      return;
    }
    if (!target.studentIds.includes(req.user!.userId)) {
      target.studentIds.push(req.user!.userId);
      saveDb();
    }
    res.json({ joined: true, classRoom: { id: target.id, name: target.name, classLevel: target.classLevel } });
  });

  app.get('/api/classes/:id/analytics', requireAuth, requireRole('teacher', 'admin'), (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const cls = db.classes.find((c) => c.id === req.params.id);
    if (!cls) {
      res.status(404).json({ error: 'Class not found.' });
      return;
    }
    if (req.user!.role === 'teacher' && cls.teacherId !== req.user!.userId) {
      res.status(403).json({ error: 'Access denied to another teacher’s class.' });
      return;
    }

    const classAssignments = db.assignments.filter((a) => a.classId === cls.id);
    const assignIds = new Set(classAssignments.map((a) => a.id));
    const classSubmissions = db.submissions.filter((s) => assignIds.has(s.assignmentId));

    const studentPerformance = cls.studentIds.map((sid) => {
      const student = db.users.find((u) => u.id === sid);
      const subs = classSubmissions.filter((s) => s.studentId === sid);
      const attempts = db.quizAttempts.filter((qa) => qa.userId === sid);
      const avgSubPct =
        subs.length > 0
          ? subs.reduce((acc, s) => acc + (s.maxScore > 0 ? (s.totalScore / s.maxScore) * 100 : 0), 0) / subs.length
          : null;
      const avgQuizPct =
        attempts.length > 0 ? attempts.reduce((acc, a) => acc + a.percentage, 0) / attempts.length : null;
      return {
        studentId: sid,
        studentName: student?.fullName ?? 'Student',
        submissionsCount: subs.length,
        quizAttemptsCount: attempts.length,
        avgAssignmentPct: avgSubPct !== null ? Math.round(avgSubPct) : null,
        avgQuizPct: avgQuizPct !== null ? Math.round(avgQuizPct) : null,
      };
    });

    const chapterStatsMap = new Map<string, { attempts: number; totalPct: number }>();
    for (const qa of db.quizAttempts) {
      if (!cls.studentIds.includes(qa.userId)) continue;
      const cur = chapterStatsMap.get(qa.unitId) ?? { attempts: 0, totalPct: 0 };
      cur.attempts += 1;
      cur.totalPct += qa.percentage;
      chapterStatsMap.set(qa.unitId, cur);
    }

    const chapterAnalytics = [...chapterStatsMap.entries()].map(([unitId, stat]) => {
      const unit = db.curriculum.find((u) => u.id === unitId);
      return {
        unitId,
        unitLabel: unit ? `Unit ${unit.unitNumber}: ${unit.titleEn}` : unitId,
        attempts: stat.attempts,
        avgScorePct: Math.round(stat.totalPct / stat.attempts),
      };
    });

    res.json({
      classId: cls.id,
      className: cls.name,
      studentCount: cls.studentIds.length,
      assignmentsCount: classAssignments.length,
      submissionsCount: classSubmissions.length,
      studentPerformance,
      chapterAnalytics,
    });
  });

  // ================= QUESTIONS (Protected Answer Keys) =================
  app.get('/api/questions', extractAuthOptional, (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const isPrivileged = req.user?.role === 'teacher' || req.user?.role === 'admin';
    const classLevelFilter = req.query.classLevel ? Number(req.query.classLevel) : null;
    const unitIdFilter = typeof req.query.unitId === 'string' ? req.query.unitId : null;

    let list = db.questions.filter((q) => (isPrivileged ? true : q.teacherReviewed));
    if (classLevelFilter === 11 || classLevelFilter === 12) {
      list = list.filter((q) => q.classLevel === classLevelFilter);
    }
    if (unitIdFilter) {
      list = list.filter((q) => q.unitId === unitIdFilter);
    }

    res.json({
      questions: isPrivileged ? list : list.map(stripQuestionForStudent),
      answerKeysProtected: !isPrivileged,
    });
  });

  app.post('/api/questions', requireAuth, requireRole('teacher', 'admin'), (req: AuthenticatedRequest, res: Response) => {
    const schema = z.object({
      classLevel: z.union([z.literal(11), z.literal(12)]),
      unitId: z.string().min(1),
      type: z.enum(['mcq', 'numerical', 'assertion-reason', 'short-answer', 'long-answer']),
      difficulty: z.enum(['easy', 'medium', 'hard']),
      marks: z.number().int().min(1).max(10),
      promptEn: z.string().min(5),
      promptTa: z.string().min(1),
      tamilVerified: z.boolean().optional(),
      optionsEn: z.array(z.string()).optional(),
      optionsTa: z.array(z.string()).optional(),
      correctAnswer: z.string().min(1),
      numericTolerance: z.number().optional(),
      explanationEn: z.string().min(2),
      explanationTa: z.string().min(1),
      aiGenerated: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid question payload.', details: parsed.error.flatten() });
      return;
    }
    const db = getDb();
    const q: ManagedQuestion = {
      id: generateId('q'),
      ...parsed.data,
      tamilVerified: parsed.data.tamilVerified ?? false,
      aiGenerated: parsed.data.aiGenerated ?? false,
      teacherReviewed: !parsed.data.aiGenerated || req.user!.role === 'admin',
      createdBy: req.user!.userId,
    };
    db.questions.push(q);
    saveDb();
    res.status(201).json({ question: q });
  });

  // ================= QUIZZES (Server-Graded) =================
  app.post('/api/quizzes/attempt', extractAuthOptional, (req: AuthenticatedRequest, res: Response) => {
    const schema = z.object({
      unitId: z.string().optional(),
      classLevel: z.union([z.literal(11), z.literal(12)]),
      answers: z.array(z.object({ questionId: z.string(), answer: z.string() })).min(1),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid quiz submission.' });
      return;
    }
    const db = getDb();

    let totalEarned = 0;
    let totalMax = 0;
    const results = parsed.data.answers.map((item) => {
      const q = db.questions.find((qq) => qq.id === item.questionId);
      if (!q) {
        return {
          questionId: item.questionId,
          isCorrect: false,
          earnedMarks: 0,
          maxMarks: 0,
          correctAnswer: '',
          explanationEn: 'Question not found.',
          explanationTa: 'வினா கிடைக்கவில்லை.',
        };
      }
      totalMax += q.marks;
      const graded = gradeAnswer(q, item.answer);
      totalEarned += graded.earnedMarks;
      return {
        questionId: q.id,
        studentAnswer: item.answer,
        isCorrect: graded.isCorrect,
        earnedMarks: graded.earnedMarks,
        maxMarks: q.marks,
        correctAnswer: q.correctAnswer,
        explanationEn: q.explanationEn,
        explanationTa: q.explanationTa,
      };
    });

    const percentage = totalMax > 0 ? Math.round((totalEarned / totalMax) * 100) : 0;

    if (req.user) {
      db.quizAttempts.push({
        id: generateId('qa'),
        userId: req.user.userId,
        unitId: parsed.data.unitId ?? 'mixed',
        classLevel: parsed.data.classLevel,
        score: totalEarned,
        maxScore: totalMax,
        percentage,
        completedAt: new Date().toISOString(),
      });
      saveDb();
    }

    res.json({
      score: totalEarned,
      maxScore: totalMax,
      percentage,
      results,
    });
  });

  app.get('/api/quizzes/my-progress', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const attempts = db.quizAttempts.filter((qa) => qa.userId === req.user!.userId);
    res.json({ attempts });
  });

  // ================= ASSIGNMENTS & SUBMISSIONS =================
  app.get('/api/assignments', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const user = req.user!;
    let visibleAssignments = db.assignments;

    if (user.role === 'teacher') {
      visibleAssignments = db.assignments.filter((a) => a.teacherId === user.userId);
    } else if (user.role === 'student') {
      const myClassIds = new Set(db.classes.filter((c) => c.studentIds.includes(user.userId)).map((c) => c.id));
      visibleAssignments = db.assignments.filter((a) => myClassIds.has(a.classId));
    }

    const isPrivileged = user.role === 'teacher' || user.role === 'admin';
    const enriched = visibleAssignments.map((a) => {
      const cls = db.classes.find((c) => c.id === a.classId);
      const questions = a.questionIds
        .map((qid) => db.questions.find((q) => q.id === qid))
        .filter((q): q is ManagedQuestion => Boolean(q))
        .map((q) => (isPrivileged ? q : stripQuestionForStudent(q)));
      const mySubmission =
        user.role === 'student'
          ? db.submissions.find((s) => s.assignmentId === a.id && s.studentId === user.userId) ?? null
          : undefined;
      const submissionCount = isPrivileged
        ? db.submissions.filter((s) => s.assignmentId === a.id).length
        : undefined;

      return {
        ...a,
        className: cls?.name ?? 'Class',
        questions,
        mySubmission,
        submissionCount,
      };
    });

    res.json({ assignments: enriched });
  });

  app.post('/api/assignments', requireAuth, requireRole('teacher', 'admin'), (req: AuthenticatedRequest, res: Response) => {
    const schema = z.object({
      classId: z.string().min(1),
      title: z.string().min(3).max(160),
      dueDate: z.string().min(4),
      questionIds: z.array(z.string()).min(1),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid assignment data.' });
      return;
    }
    const db = getDb();
    const cls = db.classes.find((c) => c.id === parsed.data.classId);
    if (!cls) {
      res.status(404).json({ error: 'Class not found.' });
      return;
    }
    if (req.user!.role === 'teacher' && cls.teacherId !== req.user!.userId) {
      res.status(403).json({ error: 'You can only assign work to your own classes.' });
      return;
    }

    const assignment = {
      id: generateId('asg'),
      classId: cls.id,
      teacherId: req.user!.userId,
      title: parsed.data.title.trim(),
      dueDate: parsed.data.dueDate,
      questionIds: parsed.data.questionIds,
      createdAt: new Date().toISOString(),
    };
    db.assignments.push(assignment);
    saveDb();
    res.status(201).json({ assignment });
  });

  app.post('/api/assignments/:id/submit', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const schema = z.object({
      answers: z.array(z.object({ questionId: z.string(), studentAnswer: z.string() })).min(1),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid submission payload.' });
      return;
    }
    const db = getDb();
    const assignment = db.assignments.find((a) => a.id === req.params.id);
    if (!assignment) {
      res.status(404).json({ error: 'Assignment not found.' });
      return;
    }

    const cls = db.classes.find((c) => c.id === assignment.classId);
    if (req.user!.role === 'student' && (!cls || !cls.studentIds.includes(req.user!.userId))) {
      res.status(403).json({ error: 'You must be enrolled in this class to submit.' });
      return;
    }

    let totalScore = 0;
    let maxScore = 0;
    let hasSubjective = false;

    const details: SubmissionAnswerDetail[] = assignment.questionIds.map((qid) => {
      const q = db.questions.find((qq) => qq.id === qid);
      const ans = parsed.data.answers.find((a) => a.questionId === qid)?.studentAnswer ?? '';
      if (!q) {
        return { questionId: qid, studentAnswer: ans, isCorrect: false, earnedMarks: 0, maxMarks: 0 };
      }
      maxScore += q.marks;
      const g = gradeAnswer(q, ans);
      if (g.isCorrect === null) hasSubjective = true;
      totalScore += g.earnedMarks;
      return {
        questionId: qid,
        studentAnswer: ans,
        isCorrect: g.isCorrect,
        earnedMarks: g.earnedMarks,
        maxMarks: q.marks,
      };
    });

    const existingIdx = db.submissions.findIndex(
      (s) => s.assignmentId === assignment.id && s.studentId === req.user!.userId
    );
    const submission = {
      id: existingIdx >= 0 ? db.submissions[existingIdx].id : generateId('sub'),
      assignmentId: assignment.id,
      studentId: req.user!.userId,
      studentName: req.user!.fullName,
      answers: details,
      totalScore,
      maxScore,
      teacherFeedback: hasSubjective ? 'Objective items auto-graded; written answers pending teacher review.' : 'Auto-graded.',
      graded: !hasSubjective,
      submittedAt: new Date().toISOString(),
    };

    if (existingIdx >= 0) {
      db.submissions[existingIdx] = submission;
    } else {
      db.submissions.push(submission);
    }
    saveDb();

    // Return graded submission with explanations for the student's own completed attempt
    const explanations = assignment.questionIds.map((qid) => {
      const q = db.questions.find((qq) => qq.id === qid);
      return {
        questionId: qid,
        correctAnswer: q?.correctAnswer ?? '',
        explanationEn: q?.explanationEn ?? '',
        explanationTa: q?.explanationTa ?? '',
      };
    });

    res.status(201).json({ submission, explanations });
  });

  app.get('/api/assignments/:id/submissions', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const assignment = db.assignments.find((a) => a.id === req.params.id);
    if (!assignment) {
      res.status(404).json({ error: 'Assignment not found.' });
      return;
    }
    const user = req.user!;
    if (user.role === 'student') {
      // Students NEVER see another student's submission!
      const mine = db.submissions.filter((s) => s.assignmentId === assignment.id && s.studentId === user.userId);
      res.json({ submissions: mine });
      return;
    }
    if (user.role === 'teacher' && assignment.teacherId !== user.userId) {
      res.status(403).json({ error: 'Access denied to another teacher’s assignment submissions.' });
      return;
    }
    const all = db.submissions.filter((s) => s.assignmentId === assignment.id);
    res.json({ submissions: all });
  });

  app.patch('/api/submissions/:id/grade', requireAuth, requireRole('teacher', 'admin'), (req: AuthenticatedRequest, res: Response) => {
    const schema = z.object({
      totalScore: z.number().min(0),
      teacherFeedback: z.string().max(1000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid grade payload.' });
      return;
    }
    const db = getDb();
    const sub = db.submissions.find((s) => s.id === req.params.id);
    if (!sub) {
      res.status(404).json({ error: 'Submission not found.' });
      return;
    }
    const assignment = db.assignments.find((a) => a.id === sub.assignmentId);
    if (req.user!.role === 'teacher' && assignment?.teacherId !== req.user!.userId) {
      res.status(403).json({ error: 'Cannot grade submissions for another teacher’s class.' });
      return;
    }
    sub.totalScore = Math.min(sub.maxScore, parsed.data.totalScore);
    sub.teacherFeedback = parsed.data.teacherFeedback;
    sub.graded = true;
    saveDb();
    res.json({ submission: sub });
  });

  // ================= DIGITAL LAB NOTEBOOK =================
  app.get('/api/lab-notes', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const notes = db.labNotes.filter((n) => n.userId === req.user!.userId);
    res.json({ notes });
  });

  app.post('/api/lab-notes', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const schema = z.object({
      experimentType: z.string().min(2).max(80),
      title: z.string().min(2).max(160),
      parameters: z.record(z.string(), z.unknown()),
      observations: z.string().min(2).max(2000),
      results: z.record(z.string(), z.unknown()),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid lab note entry.' });
      return;
    }
    const db = getDb();
    const note = {
      id: generateId('note'),
      userId: req.user!.userId,
      ...parsed.data,
      createdAt: new Date().toISOString(),
    };
    db.labNotes.unshift(note);
    saveDb();
    res.status(201).json({ note });
  });

  app.delete('/api/lab-notes/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const idx = db.labNotes.findIndex((n) => n.id === req.params.id && n.userId === req.user!.userId);
    if (idx < 0) {
      res.status(404).json({ error: 'Lab note not found.' });
      return;
    }
    db.labNotes.splice(idx, 1);
    saveDb();
    res.json({ deleted: true });
  });

  // ================= ADMIN WORKFLOWS =================
  app.get('/api/admin/overview', requireAuth, requireRole('admin', 'teacher'), (_req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    res.json({
      users: db.users.map(sanitizeUser),
      translationReviews: db.translationReviews,
      unreviewedQuestions: db.questions.filter((q) => !q.teacherReviewed),
      curriculumMetadata: db.curriculumMetadata,
    });
  });

  app.patch('/api/admin/curriculum/:unitId', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
    const schema = z.object({
      published: z.boolean().optional(),
      tamilVerified: z.boolean().optional(),
      contentStatus: z.enum(['complete', 'outline']).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid update payload.' });
      return;
    }
    const db = getDb();
    const unit = db.curriculum.find((u) => u.id === req.params.unitId);
    if (!unit) {
      res.status(404).json({ error: 'Curriculum unit not found.' });
      return;
    }
    if (parsed.data.published !== undefined) unit.published = parsed.data.published;
    if (parsed.data.tamilVerified !== undefined) unit.tamilVerified = parsed.data.tamilVerified;
    if (parsed.data.contentStatus !== undefined) unit.contentStatus = parsed.data.contentStatus;
    saveDb();
    res.json({ unit });
  });

  app.patch('/api/admin/users/:id/role', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res: Response) => {
    const schema = z.object({ role: z.enum(['student', 'teacher', 'admin']) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid role.' });
      return;
    }
    const db = getDb();
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    user.role = parsed.data.role;
    saveDb();
    res.json({ user: sanitizeUser(user) });
  });

  app.patch('/api/admin/translations/:key', requireAuth, requireRole('admin', 'teacher'), (req: AuthenticatedRequest, res: Response) => {
    const schema = z.object({
      ta: z.string().min(1).optional(),
      verified: z.boolean(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid translation update.' });
      return;
    }
    const db = getDb();
    const item = db.translationReviews.find((tr) => tr.key === req.params.key);
    if (!item) {
      res.status(404).json({ error: 'Translation item not found.' });
      return;
    }
    if (parsed.data.ta) item.ta = parsed.data.ta;
    item.verified = parsed.data.verified;
    item.verifiedBy = req.user!.fullName;
    saveDb();
    res.json({ item });
  });

  app.patch('/api/admin/questions/:id/approve', requireAuth, requireRole('admin', 'teacher'), (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const q = db.questions.find((qq) => qq.id === req.params.id);
    if (!q) {
      res.status(404).json({ error: 'Question not found.' });
      return;
    }
    q.teacherReviewed = true;
    saveDb();
    res.json({ question: q });
  });

  // ================= OPTIONAL CHEMMENOR AI (Server-Side Gemini API) =================
  app.post('/api/ai/mentor', extractAuthOptional, async (req: AuthenticatedRequest, res: Response) => {
    const schema = z.object({
      mode: z.enum(['explain', 'practice-question', 'worksheet', 'misconception']),
      classLevel: z.union([z.literal(11), z.literal(12)]),
      locale: z.enum(['en', 'ta']),
      topic: z.string().min(2).max(200),
      studentWork: z.string().max(1000).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide a valid chemistry topic and mode.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        configured: false,
        error: 'GEMINI_API_KEY is not configured in server secrets. ChemMentor AI is an optional module; all ChemVerse laboratories, calculators, and question banks continue to operate normally.',
      });
      return;
    }

    const { mode, classLevel, locale, topic, studentWork } = parsed.data;
    const langDirective =
      locale === 'ta'
        ? 'Respond primarily in clear Tamil (Unicode) while keeping all IUPAC chemical symbols, formulas, units, and equations in standard Latin scientific notation. Do not invent Tamil terms; mark uncertain translations if needed.'
        : 'Respond in clear academic English aligned with Tamil Nadu State Board (Samacheer Kalvi) Class 11/12 Chemistry.';

    const modePromptMap: Record<typeof mode, string> = {
      explain: `Explain the Class ${classLevel} chemistry concept "${topic}" clearly with definitions, relevant balanced equations, and 1 Samacheer Kalvi board-exam tip.`,
      'practice-question': `Create 2 original Class ${classLevel} Samacheer Kalvi style practice questions (1 MCQ with 4 options and 1 conceptual 2-mark question) on "${topic}", including answer keys and concise explanations.`,
      worksheet: `Draft a structured classroom mini-worksheet (Learning Objective, 3 warm-up questions, 2 numerical/application problems, and Teacher Answer Key) for Class ${classLevel} on "${topic}".`,
      misconception: `Analyze common Class ${classLevel} student misconceptions on "${topic}"${studentWork ? ` and review this student reasoning: "${studentWork}"` : ''}. Explain the exact scientific correction.`,
    };

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: modePromptMap[mode],
        config: {
          systemInstruction: `You are ChemMentor, an instructional assistant for Tamil Nadu Higher Secondary (Class 11 & 12) Chemistry teachers and students. ${langDirective} Always state key assumptions and remind teachers to verify content before publishing.`,
        },
      });

      res.json({
        configured: true,
        aiGenerated: true,
        requiresTeacherReview: true,
        model: 'gemini-4-hydrogen',
        content: response.text ?? '',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gemini API request failed.';
      res.status(502).json({
        configured: true,
        error: `ChemMentor AI encountered an upstream error: ${msg}`,
      });
    }
  });

  // Vite dev middleware vs static production serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ChemVerse server running on http://localhost:${PORT}`);
  });
}

startServer();
