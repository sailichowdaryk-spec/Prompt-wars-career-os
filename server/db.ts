import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { AuthUser, StudentProfile, StudentWorkspace } from '../src/types.ts';
import { createAnanyaDemoWorkspace, createBlankWorkspace } from './demoData.ts';

interface StoredUser {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  salt: string;
  isDemo: boolean;
  createdAt: string;
}

interface StoredSession {
  tokenHash: string;
  userId: string;
  expiresAt: number;
}

interface DatabaseSchema {
  sessionSecret: string;
  users: Record<string, StoredUser>;
  usersByEmail: Record<string, string>;
  workspaces: Record<string, StudentWorkspace>;
  sessions: Record<string, StoredSession>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'careeros_store.json');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadDatabase(): DatabaseSchema {
  ensureDataDir();
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
      return {
        sessionSecret: parsed.sessionSecret || crypto.randomBytes(32).toString('hex'),
        users: parsed.users || {},
        usersByEmail: parsed.usersByEmail || {},
        workspaces: parsed.workspaces || {},
        sessions: parsed.sessions || {},
      };
    } catch {
      // Fall through to clean DB
    }
  }
  const initial: DatabaseSchema = {
    sessionSecret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
    users: {},
    usersByEmail: {},
    workspaces: {},
    sessions: {},
  };
  saveDatabase(initial);
  return initial;
}

