import { GoogleGenAI, Type, type FunctionDeclaration } from '@google/genai';
import type {
  AgentToolAction,
  CareerRecommendation,
  DailyTask,
  LearningResource,
  MockInterviewSession,
  OpportunityItem,
  ProjectItem,
  ProjectQualityReview,
  RoadmapPhase,
  SimulationFeedback,
  StudentWorkspace,
} from '../src/types.ts';

const MODEL = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function summarizeWorkspaceContext(ws: StudentWorkspace): string {
  const p = ws.profile;
  const ageNote =
    p.age !== null && p.age < 18
      ? `IMPORTANT SAFETY & ELIGIBILITY CONSTRAINT: Student is ${p.age} years old (under 18). NEVER recommend adult employment, full-time corporate jobs, or 18+-only internships. Recommend only age-appropriate school/youth competitions, foundation courses, Olympiads, youth hackathons, and skill-building projects.`
      : '';
  return JSON.stringify({
    name: p.name,
    age: p.age,
    ageConstraint: ageNote,
    educationLevel: p.educationLevel,
    yearOfStudy: p.yearOfStudy,
    streamOrDegree: p.streamOrDegree,
    country: p.country,
    location: p.location,
    enjoyedSubjects: p.enjoyedSubjects,
    difficultSubjects: p.difficultSubjects,
    interests: p.interests,
    existingSkills: p.existingSkills,
    hobbies: p.hobbies,
    undecidedCareer: p.undecidedCareer,
    targetCareerGoal: p.targetCareerGoal,
    dailyStudyHours: p.dailyStudyHours,
    budgetTier: p.budgetTier,
    learningFocus: p.learningFocus,
    readinessScore: ws.twin.readinessScore,
    skills: ws.twin.skills.map((s) => ({
      name: s.name,
      current: s.currentLevel,
      target: s.targetLevel,
    })),
    activeProjects: ws.projects.map((pr) => ({ title: pr.title, status: pr.status })),
    roadmapProgress: ws.roadmap.map((ph) => ({
      phase: ph.phaseName,
      done: ph.milestones.filter((m) => m.completed).length,
      total: ph.milestones.length,
    })),
    simulationsCompleted: ws.simulations.length,
    interviewsCompleted: ws.interviews.length,
  });
}

export async function runCareerDiscoveryAI(
  ws: StudentWorkspace,
  answers: Record<string, string>
): Promise<{
  recommendations: CareerRecommendation[];
  identitySummary: string;
  strengths: { title: string; evidence: string }[];
  developmentAreas: { title: string; reason: string; priority: 'High' | 'Medium' | 'Low' }[];
}> {
  const ai = getAiClient();
  const context = summarizeWorkspaceContext(ws);

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Analyze this student's profile and discovery assessment answers to recommend 3 to 4 realistic, well-explained career/exploration pathways.
Student Context: ${context}
Assessment Answers: ${JSON.stringify(answers)}

Rules:
- Never claim this short assessment scientifically determines innate aptitude; frame recommendations as exploratory matches based on stated interests and preferences.
- Respect the student's age, education level, country, and budget (${ws.profile.budgetTier}).
- Include realistic challenges and alternative pathways.`,
    config: {
      systemInstruction:
        'You are the Career Discovery Agent inside FUTURIX. Provide grounded, encouraging, practical career guidance without exaggerations or job guarantees.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          identitySummary: { type: Type.STRING },
          strengths: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                evidence: { type: Type.STRING },
              },
              required: ['title', 'evidence'],
            },
          },
          developmentAreas: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                reason: { type: Type.STRING },
                priority: { type: Type.STRING },
              },
              required: ['title', 'reason', 'priority'],
            },
          },
          recommendations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                whyMatches: { type: Type.STRING },
                requiredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                recommendedSubjects: { type: Type.ARRAY, items: { type: Type.STRING } },
                educationalPathways: { type: Type.ARRAY, items: { type: Type.STRING } },
                potentialProjects: { type: Type.ARRAY, items: { type: Type.STRING } },
                careerOpportunities: { type: Type.ARRAY, items: { type: Type.STRING } },
                alternativePathways: { type: Type.ARRAY, items: { type: Type.STRING } },
                challenges: { type: Type.STRING },
              },
              required: [
                'title',
                'description',
                'whyMatches',
                'requiredSkills',
                'recommendedSubjects',
                'educationalPathways',
                'potentialProjects',
                'careerOpportunities',
                'alternativePathways',
                'challenges',
              ],
            },
          },
        },
        required: ['identitySummary', 'strengths', 'developmentAreas', 'recommendations'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    identitySummary: string;
    strengths: { title: string; evidence: string }[];
    developmentAreas: { title: string; reason: string; priority: string }[];
    recommendations: Omit<CareerRecommendation, 'id'>[];
  };

  return {
    identitySummary: parsed.identitySummary,
    strengths: parsed.strengths || [],
    developmentAreas: (parsed.developmentAreas || []).map((d) => ({
      title: d.title,
      reason: d.reason,
      priority:
        d.priority === 'High' || d.priority === 'Medium' || d.priority === 'Low'
          ? d.priority
          : 'Medium',
    })),
    recommendations: (parsed.recommendations || []).map((r, idx) => ({
      ...r,
      id: `rec-${Date.now()}-${idx}`,
    })),
  };
}

export async function runWhatIfPlannerAI(
  ws: StudentWorkspace,
  question: string
): Promise<{ analysis: string; roadmapImpact: string[] }> {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Student Context: ${summarizeWorkspaceContext(ws)}
What-If Scenario Question: "${question}"
Analyze how making this choice or pivot affects their education path, skill requirements, opportunities, and roadmap.`,
    config: {
      systemInstruction:
        'You are the Career Discovery What-If Planner. Give balanced, concrete trade-offs and actionable roadmap changes.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          analysis: { type: Type.STRING },
          roadmapImpact: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['analysis', 'roadmapImpact'],
      },
    },
  });

  return JSON.parse((response.text ?? '{}').trim()) as {
    analysis: string;
    roadmapImpact: string[];
  };
}

