import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import type {
  AgentMessage,
  AgentToolAction,
  AuthUser,
  MockInterviewSession,
  ProjectItem,
  StudentWorkspace,
} from './src/types.ts';
import {
  analyzeOpportunitySafetyAI,
  analyzeProjectQualityAI,
  askDoubtMentorAI,
  evaluateInterviewAnswerAI,
  evaluateSimulationAI,
  generateDailyPlanAI,
  generateIdentityAssetsAI,
  generateInterviewQuestionsAI,
  generateProjectReadmeAI,
  generateProjectsAI,
  generateRoadmapAI,
  generateSimulationChallengeAI,
  projectMentorHelpAI,
  recommendResourcesAI,
  runCareerDiscoveryAI,
  runCareerOrchestratorAI,
  runWhatIfPlannerAI,
  searchGroundedOpportunitiesAI,
} from './server/ai.ts';
import {
  createDemoSession,
  getWorkspace,
  loginUser,
  recalculateReadiness,
  registerUser,
  resetDemoWorkspace,
  revokeSessionToken,
  saveWorkspace,
  updateProfileAndSyncTwin,
  verifySessionToken,
} from './server/db.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 3000;
const COOKIE_NAME = 'careeros_session';

interface AuthedRequest extends Request {
  authUser?: AuthUser;
  authToken?: string;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      result[k] = decodeURIComponent(v);
    }
  }
  return result;
}