function saveDatabase(data: DatabaseSchema): void {
  ensureDataDir();
  const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

const db: DatabaseSchema = loadDatabase();

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function hashToken(token: string): string {
  return crypto.createHmac('sha256', db.sessionSecret).update(token).digest('hex');
}

export function registerUser(
  name: string,
  email: string,
  password: string
): { user: AuthUser; token: string; workspace: StudentWorkspace } {
  const normalizedEmail = email.trim().toLowerCase();
  if (db.usersByEmail[normalizedEmail]) {
    throw new Error('An account with this email already exists.');
  }
  const userId = `usr_${crypto.randomUUID()}`;
  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(password, salt);

  const storedUser: StoredUser = {
    id: userId,
    email: normalizedEmail,
    name: name.trim(),
    passwordHash,
    salt,
    isDemo: false,
    createdAt: new Date().toISOString(),
  };

  const workspace = createBlankWorkspace(userId, storedUser.name);
  db.users[userId] = storedUser;
  db.usersByEmail[normalizedEmail] = userId;
  db.workspaces[userId] = workspace;

  const token = createSession(userId);
  saveDatabase(db);

  return {
    user: { id: userId, email: storedUser.email, name: storedUser.name, isDemo: false },
    token,
    workspace,
  };
}

export function loginUser(
  email: string,
  password: string
): { user: AuthUser; token: string; workspace: StudentWorkspace } {
  const normalizedEmail = email.trim().toLowerCase();
  const userId = db.usersByEmail[normalizedEmail];
  if (!userId || !db.users[userId]) {
    throw new Error('Invalid email or password.');
  }
  const storedUser = db.users[userId];
  const candidateHash = hashPassword(password, storedUser.salt);
  const match = crypto.timingSafeEqual(
    Buffer.from(candidateHash, 'hex'),
    Buffer.from(storedUser.passwordHash, 'hex')
  );
  if (!match) {
    throw new Error('Invalid email or password.');
  }
  const token = createSession(userId);
  const workspace = db.workspaces[userId] || createBlankWorkspace(userId, storedUser.name);
  db.workspaces[userId] = workspace;
  saveDatabase(db);

  return {
    user: { id: userId, email: storedUser.email, name: storedUser.name, isDemo: storedUser.isDemo },
    token,
    workspace,
  };
}

export function createDemoSession(): { user: AuthUser; token: string; workspace: StudentWorkspace } {
  const userId = `demo_${crypto.randomUUID()}`;
  const storedUser: StoredUser = {
    id: userId,
    email: `ananya.demo.${userId.slice(5, 11)}@careeros.local`,
    name: 'Ananya',
    passwordHash: '',
    salt: '',
    isDemo: true,
    createdAt: new Date().toISOString(),
  };
  const workspace = createAnanyaDemoWorkspace(userId);
  db.users[userId] = storedUser;
  db.workspaces[userId] = workspace;
  const token = createSession(userId);
  saveDatabase(db);

  return {
    user: { id: userId, email: storedUser.email, name: 'Ananya', isDemo: true },
    token,
    workspace,
  };
}

export function resetDemoWorkspace(userId: string): StudentWorkspace {
  const user = db.users[userId];
  if (!user || !user.isDemo) {
    throw new Error('Demo reset is only available in Demo Mode.');
  }
  const fresh = createAnanyaDemoWorkspace(userId);
  db.workspaces[userId] = fresh;
  saveDatabase(db);
  return fresh;
}

function createSession(userId: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  const expiresAt = Date.now() + 1000 * 60 * 60 * 24 * 14; // 14 days
  db.sessions[tokenHash] = { tokenHash, userId, expiresAt };
  return token;
}

export function verifySessionToken(token: string | undefined): AuthUser | null {
  if (!token) return null;
  const tokenHash = hashToken(token);
  const session = db.sessions[tokenHash];
  if (!session) return null;
  if (session.expiresAt < Date.now()) {
    delete db.sessions[tokenHash];
    saveDatabase(db);
    return null;
  }
  const user = db.users[session.userId];
  if (!user) return null;
  return { id: user.id, email: user.email, name: user.name, isDemo: user.isDemo };
}

export function revokeSessionToken(token: string | undefined): void {
  if (!token) return;
  const tokenHash = hashToken(token);
  if (db.sessions[tokenHash]) {
    delete db.sessions[tokenHash];
    saveDatabase(db);
  }
}

export function getWorkspace(userId: string): StudentWorkspace | null {
  return db.workspaces[userId] || null;
}

export function saveWorkspace(userId: string, workspace: StudentWorkspace): StudentWorkspace {
  workspace.userId = userId;
  workspace.updatedAt = new Date().toISOString();
  db.workspaces[userId] = workspace;
  saveDatabase(db);
  return workspace;
}

export function recalculateReadiness(ws: StudentWorkspace): number {
  const profilePts = ws.profile.onboardingCompleted ? 12 : 4;
  const discoveryPts = ws.discovery.assessmentCompleted ? 10 : 0;
  const avgSkill =
    ws.twin.skills.length > 0
      ? ws.twin.skills.reduce((acc, s) => acc + s.currentLevel, 0) / ws.twin.skills.length
      : 10;
  const skillPts = Math.round(avgSkill * 0.35);
  const totalMilestones = ws.roadmap.reduce((acc, p) => acc + p.milestones.length, 0);
  const doneMilestones = ws.roadmap.reduce(
    (acc, p) => acc + p.milestones.filter((m) => m.completed).length,
    0
  );
  const roadmapPts = totalMilestones > 0 ? Math.round((doneMilestones / totalMilestones) * 20) : 0;
  const completedProjects = ws.projects.filter((p) => p.status === 'Completed').length;
  const inProgressProjects = ws.projects.filter((p) => p.status === 'In Progress').length;
  const projectPts = Math.min(15, completedProjects * 7 + inProgressProjects * 3);
  const simPts = Math.min(8, ws.simulations.length * 4 + ws.interviews.length * 3);
  return Math.max(8, Math.min(98, profilePts + discoveryPts + skillPts + roadmapPts + projectPts + simPts));
}

export function updateProfileAndSyncTwin(
  userId: string,
  partial: Partial<StudentProfile>
): StudentWorkspace {
  const ws = getWorkspace(userId);
  if (!ws) throw new Error('Workspace not found');
  const prevGoal = ws.profile.targetCareerGoal;
  ws.profile = { ...ws.profile, ...partial };

  if (ws.profile.existingSkills.length > 0 && ws.twin.skills.length === 0) {
    const today = new Date().toISOString().slice(0, 10);
    ws.twin.skills = ws.profile.existingSkills.slice(0, 8).map((skillName, idx) => ({
      id: `sk-init-${idx}`,
      name: skillName,
      category: 'Existing Baseline',
      currentLevel: 40,
      targetLevel: 80,
      importance: 'Core',
      priority: 'Medium',
      evidenceSource: 'Estimated: Onboarding self-assessment',
      lastUpdated: today,
    }));
  }

  ws.twin.identitySummary = `${ws.profile.name} is ${
    ws.profile.age ? `a ${ws.profile.age}-year-old ` : ''
  }${ws.profile.educationLevel || 'student'}${
    ws.profile.country ? ` from ${ws.profile.country}` : ''
  } interested in ${
    ws.profile.interests.length > 0 ? ws.profile.interests.join(', ') : 'exploring future pathways'
  }. Studying ${ws.profile.dailyStudyHours} hr/day with a ${ws.profile.learningFocus.toLowerCase()} approach (${ws.profile.budgetTier} budget).`;

  if (partial.targetCareerGoal && partial.targetCareerGoal !== prevGoal) {
    ws.twin.readinessScore = recalculateReadiness(ws);
    ws.twin.evolutionLog.unshift({
      id: `ev-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      event: `Updated career goal to "${partial.targetCareerGoal}"`,
      domain: 'Career Goal',
      deltaSummary: 'Aligned Career Twin target and readiness baseline.',
      readinessAfter: ws.twin.readinessScore,
    });
  } else {
    ws.twin.readinessScore = recalculateReadiness(ws);
  }

  if (partial.onboardingCompleted && !ws.twin.evolutionLog.some((e) => e.event === 'Completed Onboarding')) {
    ws.twin.evolutionLog.unshift({
      id: `ev-onb-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      event: 'Completed Onboarding',
      domain: 'Profile',
      deltaSummary: `Personalized Career Twin for ${ws.profile.educationLevel || 'student'} profile.`,
      readinessAfter: ws.twin.readinessScore,
    });
  }

  return saveWorkspace(userId, ws);
}