export async function generateRoadmapAI(
  ws: StudentWorkspace,
  goalOverride?: string
): Promise<RoadmapPhase[]> {
  const ai = getAiClient();
  const targetGoal = goalOverride || ws.profile.targetCareerGoal;

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Create a personalized 8-phase career roadmap for this student.
Target Goal: ${targetGoal}
Student Context: ${summarizeWorkspaceContext(ws)}

Requirements:
- Include all 8 phases in order:
  1. Foundation (Short-term (7 Days))
  2. Skill Development (Medium-term (30 Days))
  3. Practical Projects (Medium-term (30 Days))
  4. Portfolio Building (Long-term (90+ Days))
  5. Competitions and Opportunities (Long-term (90+ Days))
  6. Internship Preparation (Long-term (90+ Days))
  7. Interview Preparation (Long-term (90+ Days))
  8. Career Readiness (Long-term (90+ Days))
- Respect daily available time (${ws.profile.dailyStudyHours} hr/day) and budget (${ws.profile.budgetTier}).
- If student is under 18, keep Phase 6 focused on high-school mentorships, summer programs, and future readiness rather than adult employment.`,
    config: {
      systemInstruction: 'You are the FUTURIX Roadmap Architect.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            phaseNumber: { type: Type.INTEGER },
            phaseName: { type: Type.STRING },
            timeframe: { type: Type.STRING },
            milestones: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  estimatedTime: { type: Type.STRING },
                  resources: { type: Type.ARRAY, items: { type: Type.STRING } },
                  tasks: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: ['title', 'description', 'estimatedTime', 'resources', 'tasks'],
              },
            },
          },
          required: ['phaseNumber', 'phaseName', 'timeframe', 'milestones'],
        },
      },
    },
  });

  const rawPhases = JSON.parse((response.text ?? '[]').trim()) as Array<{
    phaseNumber: number;
    phaseName: RoadmapPhase['phaseName'];
    timeframe: RoadmapPhase['timeframe'];
    milestones: Array<{
      title: string;
      description: string;
      estimatedTime: string;
      resources: string[];
      tasks: string[];
    }>;
  }>;

  const validPhaseNames: RoadmapPhase['phaseName'][] = [
    'Foundation',
    'Skill Development',
    'Practical Projects',
    'Portfolio Building',
    'Competitions and Opportunities',
    'Internship Preparation',
    'Interview Preparation',
    'Career Readiness',
  ];

  return rawPhases.slice(0, 8).map((ph, idx) => ({
    id: `ph-${Date.now()}-${idx}`,
    phaseNumber: idx + 1,
    phaseName: validPhaseNames[idx] || ph.phaseName,
    timeframe:
      idx === 0
        ? 'Short-term (7 Days)'
        : idx <= 2
          ? 'Medium-term (30 Days)'
          : 'Long-term (90+ Days)',
    milestones: (ph.milestones || []).map((m, mIdx) => ({
      id: `ms-${Date.now()}-${idx}-${mIdx}`,
      title: m.title,
      description: m.description,
      estimatedTime: m.estimatedTime,
      resources: m.resources || [],
      completed: false,
      tasks: (m.tasks || []).map((t, tIdx) => ({
        id: `task-${Date.now()}-${idx}-${mIdx}-${tIdx}`,
        text: t,
        done: false,
      })),
    })),
  }));
}

export async function generateSimulationChallengeAI(
  ws: StudentWorkspace,
  careerRole: string
): Promise<{ title: string; challengePrompt: string; hints: string[] }> {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Create a realistic, interactive 10-minute practical mini-challenge for the role: "${careerRole}".
Student level context: ${summarizeWorkspaceContext(ws)}
Make it hands-on (e.g., for Software Engineer: debug a concrete short snippet; for Data Scientist: interpret concrete mini-dataset numbers; for UI/UX Designer: critique and redesign a cluttered screen flow; for Entrepreneur: allocate a limited budget or solve a customer retention dilemma; for Digital Marketer: craft a campaign angle & audience plan).`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          challengePrompt: { type: Type.STRING },
          hints: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['title', 'challengePrompt', 'hints'],
      },
    },
  });
  return JSON.parse((response.text ?? '{}').trim()) as {
    title: string;
    challengePrompt: string;
    hints: string[];
  };
}

