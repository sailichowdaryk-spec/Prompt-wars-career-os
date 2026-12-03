import type {
  AuthUser,
  MockInterviewSession,
  ProjectQualityReview,
  StudentProfile,
  StudentWorkspace,
} from '../types';

let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'CareerOS',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (inMemoryToken) {
    headers['Authorization'] = `Bearer ${inMemoryToken}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getMe: () => apiFetch<{ user: AuthUser | null; workspace: StudentWorkspace | null }>('/api/auth/me'),

  register: async (name: string, email: string, password: string) => {
    const res = await apiFetch<{ user: AuthUser; token: string; workspace: StudentWorkspace }>(
      '/api/auth/register',
      {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      }
    );
    setAuthToken(res.token);
    return res;
  },

  login: async (email: string, password: string) => {
    const res = await apiFetch<{ user: AuthUser; token: string; workspace: StudentWorkspace }>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }
    );
    setAuthToken(res.token);
    return res;
  },

  startDemo: async () => {
    const res = await apiFetch<{ user: AuthUser; token: string; workspace: StudentWorkspace }>(
      '/api/auth/demo',
      { method: 'POST' }
    );
    setAuthToken(res.token);
    return res;
  },

  logout: async () => {
    await apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
    setAuthToken(null);
  },

  resetDemo: () =>
    apiFetch<{ workspace: StudentWorkspace }>('/api/demo/reset', { method: 'POST' }),

  saveProfile: (profile: Partial<StudentProfile>) =>
    apiFetch<{ workspace: StudentWorkspace }>('/api/workspace/profile', {
      method: 'PUT',
      body: JSON.stringify(profile),
    }),

  saveWorkspace: (workspace: StudentWorkspace) =>
    apiFetch<{ workspace: StudentWorkspace }>('/api/workspace', {
      method: 'PUT',
      body: JSON.stringify({ workspace }),
    }),

  applyAgentTool: (messageId: string, actionId: string, decision: 'applied' | 'dismissed') =>
    apiFetch<{ workspace: StudentWorkspace }>('/api/workspace/apply-tool', {
      method: 'POST',
      body: JSON.stringify({ messageId, actionId, decision }),
    }),

  sendAgentMessage: (message: string) =>
    apiFetch<{ workspace: StudentWorkspace }>('/api/ai/agent', {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),

  runDiscovery: (answers: Record<string, string>) =>
    apiFetch<{ workspace: StudentWorkspace }>('/api/ai/discover', {
      method: 'POST',
      body: JSON.stringify({ answers }),
    }),

  runWhatIf: (question: string) =>
    apiFetch<{ workspace: StudentWorkspace }>('/api/ai/what-if', {
      method: 'POST',
      body: JSON.stringify({ question }),
    }),

  generateRoadmap: (targetCareerGoal?: string) =>
    apiFetch<{ workspace: StudentWorkspace }>('/api/ai/roadmap', {
      method: 'POST',
      body: JSON.stringify({ targetCareerGoal }),
    }),

  generateDailyPlan: () =>
    apiFetch<{ workspace: StudentWorkspace }>('/api/ai/daily-plan', {
      method: 'POST',
    }),

  generateSimulation: (careerRole: string) =>
    apiFetch<{ challenge: { title: string; challengePrompt: string; hints: string[] } }>(
      '/api/ai/simulate',
      {
        method: 'POST',
        body: JSON.stringify({ careerRole }),
      }
    ),

  evaluateSimulation: (payload: {
    careerRole: string;
    title: string;
    challengePrompt: string;
    userSubmission: string;
  }) =>
    apiFetch<{ workspace: StudentWorkspace }>('/api/ai/simulate/evaluate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  askDoubtMentor: (question: string, history: { role: 'user' | 'assistant'; text: string }[]) =>
    apiFetch<{ answer: string }>('/api/ai/doubt-mentor', {
      method: 'POST',
      body: JSON.stringify({ question, history }),
    }),

  recommendResources: (topic: string) =>
    apiFetch<{ workspace: StudentWorkspace }>('/api/ai/resources', {
      method: 'POST',
      body: JSON.stringify({ topic }),
    }),

  generateProjects: (difficulty: 'Beginner' | 'Intermediate' | 'Advanced', focusArea?: string) =>
    apiFetch<{ workspace: StudentWorkspace }>('/api/ai/projects/generate', {
      method: 'POST',
      body: JSON.stringify({ difficulty, focusArea }),
    }),

  askProjectMentor: (projectId: string, prompt: string) =>
    apiFetch<{ answer: string }>('/api/ai/projects/mentor', {
      method: 'POST',
      body: JSON.stringify({ projectId, prompt }),
    }),

  generateReadme: (projectId: string) =>
    apiFetch<{ workspace: StudentWorkspace; readme: string }>('/api/ai/projects/readme', {
      method: 'POST',
      body: JSON.stringify({ projectId }),
    }),

  analyzeProjectQuality: (projectId: string, notes: string) =>
    apiFetch<{ workspace: StudentWorkspace; qualityReview: ProjectQualityReview }>(
      '/api/ai/projects/analyze',
      {
        method: 'POST',
        body: JSON.stringify({ projectId, notes }),
      }
    ),

  searchOpportunities: (query: string) =>
    apiFetch<{
      workspace: StudentWorkspace;
      groundedLinks: { title: string; uri: string }[];
      summary: string;
    }>('/api/ai/opportunities/search', {
      method: 'POST',
      body: JSON.stringify({ query }),
    }),

  checkOpportunitySafety: (listingText: string) =>
    apiFetch<{
      analysis: {
        riskLevel: 'Low Indicators' | 'Moderate Caution' | 'High Caution';
        warningSigns: string[];
        verificationSteps: string[];
        saferNextSteps: string[];
        summary: string;
      };
    }>('/api/ai/opportunities/safety', {
      method: 'POST',
      body: JSON.stringify({ listingText }),
    }),

  generateInterview: (config: {
    targetCareer: string;
    jobRole: string;
    experienceLevel: string;
    interviewType: string;
    difficulty: string;
  }) =>
    apiFetch<{ workspace: StudentWorkspace; session: MockInterviewSession }>(
      '/api/ai/interview/generate',
      {
        method: 'POST',
        body: JSON.stringify(config),
      }
    ),

  evaluateInterviewAnswer: (sessionId: string, questionId: string, userAnswer: string) =>
    apiFetch<{ workspace: StudentWorkspace }>('/api/ai/interview/evaluate', {
      method: 'POST',
      body: JSON.stringify({ sessionId, questionId, userAnswer }),
    }),

  generateIdentity: (jobDescription?: string) =>
    apiFetch<{ workspace: StudentWorkspace }>('/api/ai/identity/generate', {
      method: 'POST',
      body: JSON.stringify({ jobDescription }),
    }),

  fetchGithubRepos: (username: string) =>
    apiFetch<{
      username: string;
      repos: {
        id: number;
        name: string;
        url: string;
        description: string;
        language: string;
        stars: number;
        updatedAt: string;
      }[];
    }>(`/api/github/${encodeURIComponent(username)}`),
};