function extractToken(req: Request): string | undefined {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[COOKIE_NAME];
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${60 * 60 * 24 * 14}`,
  ];
  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req: Request, res: Response): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const parts = [`${COOKIE_NAME}=`, 'Path=/', 'HttpOnly', 'Max-Age=0'];
  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function csrfCheck(req: Request, res: Response, next: NextFunction): void {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const hasCustomHeader = req.headers['x-requested-with'] === 'CareerOS';
    const origin = req.headers.origin;
    const host = (req.headers['x-forwarded-host'] || req.headers.host) as string | undefined;
    const originMatchesHost = Boolean(origin && host && new URL(origin).host === host);
    if (!hasCustomHeader && !originMatchesHost) {
      res.status(403).json({ error: 'Request origin verification failed.' });
      return;
    }
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractToken(req);
  const user = verifySessionToken(token);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  req.authUser = user;
  req.authToken = token;
  next();
}

function handleApiError(res: Response, err: unknown): void {
  const msg = err instanceof Error ? err.message : 'Unexpected server error';
  const status = msg.includes('GEMINI_API_KEY')
    ? 503
    : msg.includes('Invalid email') || msg.includes('already exists')
      ? 400
      : 500;
  res.status(status).json({ error: msg });
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));
  app.use('/api', csrfCheck);

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Auth routes
  app.get('/api/auth/me', (req: AuthedRequest, res: Response) => {
    const token = extractToken(req);
    const user = verifySessionToken(token);
    if (!user) {
      res.json({ user: null, workspace: null });
      return;
    }
    const workspace = getWorkspace(user.id);
    res.json({ user, workspace });
  });

  app.post('/api/auth/register', (req, res) => {
    try {
      const { name, email, password } = req.body as {
        name?: string;
        email?: string;
        password?: string;
      };
      if (!name || name.trim().length < 2 || name.trim().length > 80) {
        res.status(400).json({ error: 'Please provide your name (2–80 characters).' });
        return;
      }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        res.status(400).json({ error: 'Please provide a valid email address.' });
        return;
      }
      if (!password || password.length < 6) {
        res.status(400).json({ error: 'Password must be at least 6 characters.' });
        return;
      }
      const { user, token, workspace } = registerUser(name, email, password);
      setSessionCookie(req, res, token);
      res.json({ user, token, workspace });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/auth/login', (req, res) => {
    try {
      const { email, password } = req.body as { email?: string; password?: string };
      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }
      const { user, token, workspace } = loginUser(email, password);
      setSessionCookie(req, res, token);
      res.json({ user, token, workspace });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/auth/demo', (req, res) => {
    try {
      const { user, token, workspace } = createDemoSession();
      setSessionCookie(req, res, token);
      res.json({ user, token, workspace });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = extractToken(req);
    revokeSessionToken(token);
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.post('/api/demo/reset', requireAuth, (req: AuthedRequest, res) => {
    try {
      const workspace = resetDemoWorkspace(req.authUser!.id);
      res.json({ workspace });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // Workspace sync & CRUD
  app.get('/api/workspace', requireAuth, (req: AuthedRequest, res) => {
    const workspace = getWorkspace(req.authUser!.id);
    if (!workspace) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    res.json({ workspace });
  });

  app.put('/api/workspace/profile', requireAuth, (req: AuthedRequest, res) => {
    try {
      const workspace = updateProfileAndSyncTwin(req.authUser!.id, req.body);
      res.json({ workspace });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.put('/api/workspace', requireAuth, (req: AuthedRequest, res) => {
    try {
      const incoming = req.body.workspace as StudentWorkspace | undefined;
      if (!incoming) {
        res.status(400).json({ error: 'Missing workspace payload.' });
        return;
      }
      incoming.twin.readinessScore = recalculateReadiness(incoming);
      const workspace = saveWorkspace(req.authUser!.id, incoming);
      res.json({ workspace });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // Apply approved AI Agent tool call to DB
  app.post('/api/workspace/apply-tool', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { messageId, actionId, decision } = req.body as {
        messageId: string;
        actionId: string;
        decision: 'applied' | 'dismissed';
      };
      const ws = getWorkspace(req.authUser!.id);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const msg = ws.agentMessages.find((m) => m.id === messageId);
      const action = msg?.toolActions?.find((a) => a.id === actionId);
      if (!action) {
        res.status(404).json({ error: 'Action not found.' });
        return;
      }
      if (action.status !== 'proposed') {
        res.json({ workspace: ws });
        return;
      }
      if (decision === 'dismissed') {
        action.status = 'dismissed';
        const saved = saveWorkspace(ws.userId, ws);
        res.json({ workspace: saved });
        return;
      }

      const today = new Date().toISOString().slice(0, 10);
      const args = action.args;

      if (action.name === 'save_career_goal') {
        const goal = String(args.targetCareerGoal || ws.profile.targetCareerGoal);
        ws.profile.targetCareerGoal = goal;
        ws.profile.undecidedCareer = Boolean(args.undecidedCareer ?? false);
        ws.twin.evolutionLog.unshift({
          id: `ev-${Date.now()}`,
          date: today,
          event: `Agent updated goal to "${goal}"`,
          domain: 'Career Goal',
          deltaSummary: 'Approved via Career Agent Orchestrator.',
          readinessAfter: recalculateReadiness(ws),
        });
      } else if (action.name === 'create_roadmap') {
        const goal = String(args.targetCareerGoal || ws.profile.targetCareerGoal);
        ws.profile.targetCareerGoal = goal;
        ws.profile.undecidedCareer = false;
        ws.roadmap = await generateRoadmapAI(ws, goal);
        ws.twin.evolutionLog.unshift({
          id: `ev-${Date.now()}`,
          date: today,
          event: `Generated personalized 8-phase roadmap for ${goal}`,
          domain: 'Roadmap',
          deltaSummary: 'Approved via Career Discovery / Roadmap Agent.',
          readinessAfter: recalculateReadiness(ws),
        });
      } else if (action.name === 'generate_daily_plan') {
        const rawTasks = (args.tasks as Array<{ title: string; category: string; durationMinutes: number }>) || [];
        const newTasks = rawTasks.map((t, idx) => ({
          id: `dt-ag-${Date.now()}-${idx}`,
          title: t.title,
          category: t.category || 'Learning',
          durationMinutes: Number(t.durationMinutes) || 20,
          completed: false,
          source: 'AI Coach' as const,
          date: today,
        }));
        ws.dailyTasks = [...newTasks, ...ws.dailyTasks].slice(0, 12);
      } else if (action.name === 'update_skill') {
        const name = String(args.skillName || 'Skill');
        const existing = ws.twin.skills.find((s) => s.name.toLowerCase() === name.toLowerCase());
        const current = Math.max(0, Math.min(100, Number(args.currentLevel) || 40));
        const target = Math.max(current, Math.min(100, Number(args.targetLevel) || 80));
        if (existing) {
          existing.currentLevel = current;
          existing.targetLevel = target;
          existing.evidenceSource = String(args.evidenceSource || 'Agent assessment');
          existing.lastUpdated = today;
        } else {
          ws.twin.skills.push({
            id: `sk-${Date.now()}`,
            name,
            category: String(args.category || 'Technical'),
            currentLevel: current,
            targetLevel: target,
            importance: 'Core',
            priority: 'High',
            evidenceSource: String(args.evidenceSource || 'Estimated via Career Agent'),
            lastUpdated: today,
          });
        }
        ws.twin.evolutionLog.unshift({
          id: `ev-${Date.now()}`,
          date: today,
          event: `Skill "${name}" calibrated (${current}%)`,
          domain: 'Skills',
          deltaSummary: String(args.evidenceSource || 'Agent calibration'),
          readinessAfter: recalculateReadiness(ws),
        });
      } else if (action.name === 'recommend_project') {
        const newProj: ProjectItem = {
          id: `proj-${Date.now()}`,
          title: String(args.title || 'Guided Project'),
          problemStatement: String(args.problemStatement || 'Real-world problem solving exercise.'),
          objective: String(args.objective || 'Build and document a working solution.'),
          technologies: Array.isArray(args.technologies) ? args.technologies.map(String) : ['Python'],
          difficulty: (['Beginner', 'Intermediate', 'Advanced'].includes(String(args.difficulty))
            ? String(args.difficulty)
            : 'Beginner') as ProjectItem['difficulty'],
          estimatedDuration: String(args.estimatedDuration || '1–2 weeks'),
          features: ['Core prototype', 'Documentation & README'],
          milestones: [
            { id: `pm-${Date.now()}-1`, title: 'Set up starter structure', done: false },
            { id: `pm-${Date.now()}-2`, title: 'Implement core feature', done: false },
            { id: `pm-${Date.now()}-3`, title: 'Write README and review quality', done: false },
          ],
          learningOutcomes: ['Practical problem decomposition', 'Portfolio artifact'],
          status: 'In Progress',
          showInPortfolio: true,
        };
        ws.projects.unshift(newProj);
      } else if (action.name === 'search_opportunities') {
        const q = String(args.query || ws.profile.targetCareerGoal);
        const searchOut = await searchGroundedOpportunitiesAI(ws, q);
        ws.opportunities = [...searchOut.opportunities, ...ws.opportunities];
        ws.weeklyStats.opportunitiesDiscovered += searchOut.opportunities.length;
      } else if (action.name === 'update_milestone') {
        const targetTitle = String(args.milestoneTitle || '').toLowerCase();
        for (const phase of ws.roadmap) {
          for (const ms of phase.milestones) {
            if (ms.title.toLowerCase().includes(targetTitle)) {
              ms.completed = true;
              ms.tasks.forEach((t) => {
                t.done = true;
              });
            }
          }
        }
      }

      action.status = 'applied';
      ws.twin.readinessScore = recalculateReadiness(ws);
      const saved = saveWorkspace(ws.userId, ws);
      res.json({ workspace: saved });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // AI Endpoints
  app.post('/api/ai/agent', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { message } = req.body as { message?: string };
      if (!message || !message.trim()) {
        res.status(400).json({ error: 'Message is required.' });
        return;
      }
      const ws = getWorkspace(req.authUser!.id);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const userMsg: AgentMessage = {
        id: `msg-u-${Date.now()}`,
        role: 'user',
        content: message.trim(),
        timestamp: new Date().toISOString(),
      };
      ws.agentMessages.push(userMsg);

      const aiRes = await runCareerOrchestratorAI(ws, message.trim());
      const assistantMsg: AgentMessage = {
        id: `msg-a-${Date.now()}`,
        role: 'assistant',
        content: aiRes.reply,
        agentUsed: aiRes.agentUsed,
        toolActions: aiRes.toolActions,
        timestamp: new Date().toISOString(),
      };
      ws.agentMessages.push(assistantMsg);
      const saved = saveWorkspace(ws.userId, ws);
      res.json({ workspace: saved, reply: assistantMsg });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/ai/discover', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { answers } = req.body as { answers: Record<string, string> };
      const ws = getWorkspace(req.authUser!.id);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const out = await runCareerDiscoveryAI(ws, answers || {});
      ws.discovery.assessmentCompleted = true;
      ws.discovery.answers = answers || {};
      ws.discovery.recommendations = out.recommendations;
      ws.twin.identitySummary = out.identitySummary;
      ws.twin.strengths = out.strengths;
      ws.twin.developmentAreas = out.developmentAreas;
      ws.twin.compatibility = out.recommendations.slice(0, 4).map((r, i) => ({
        career: r.title,
        alignmentScore: Math.max(70, 90 - i * 5),
        matchNote: r.recommendedSubjects[0] || 'Interest & skill match',
        reasoning: r.whyMatches,
      }));
      ws.twin.readinessScore = recalculateReadiness(ws);
      ws.twin.evolutionLog.unshift({
        id: `ev-disc-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        event: 'Completed AI Career Discovery Assessment',
        domain: 'Discovery',
        deltaSummary: `Generated ${out.recommendations.length} personalized career recommendations.`,
        readinessAfter: ws.twin.readinessScore,
      });
      const saved = saveWorkspace(ws.userId, ws);
      res.json({ workspace: saved });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/ai/what-if', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { question } = req.body as { question?: string };
      if (!question || !question.trim()) {
        res.status(400).json({ error: 'Please enter a what-if question.' });
        return;
      }
      const ws = getWorkspace(req.authUser!.id);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const result = await runWhatIfPlannerAI(ws, question.trim());
      ws.discovery.whatIfHistory.unshift({
        id: `wi-${Date.now()}`,
        question: question.trim(),
        analysis: result.analysis,
        roadmapImpact: result.roadmapImpact,
        createdAt: new Date().toISOString().slice(0, 10),
      });
      const saved = saveWorkspace(ws.userId, ws);
      res.json({ workspace: saved });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/ai/roadmap', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { targetCareerGoal } = req.body as { targetCareerGoal?: string };
      const ws = getWorkspace(req.authUser!.id);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      if (targetCareerGoal) {
        ws.profile.targetCareerGoal = targetCareerGoal;
        ws.profile.undecidedCareer = false;
      }
      ws.roadmap = await generateRoadmapAI(ws, targetCareerGoal);
      ws.roadmapPaused = false;
      ws.twin.readinessScore = recalculateReadiness(ws);
      ws.twin.evolutionLog.unshift({
        id: `ev-rm-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        event: `Built personalized roadmap for ${ws.profile.targetCareerGoal}`,
        domain: 'Roadmap',
        deltaSummary: 'Generated 8 structured career phases tailored to study time and budget.',
        readinessAfter: ws.twin.readinessScore,
      });
      const saved = saveWorkspace(ws.userId, ws);
      res.json({ workspace: saved });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/ai/daily-plan', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const ws = getWorkspace(req.authUser!.id);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const tasks = await generateDailyPlanAI(ws);
      ws.dailyTasks = tasks;
      const saved = saveWorkspace(ws.userId, ws);
      res.json({ workspace: saved });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/ai/simulate', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { careerRole } = req.body as { careerRole: string };
      const ws = getWorkspace(req.authUser!.id);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const challenge = await generateSimulationChallengeAI(ws, careerRole || 'Software Engineer');
      res.json({ challenge });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/ai/simulate/evaluate', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { careerRole, title, challengePrompt, userSubmission } = req.body as {
        careerRole: string;
        title: string;
        challengePrompt: string;
        userSubmission: string;
      };
      const ws = getWorkspace(req.authUser!.id);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const feedback = await evaluateSimulationAI(
        ws,
        careerRole,
        title,
        challengePrompt,
        userSubmission
      );
      const session = {
        id: `sim-${Date.now()}`,
        careerRole,
        title,
        challengePrompt,
        userSubmission,
        feedback,
        enjoyed: null,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      ws.simulations.unshift(session);
      ws.twin.readinessScore = recalculateReadiness(ws);
      ws.twin.evolutionLog.unshift({
        id: `ev-sim-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        event: `Completed ${careerRole} Career Simulation`,
        domain: 'Simulator',
        deltaSummary: feedback.summary,
        readinessAfter: ws.twin.readinessScore,
      });
      const saved = saveWorkspace(ws.userId, ws);
      res.json({ workspace: saved, session });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/ai/doubt-mentor', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { question, history } = req.body as {
        question: string;
        history?: { role: 'user' | 'assistant'; text: string }[];
      };
      const ws = getWorkspace(req.authUser!.id);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const answer = await askDoubtMentorAI(ws, question, history || []);
      res.json({ answer });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/ai/resources', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { topic } = req.body as { topic: string };
      const ws = getWorkspace(req.authUser!.id);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const recommended = await recommendResourcesAI(ws, topic || ws.profile.targetCareerGoal);
      const newResources = recommended.map((r, i) => ({
        ...r,
        id: `res-${Date.now()}-${i}`,
        bookmarked: false,
        completed: false,
      }));
      ws.resources = [...newResources, ...ws.resources];
      const saved = saveWorkspace(ws.userId, ws);
      res.json({ workspace: saved });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/ai/projects/generate', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { difficulty, focusArea } = req.body as {
        difficulty?: 'Beginner' | 'Intermediate' | 'Advanced';
        focusArea?: string;
      };
      const ws = getWorkspace(req.authUser!.id);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const projects = await generateProjectsAI(ws, difficulty || 'Beginner', focusArea);
      ws.projects = [...projects, ...ws.projects];
      const saved = saveWorkspace(ws.userId, ws);
      res.json({ workspace: saved });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/ai/projects/mentor', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { projectId, prompt } = req.body as { projectId: string; prompt: string };
      const ws = getWorkspace(req.authUser!.id);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const project = ws.projects.find((p) => p.id === projectId);
      if (!project) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }
      const answer = await projectMentorHelpAI(ws, project, prompt);
      res.json({ answer });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/ai/projects/readme', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { projectId } = req.body as { projectId: string };
      const ws = getWorkspace(req.authUser!.id);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const project = ws.projects.find((p) => p.id === projectId);
      if (!project) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }
      project.readmeDraft = await generateProjectReadmeAI(project);
      const saved = saveWorkspace(ws.userId, ws);
      res.json({ workspace: saved, readme: project.readmeDraft });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/ai/projects/analyze', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { projectId, notes } = req.body as { projectId: string; notes?: string };
      const ws = getWorkspace(req.authUser!.id);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const project = ws.projects.find((p) => p.id === projectId);
      if (!project) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }
      project.qualityReview = await analyzeProjectQualityAI(project, notes || '');
      const saved = saveWorkspace(ws.userId, ws);
      res.json({ workspace: saved, qualityReview: project.qualityReview });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/ai/opportunities/search', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { query } = req.body as { query: string };
      const ws = getWorkspace(req.authUser!.id);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const out = await searchGroundedOpportunitiesAI(
        ws,
        query || `${ws.profile.targetCareerGoal} student competitions scholarships`
      );
      ws.opportunities = [...out.opportunities, ...ws.opportunities];
      ws.weeklyStats.opportunitiesDiscovered += out.opportunities.length;
      const saved = saveWorkspace(ws.userId, ws);
      res.json({ workspace: saved, groundedLinks: out.groundedLinks, summary: out.summary });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/ai/opportunities/safety', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { listingText } = req.body as { listingText: string };
      if (!listingText || listingText.trim().length < 15) {
        res.status(400).json({ error: 'Paste at least a short listing description to analyze.' });
        return;
      }
      const analysis = await analyzeOpportunitySafetyAI(listingText.trim());
      res.json({ analysis });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/ai/interview/generate', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const config = req.body as {
        targetCareer: string;
        jobRole: string;
        experienceLevel: string;
        interviewType: string;
        difficulty: string;
      };
      const ws = getWorkspace(req.authUser!.id);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const qs = await generateInterviewQuestionsAI(ws, config);
      const session: MockInterviewSession = {
        id: `iv-${Date.now()}`,
        ...config,
        questions: qs.map((q) => ({ ...q, userAnswer: '' })),
        createdAt: new Date().toISOString().slice(0, 10),
      };
      ws.interviews.unshift(session);
      const saved = saveWorkspace(ws.userId, ws);
      res.json({ workspace: saved, session });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/ai/interview/evaluate', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { sessionId, questionId, userAnswer } = req.body as {
        sessionId: string;
        questionId: string;
        userAnswer: string;
      };
      const ws = getWorkspace(req.authUser!.id);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const session = ws.interviews.find((s) => s.id === sessionId);
      const q = session?.questions.find((item) => item.id === questionId);
      if (!session || !q) {
        res.status(404).json({ error: 'Interview question not found.' });
        return;
      }
      q.userAnswer = userAnswer;
      q.evaluation = await evaluateInterviewAnswerAI(session, q.question, userAnswer);
      ws.twin.readinessScore = recalculateReadiness(ws);
      ws.twin.evolutionLog.unshift({
        id: `ev-iv-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        event: `Evaluated Mock Interview (${session.jobRole})`,
        domain: 'Interview',
        deltaSummary: `Clarity ${q.evaluation.clarity}%, Structure ${q.evaluation.structure}%.`,
        readinessAfter: ws.twin.readinessScore,
      });
      const saved = saveWorkspace(ws.userId, ws);
      res.json({ workspace: saved, evaluation: q.evaluation });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/ai/identity/generate', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { jobDescription } = req.body as { jobDescription?: string };
      const ws = getWorkspace(req.authUser!.id);
      if (!ws) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }
      const out = await generateIdentityAssetsAI(ws, jobDescription);
      ws.identity.resumeHeadline = out.resumeHeadline;
      ws.identity.resumeSummary = out.resumeSummary;
      ws.identity.linkedinHeadline = out.linkedinHeadline;
      ws.identity.linkedinAbout = out.linkedinAbout;
      if (out.resumeAnalysis) {
        ws.identity.lastResumeAnalysis = {
          ...out.resumeAnalysis,
          analyzedAt: new Date().toISOString().slice(0, 10),
        };
      }
      const saved = saveWorkspace(ws.userId, ws);
      res.json({ workspace: saved });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // Real GitHub REST API lookup (public repos only; never fabricates data)
  app.get('/api/github/:username', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const username = String(req.params.username || '').trim();
      if (!/^[a-zA-Z0-9-]{1,39}$/.test(username)) {
        res.status(400).json({ error: 'Invalid GitHub username format.' });
        return;
      }
      const ghRes = await fetch(
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=8`,
        {
          headers: {
            Accept: 'application/vnd.github+json',
            'User-Agent': 'CareerOS-Student-Client',
          },
        }
      );
      if (!ghRes.ok) {
        res.status(ghRes.status).json({
          error:
            ghRes.status === 404
              ? `GitHub user "${username}" was not found.`
              : `GitHub API returned status ${ghRes.status}.`,
        });
        return;
      }
      const repos = (await ghRes.json()) as Array<{
        id: number;
        name: string;
        html_url: string;
        description: string | null;
        language: string | null;
        stargazers_count: number;
        updated_at: string;
      }>;
      res.json({
        username,
        repos: repos.map((r) => ({
          id: r.id,
          name: r.name,
          url: r.html_url,
          description: r.description || 'No description provided.',
          language: r.language || 'Unknown',
          stars: r.stargazers_count,
          updatedAt: r.updated_at.slice(0, 10),
        })),
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // Vite middleware in development; static dist/ in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FUTURIX server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