export async function evaluateSimulationAI(
  ws: StudentWorkspace,
  careerRole: string,
  title: string,
  challengePrompt: string,
  userSubmission: string
): Promise<SimulationFeedback> {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Evaluate the student's career simulation submission constructively.
Role: ${careerRole}
Challenge Title: ${title}
Prompt: ${challengePrompt}
Student Submission: ${userSubmission}
Student Context: ${summarizeWorkspaceContext(ws)}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          approach: { type: Type.STRING },
          problemSolving: { type: Type.STRING },
          creativity: { type: Type.STRING },
          decisionMaking: { type: Type.STRING },
          improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
          summary: { type: Type.STRING },
        },
        required: [
          'approach',
          'problemSolving',
          'creativity',
          'decisionMaking',
          'improvements',
          'summary',
        ],
      },
    },
  });
  return JSON.parse((response.text ?? '{}').trim()) as SimulationFeedback;
}

export async function askDoubtMentorAI(
  ws: StudentWorkspace,
  question: string,
  history: { role: 'user' | 'assistant'; text: string }[]
): Promise<string> {
  const ai = getAiClient();
  const formattedHistory = history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Student' : 'Mentor'}: ${m.text}`)
    .join('\n');

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Student Context: ${summarizeWorkspaceContext(ws)}
Recent Conversation:
${formattedHistory}

Student's Question: ${question}

Explain clearly at the student's current skill level (${ws.profile.educationLevel || 'student'}). Include a concrete example and suggest 1–2 short follow-up questions they can ask next.`,
    config: {
      systemInstruction:
        'You are the AI Doubt Mentor inside FUTURIX Learn & Upskill. Be encouraging, clear, structured, and accurate.',
    },
  });
  return response.text || 'I could not generate an explanation right now. Please try again.';
}

export async function recommendResourcesAI(
  ws: StudentWorkspace,
  topic: string
): Promise<Omit<LearningResource, 'id' | 'bookmarked' | 'completed'>[]> {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Recommend 4 real, well-known, high-quality learning resources for topic: "${topic}".
Student Context: ${summarizeWorkspaceContext(ws)}
Prioritize free and low-cost resources (${ws.profile.budgetTier} budget). Use real official URLs (like docs.python.org, freecodecamp.org, kaggle.com, developer.mozilla.org, khanacademy.org, cs50.harvard.edu, figma.com). Never invent fake URLs.`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            platform: { type: Type.STRING },
            type: { type: Type.STRING },
            description: { type: Type.STRING },
            difficulty: { type: Type.STRING },
            duration: { type: Type.STRING },
            costCategory: { type: Type.STRING },
            url: { type: Type.STRING },
          },
          required: [
            'title',
            'platform',
            'type',
            'description',
            'difficulty',
            'duration',
            'costCategory',
            'url',
          ],
        },
      },
    },
  });
  const items = JSON.parse((response.text ?? '[]').trim()) as Array<
    Omit<LearningResource, 'id' | 'bookmarked' | 'completed'>
  >;
  return items.map((item) => ({
    ...item,
    type: (['YouTube', 'Documentation', 'Free Course', 'Paid Course', 'Certification', 'Practice', 'Book'].includes(
      item.type
    )
      ? item.type
      : 'Free Course') as LearningResource['type'],
    difficulty: (['Beginner', 'Intermediate', 'Advanced'].includes(item.difficulty)
      ? item.difficulty
      : 'Beginner') as LearningResource['difficulty'],
    costCategory: (['Free', 'Affordable', 'Paid'].includes(item.costCategory)
      ? item.costCategory
      : 'Free') as LearningResource['costCategory'],
  }));
}

export async function generateProjectsAI(
  ws: StudentWorkspace,
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced',
  focusArea?: string
): Promise<ProjectItem[]> {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Generate 2 tailored ${difficulty} project ideas for this student.
Focus Area: ${focusArea || ws.profile.targetCareerGoal}
Student Context: ${summarizeWorkspaceContext(ws)}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            problemStatement: { type: Type.STRING },
            objective: { type: Type.STRING },
            technologies: { type: Type.ARRAY, items: { type: Type.STRING } },
            estimatedDuration: { type: Type.STRING },
            features: { type: Type.ARRAY, items: { type: Type.STRING } },
            milestones: { type: Type.ARRAY, items: { type: Type.STRING } },
            learningOutcomes: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: [
            'title',
            'problemStatement',
            'objective',
            'technologies',
            'estimatedDuration',
            'features',
            'milestones',
            'learningOutcomes',
          ],
        },
      },
    },
  });

  const raw = JSON.parse((response.text ?? '[]').trim()) as Array<{
    title: string;
    problemStatement: string;
    objective: string;
    technologies: string[];
    estimatedDuration: string;
    features: string[];
    milestones: string[];
    learningOutcomes: string[];
  }>;

  return raw.map((p, idx) => ({
    id: `proj-${Date.now()}-${idx}`,
    title: p.title,
    problemStatement: p.problemStatement,
    objective: p.objective,
    technologies: p.technologies || [],
    difficulty,
    estimatedDuration: p.estimatedDuration,
    features: p.features || [],
    milestones: (p.milestones || []).map((m, mIdx) => ({
      id: `pm-${Date.now()}-${idx}-${mIdx}`,
      title: m,
      done: false,
    })),
    learningOutcomes: p.learningOutcomes || [],
    status: 'Idea',
    showInPortfolio: false,
  }));
}

export async function projectMentorHelpAI(
  ws: StudentWorkspace,
  project: ProjectItem,
  prompt: string
): Promise<string> {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `You are helping a student build this project:
Title: ${project.title}
Problem: ${project.problemStatement}
Technologies: ${project.technologies.join(', ')}
Student Context: ${summarizeWorkspaceContext(ws)}

Student Request: ${prompt}`,
    config: {
      systemInstruction:
        'You are the AI Project Mentor. Provide concrete implementation steps, debugging tips, or architecture advice tailored to their skill level.',
    },
  });
  return response.text || 'Unable to respond right now.';
}

export async function generateProjectReadmeAI(project: ProjectItem): Promise<string> {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Write a clean, professional Markdown README.md for this student project:
Title: ${project.title}
Problem Statement: ${project.problemStatement}
Objective: ${project.objective}
Technologies: ${project.technologies.join(', ')}
Features: ${project.features.join('; ')}
Learning Outcomes: ${project.learningOutcomes.join('; ')}`,
  });
  return response.text || `# ${project.title}\n\n${project.objective}`;
}

export async function analyzeProjectQualityAI(
  project: ProjectItem,
  codeOrNotes: string
): Promise<ProjectQualityReview> {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Review this student project for indicative quality feedback across 5 criteria (0-100 each).
Project: ${JSON.stringify({
      title: project.title,
      objective: project.objective,
      technologies: project.technologies,
      features: project.features,
      hasReadme: Boolean(project.readmeDraft),
      milestonesDone: project.milestones.filter((m) => m.done).length,
      milestonesTotal: project.milestones.length,
    })}
Student's Submitted Code / Implementation Notes:
${codeOrNotes || '(No additional code provided; evaluate based on project scope and documentation.)'}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          documentation: { type: Type.INTEGER },
          functionality: { type: Type.INTEGER },
          organization: { type: Type.INTEGER },
          complexity: { type: Type.INTEGER },
          usefulness: { type: Type.INTEGER },
          improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'documentation',
          'functionality',
          'organization',
          'complexity',
          'usefulness',
          'improvements',
        ],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as Omit<
    ProjectQualityReview,
    'disclaimer'
  >;
  return {
    ...parsed,
    disclaimer:
      'Indicative AI review based on provided project details and notes—not a definitive code audit.',
  };
}

export async function searchGroundedOpportunitiesAI(
  ws: StudentWorkspace,
  query: string
): Promise<{
  summary: string;
  groundedLinks: { title: string; uri: string }[];
  opportunities: OpportunityItem[];
}> {
  const ai = getAiClient();
  const p = ws.profile;
  const ageClause =
    p.age !== null && p.age < 18
      ? `The student is ${p.age} years old (${p.educationLevel}). ONLY include opportunities eligible for high school / under-18 students (no adult internships or college-only jobs).`
      : `Student education: ${p.educationLevel}.`;

  // First call: Google Search Grounding to gather real verified web sources
  const searchRes = await ai.models.generateContent({
    model: MODEL,
    contents: `Find real, verified, currently active or recurring student opportunities matching: "${query}".
Location: ${p.location || p.country || 'Global / Online'}
Interests/Skills: ${[...p.interests, ...p.existingSkills].join(', ')}
${ageClause}
List specific programs, official organization names, eligibility, typical deadlines/dates, and why they match.`,
    config: {
      tools: [{ googleSearch: {} }],
    },
  });

  const chunks = searchRes.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  const groundedLinks = chunks
    .map((c) => c.web)
    .filter((w): w is { uri: string; title?: string } => Boolean(w?.uri))
    .map((w) => ({ title: w.title || w.uri, uri: w.uri }));

  // Second call: Convert ONLY the verified grounded results above into structured OpportunityItem objects
  const structRes = await ai.models.generateContent({
    model: MODEL,
    contents: `Extract up to 4 real opportunities from the search results below.
Search Summary: ${searchRes.text || ''}
Grounded URLs: ${JSON.stringify(groundedLinks)}
Student Context: ${summarizeWorkspaceContext(ws)}

STRICT RULE: Only use organizations, URLs, and deadlines present in the Search Summary and Grounded URLs above. If a deadline is not stated in the search results, write "Check official page for current cycle". Never invent URLs.`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            organization: { type: Type.STRING },
            type: { type: Type.STRING },
            description: { type: Type.STRING },
            eligibility: { type: Type.STRING },
            skillsRequired: { type: Type.ARRAY, items: { type: Type.STRING } },
            deadline: { type: Type.STRING },
            locationOrOnline: { type: Type.STRING },
            url: { type: Type.STRING },
            matchScore: { type: Type.INTEGER },
            whyMatches: { type: Type.STRING },
            missingRequirements: { type: Type.ARRAY, items: { type: Type.STRING } },
            costTier: { type: Type.STRING },
            beginnerFriendly: { type: Type.BOOLEAN },
          },
          required: [
            'name',
            'organization',
            'type',
            'description',
            'eligibility',
            'skillsRequired',
            'deadline',
            'locationOrOnline',
            'url',
            'matchScore',
            'whyMatches',
            'missingRequirements',
            'costTier',
            'beginnerFriendly',
          ],
        },
      },
    },
  });

  const items = JSON.parse((structRes.text ?? '[]').trim()) as Array<
    Omit<OpportunityItem, 'id' | 'isSampleDemo' | 'sourceLabel' | 'trackerStatus'>
  >;

  const opportunities: OpportunityItem[] = items.map((item, idx) => ({
    ...item,
    id: `opp-live-${Date.now()}-${idx}`,
    type: ([
      'Hackathon',
      'Buildathon',
      'Ideathon',
      'Coding Competition',
      'Internship',
      'Apprenticeship',
      'Scholarship',
      'Fellowship',
      'Workshop',
      'Bootcamp',
      'Developer Event',
    ].includes(item.type)
      ? item.type
      : 'Coding Competition') as OpportunityItem['type'],
    costTier: (['Free', 'Paid', 'Stipend'].includes(item.costTier)
      ? item.costTier
      : 'Free') as OpportunityItem['costTier'],
    isSampleDemo: false,
    sourceLabel: 'Live Web Search Grounding',
    trackerStatus: 'None',
  }));

  return {
    summary: searchRes.text || '',
    groundedLinks,
    opportunities,
  };
}

export async function analyzeOpportunitySafetyAI(listingText: string): Promise<{
  riskLevel: 'Low Indicators' | 'Moderate Caution' | 'High Caution';
  warningSigns: string[];
  verificationSteps: string[];
  saferNextSteps: string[];
  summary: string;
}> {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Analyze this internship, job, hackathon, or course listing for potential scam or safety red flags:
"""
${listingText}
"""
Check for: suspicious upfront payment requests, unrealistic salary/placement guarantees, missing verifiable company details, unverified personal email/WhatsApp-only application links, unusual PII/bank document requests, or potential brand impersonation.
Never claim to guarantee safety or fraud—frame strictly as indicators and verification guidance.`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          riskLevel: { type: Type.STRING },
          warningSigns: { type: Type.ARRAY, items: { type: Type.STRING } },
          verificationSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
          saferNextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
          summary: { type: Type.STRING },
        },
        required: ['riskLevel', 'warningSigns', 'verificationSteps', 'saferNextSteps', 'summary'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    riskLevel: string;
    warningSigns: string[];
    verificationSteps: string[];
    saferNextSteps: string[];
    summary: string;
  };
  return {
    ...parsed,
    riskLevel: (['Low Indicators', 'Moderate Caution', 'High Caution'].includes(parsed.riskLevel)
      ? parsed.riskLevel
      : 'Moderate Caution') as 'Low Indicators' | 'Moderate Caution' | 'High Caution',
  };
}

export async function generateInterviewQuestionsAI(
  ws: StudentWorkspace,
  config: {
    targetCareer: string;
    jobRole: string;
    experienceLevel: string;
    interviewType: string;
    difficulty: string;
  }
): Promise<{ id: string; question: string; category: string }[]> {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Generate 4 tailored mock interview questions.
Target Career: ${config.targetCareer}
Role: ${config.jobRole}
Experience Level: ${config.experienceLevel}
Interview Type: ${config.interviewType} (can mix Technical, HR, Behavioral, Situational as appropriate)
Difficulty: ${config.difficulty}
Student Context: ${summarizeWorkspaceContext(ws)}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            category: { type: Type.STRING },
          },
          required: ['question', 'category'],
        },
      },
    },
  });

  const items = JSON.parse((response.text ?? '[]').trim()) as {
    question: string;
    category: string;
  }[];
  return items.map((q, idx) => ({
    id: `iq-${Date.now()}-${idx}`,
    question: q.question,
    category: q.category,
  }));
}

export async function evaluateInterviewAnswerAI(
  sessionConfig: Pick<
    MockInterviewSession,
    'targetCareer' | 'jobRole' | 'experienceLevel' | 'interviewType' | 'difficulty'
  >,
  question: string,
  userAnswer: string
): Promise<{
  technicalAccuracy: number;
  problemSolving: number;
  structure: number;
  clarity: number;
  improvements: string[];
  suggestedAnswer: string;
}> {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Evaluate this mock interview answer objectively across 4 criteria (0-100) based ONLY on the written/transcribed text content. Never claim to measure facial expressions, tone, or confidence from voice.
Role: ${sessionConfig.jobRole} (${sessionConfig.experienceLevel}, ${sessionConfig.difficulty})
Question: ${question}
Candidate Answer: ${userAnswer}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          technicalAccuracy: { type: Type.INTEGER },
          problemSolving: { type: Type.INTEGER },
          structure: { type: Type.INTEGER },
          clarity: { type: Type.INTEGER },
          improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
          suggestedAnswer: { type: Type.STRING },
        },
        required: [
          'technicalAccuracy',
          'problemSolving',
          'structure',
          'clarity',
          'improvements',
          'suggestedAnswer',
        ],
      },
    },
  });
  return JSON.parse((response.text ?? '{}').trim()) as {
    technicalAccuracy: number;
    problemSolving: number;
    structure: number;
    clarity: number;
    improvements: string[];
    suggestedAnswer: string;
  };
}

export async function generateIdentityAssetsAI(
  ws: StudentWorkspace,
  jobDescription?: string
): Promise<{
  resumeHeadline: string;
  resumeSummary: string;
  linkedinHeadline: string;
  linkedinAbout: string;
  resumeAnalysis?: {
    targetRole: string;
    matchedKeywords: string[];
    missingSkills: string[];
    recommendations: string[];
  };
}> {
  const ai = getAiClient();
  const actualFacts = {
    profile: ws.profile,
    skills: ws.twin.skills.map((s) => `${s.name} (est. ${s.currentLevel}%)`),
    completedProjects: ws.projects.map((p) => ({
      title: p.title,
      status: p.status,
      technologies: p.technologies,
      objective: p.objective,
    })),
    achievements: ws.twin.achievements,
    certifications: ws.twin.certifications,
    simulations: ws.simulations.map((s) => `${s.careerRole}: ${s.title}`),
  };

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Generate truthful Resume & LinkedIn profile copy grounded ONLY in the student's actual data below.
STRICT RULE: NEVER invent degrees, companies, job titles, certifications, or achievements not present in Actual Student Facts.
Actual Student Facts: ${JSON.stringify(actualFacts)}
${jobDescription ? `Target Job/Internship Description to analyze against:\n${jobDescription}` : ''}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          resumeHeadline: { type: Type.STRING },
          resumeSummary: { type: Type.STRING },
          linkedinHeadline: { type: Type.STRING },
          linkedinAbout: { type: Type.STRING },
          hasAnalysis: { type: Type.BOOLEAN },
          targetRole: { type: Type.STRING },
          matchedKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
          missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['resumeHeadline', 'resumeSummary', 'linkedinHeadline', 'linkedinAbout', 'hasAnalysis'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    resumeHeadline: string;
    resumeSummary: string;
    linkedinHeadline: string;
    linkedinAbout: string;
    hasAnalysis: boolean;
    targetRole?: string;
    matchedKeywords?: string[];
    missingSkills?: string[];
    recommendations?: string[];
  };

  return {
    resumeHeadline: parsed.resumeHeadline,
    resumeSummary: parsed.resumeSummary,
    linkedinHeadline: parsed.linkedinHeadline,
    linkedinAbout: parsed.linkedinAbout,
    resumeAnalysis: jobDescription
      ? {
          targetRole: parsed.targetRole || 'Target Role',
          matchedKeywords: parsed.matchedKeywords || [],
          missingSkills: parsed.missingSkills || [],
          recommendations: parsed.recommendations || [],
        }
      : undefined,
  };
}

const agentTools: FunctionDeclaration[] = [
  {
    name: 'save_career_goal',
    description: 'Propose updating the student target career goal in their profile and Career Twin.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        targetCareerGoal: { type: Type.STRING, description: 'The proposed target career goal.' },
        undecidedCareer: { type: Type.BOOLEAN, description: 'Whether the student is still exploring.' },
      },
      required: ['targetCareerGoal'],
    },
  },
  {
    name: 'create_roadmap',
    description: 'Propose generating or regenerating a personalized 8-phase career roadmap for a career goal.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        targetCareerGoal: { type: Type.STRING, description: 'Career goal to build the roadmap around.' },
        focusSummary: { type: Type.STRING, description: 'Short summary of the roadmap focus.' },
      },
      required: ['targetCareerGoal', 'focusSummary'],
    },
  },
  {
    name: 'generate_daily_plan',
    description: 'Propose adding 3–4 bite-sized daily tasks to Today’s Career GPS plan.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        tasks: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              category: { type: Type.STRING },
              durationMinutes: { type: Type.INTEGER },
            },
            required: ['title', 'category', 'durationMinutes'],
          },
        },
      },
      required: ['tasks'],
    },
  },
  {
    name: 'update_skill',
    description: 'Propose adding or updating an estimated skill score in the student Career Twin.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        skillName: { type: Type.STRING },
        category: { type: Type.STRING },
        currentLevel: { type: Type.INTEGER, description: 'Estimated current level 0-100' },
        targetLevel: { type: Type.INTEGER, description: 'Target level 0-100' },
        evidenceSource: { type: Type.STRING },
      },
      required: ['skillName', 'currentLevel', 'targetLevel', 'evidenceSource'],
    },
  },
  {
    name: 'recommend_project',
    description: 'Propose adding a tailored project recommendation into the student Projects workspace.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        problemStatement: { type: Type.STRING },
        objective: { type: Type.STRING },
        technologies: { type: Type.ARRAY, items: { type: Type.STRING } },
        difficulty: { type: Type.STRING },
        estimatedDuration: { type: Type.STRING },
      },
      required: ['title', 'problemStatement', 'objective', 'technologies', 'difficulty'],
    },
  },
  {
    name: 'search_opportunities',
    description: 'Propose searching for age-appropriate opportunities matching a query.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING },
      },
      required: ['query'],
    },
  },
  {
    name: 'update_milestone',
    description: 'Propose marking a specific roadmap milestone as completed.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        milestoneTitle: { type: Type.STRING },
      },
      required: ['milestoneTitle'],
    },
  },
];

export async function runCareerOrchestratorAI(
  ws: StudentWorkspace,
  userMessage: string
): Promise<{
  reply: string;
  agentUsed: string;
  toolActions: AgentToolAction[];
}> {
  const ai = getAiClient();
  const recentChat = ws.agentMessages
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'Student' : 'FUTURIX'}: ${m.content}`)
    .join('\n');

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Student Full Career Twin & Profile Context:
${summarizeWorkspaceContext(ws)}

Recent Conversation:
${recentChat}

Student Message:
"${userMessage}"

Instructions:
- Act as the Central Career Orchestrator coordinating 5 specialist agents: Career Discovery Agent, Learning Agent, Project Mentor Agent, Opportunity Discovery Agent, and Professional Development Agent.
- Reference the student's actual profile, skills, age, budget, and study hours.
- When the student expresses a goal change, asks for a plan/roadmap/project/skill update/opportunity search, invoke the relevant tool declaration(s) so the UI can present an explicit Approval Card for the student to confirm before modifying their database!
- In your text reply, clearly explain your reasoning and ask for their approval before applying major changes.`,
    config: {
      systemInstruction:
        'You are the Central Career Orchestrator of FUTURIX. Be insightful, concise, practical, and age-appropriate. Always ask for confirmation before major roadmap or goal changes.',
      tools: [{ functionDeclarations: agentTools }],
    },
  });

  const functionCalls = response.functionCalls || [];
  const toolActions: AgentToolAction[] = functionCalls.map((fc, idx) => {
    const args = (fc.args || {}) as Record<string, unknown>;
    const name = fc.name as AgentToolAction['name'];
    let summary = `Run ${name}`;
    if (name === 'save_career_goal') summary = `Set career goal to "${String(args.targetCareerGoal || '')}"`;
    if (name === 'create_roadmap') summary = `Generate 8-phase roadmap for "${String(args.targetCareerGoal || '')}"`;
    if (name === 'generate_daily_plan') summary = `Add ${(args.tasks as unknown[] | undefined)?.length || 3} tasks to Today's Career GPS`;
    if (name === 'update_skill') summary = `Update "${String(args.skillName || '')}" to ${String(args.currentLevel || 0)}%`;
    if (name === 'recommend_project') summary = `Add project "${String(args.title || '')}"`;
    if (name === 'search_opportunities') summary = `Search live opportunities for "${String(args.query || '')}"`;
    if (name === 'update_milestone') summary = `Mark milestone "${String(args.milestoneTitle || '')}" completed`;
    return {
      id: `act-${Date.now()}-${idx}`,
      name,
      args,
      status: 'proposed',
      summary,
    };
  });

  let agentUsed = 'Central Career Orchestrator';
  if (toolActions.some((t) => t.name === 'recommend_project')) agentUsed = 'Project Mentor Agent';
  else if (toolActions.some((t) => t.name === 'search_opportunities')) agentUsed = 'Opportunity Discovery Agent';
  else if (toolActions.some((t) => t.name === 'update_skill' || t.name === 'generate_daily_plan'))
    agentUsed = 'Learning Agent';
  else if (toolActions.some((t) => t.name === 'save_career_goal' || t.name === 'create_roadmap'))
    agentUsed = 'Career Discovery Agent';

  let reply = response.text?.trim() || '';
  if (!reply && toolActions.length > 0) {
    reply = `I've prepared ${toolActions.length} proposed update(s) based on your Career Twin. Review and approve below to apply them to your workspace.`;
  }

  return { reply, agentUsed, toolActions };
}

export async function generateDailyPlanAI(ws: StudentWorkspace): Promise<DailyTask[]> {
  const ai = getAiClient();
  const today = new Date().toISOString().slice(0, 10);
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Generate 4 realistic, concrete daily tasks for today fitting strictly inside ${ws.profile.dailyStudyHours} hour(s) total.
Student Context: ${summarizeWorkspaceContext(ws)}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            category: { type: Type.STRING },
            durationMinutes: { type: Type.INTEGER },
          },
          required: ['title', 'category', 'durationMinutes'],
        },
      },
    },
  });
  const items = JSON.parse((response.text ?? '[]').trim()) as Array<{
    title: string;
    category: string;
    durationMinutes: number;
  }>;
  return items.map((t, idx) => ({
    id: `dt-${Date.now()}-${idx}`,
    title: t.title,
    category: t.category,
    durationMinutes: t.durationMinutes,
    completed: false,
    source: 'AI Coach',
    date: today,
  }));
}
