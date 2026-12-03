export type NavSection =
  | 'overview'
  | 'discover'
  | 'simulator'
  | 'roadmap'
  | 'learn'
  | 'projects'
  | 'opportunities'
  | 'agent'
  | 'interviews'
  | 'twin'
  | 'profile';

export type BudgetTier = 'Low / Free Only' | 'Moderate' | 'Flexible';
export type LearningFocus = 'Academic' | 'Practical' | 'Project-based';

export interface StudentProfile {
  name: string;
  age: number | null;
  educationLevel: string;
  yearOfStudy: string;
  streamOrDegree: string;
  schoolOrCollege: string;
  country: string;
  location: string;
  enjoyedSubjects: string[];
  difficultSubjects: string[];
  interests: string[];
  existingSkills: string[];
  hobbies: string[];
  careerAspirations: string;
  undecidedCareer: boolean;
  targetCareerGoal: string;
  learningStyle: string;
  dailyStudyHours: number;
  budgetTier: BudgetTier;
  preferredLanguage: string;
  learningFocus: LearningFocus;
  githubUsername: string;
  onboardingCompleted: boolean;
}

export interface TwinSkill {
  id: string;
  name: string;
  category: string;
  currentLevel: number; // 0-100 estimated score
  targetLevel: number; // 0-100 target for goal
  importance: 'Core' | 'Important' | 'Helpful';
  priority: 'High' | 'Medium' | 'Low';
  evidenceSource: string;
  lastUpdated: string;
}

export interface CareerCompatibility {
  career: string;
  alignmentScore: number;
  matchNote: string;
  reasoning: string;
}

export interface EvolutionEvent {
  id: string;
  date: string;
  event: string;
  domain: string;
  deltaSummary: string;
  readinessAfter: number;
}

export interface CareerTwin {
  identitySummary: string;
  readinessScore: number;
  readinessBasis: string;
  strengths: { title: string; evidence: string }[];
  developmentAreas: { title: string; reason: string; priority: 'High' | 'Medium' | 'Low' }[];
  skills: TwinSkill[];
  compatibility: CareerCompatibility[];
  evolutionLog: EvolutionEvent[];
  learningHistory: { id: string; title: string; platform: string; completedAt: string }[];
  achievements: string[];
  certifications: string[];
}

export interface DailyTask {
  id: string;
  title: string;
  category: string;
  durationMinutes: number;
  completed: boolean;
  source: 'AI Coach' | 'Roadmap' | 'Personal';
  date: string;
}

export interface MilestoneTask {
  id: string;
  text: string;
  done: boolean;
}

export interface RoadmapMilestone {
  id: string;
  title: string;
  description: string;
  tasks: MilestoneTask[];
  estimatedTime: string;
  resources: string[];
  completed: boolean;
}

export interface RoadmapPhase {
  id: string;
  phaseNumber: number;
  phaseName:
    | 'Foundation'
    | 'Skill Development'
    | 'Practical Projects'
    | 'Portfolio Building'
    | 'Competitions and Opportunities'
    | 'Internship Preparation'
    | 'Interview Preparation'
    | 'Career Readiness';
  timeframe: 'Short-term (7 Days)' | 'Medium-term (30 Days)' | 'Long-term (90+ Days)';
  paused?: boolean;
  milestones: RoadmapMilestone[];
}

export interface CareerRecommendation {
  id: string;
  title: string;
  description: string;
  whyMatches: string;
  requiredSkills: string[];
  recommendedSubjects: string[];
  educationalPathways: string[];
  potentialProjects: string[];
  careerOpportunities: string[];
  alternativePathways: string[];
  challenges: string;
}

export interface WhatIfRecord {
  id: string;
  question: string;
  analysis: string;
  roadmapImpact: string[];
  createdAt: string;
}

export interface CareerDiscoveryState {
  assessmentCompleted: boolean;
  answers: Record<string, string>;
  recommendations: CareerRecommendation[];
  whatIfHistory: WhatIfRecord[];
}

export interface SimulationFeedback {
  approach: string;
  problemSolving: string;
  creativity: string;
  decisionMaking: string;
  improvements: string[];
  summary: string;
}

export interface SimulationSession {
  id: string;
  careerRole: string;
  title: string;
  challengePrompt: string;
  userSubmission: string;
  feedback: SimulationFeedback;
  enjoyed: boolean | null;
  createdAt: string;
}

export interface LearningResource {
  id: string;
  title: string;
  platform: string;
  type: 'YouTube' | 'Documentation' | 'Free Course' | 'Paid Course' | 'Certification' | 'Practice' | 'Book';
  description: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  duration: string;
  costCategory: 'Free' | 'Affordable' | 'Paid';
  url: string;
  bookmarked: boolean;
  completed: boolean;
}

export interface ProjectQualityReview {
  documentation: number;
  functionality: number;
  organization: number;
  complexity: number;
  usefulness: number;
  improvements: string[];
  disclaimer: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  problemStatement: string;
  objective: string;
  technologies: string[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  estimatedDuration: string;
  features: string[];
  milestones: { id: string; title: string; done: boolean }[];
  learningOutcomes: string[];
  status: 'Idea' | 'In Progress' | 'Completed';
  readmeDraft?: string;
  qualityReview?: ProjectQualityReview;
  githubRepoUrl?: string;
  showInPortfolio: boolean;
}

export type OpportunityType =
  | 'Hackathon'
  | 'Buildathon'
  | 'Ideathon'
  | 'Coding Competition'
  | 'Internship'
  | 'Apprenticeship'
  | 'Scholarship'
  | 'Fellowship'
  | 'Workshop'
  | 'Bootcamp'
  | 'Developer Event';

export type ApplicationStatus =
  | 'None'
  | 'Saved'
  | 'Planning to Apply'
  | 'Applied'
  | 'Shortlisted'
  | 'Interviewing'
  | 'Selected'
  | 'Rejected';

export interface OpportunityItem {
  id: string;
  name: string;
  organization: string;
  type: OpportunityType;
  description: string;
  eligibility: string;
  skillsRequired: string[];
  deadline: string;
  locationOrOnline: string;
  url: string;
  matchScore: number;
  whyMatches: string;
  missingRequirements: string[];
  costTier: 'Free' | 'Paid' | 'Stipend';
  beginnerFriendly: boolean;
  isSampleDemo: boolean;
  sourceLabel: string;
  trackerStatus: ApplicationStatus;
}

export interface InterviewQuestionEval {
  id: string;
  question: string;
  category: string;
  userAnswer: string;
  evaluation?: {
    technicalAccuracy: number;
    problemSolving: number;
    structure: number;
    clarity: number;
    improvements: string[];
    suggestedAnswer: string;
  };
}

export interface MockInterviewSession {
  id: string;
  targetCareer: string;
  jobRole: string;
  experienceLevel: string;
  interviewType: string;
  difficulty: string;
  questions: InterviewQuestionEval[];
  createdAt: string;
}

export interface AgentToolAction {
  id: string;
  name:
    | 'create_roadmap'
    | 'update_skill'
    | 'generate_daily_plan'
    | 'recommend_project'
    | 'search_opportunities'
    | 'update_milestone'
    | 'save_career_goal';
  args: Record<string, unknown>;
  status: 'proposed' | 'applied' | 'dismissed';
  summary: string;
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  agentUsed?: string;
  toolActions?: AgentToolAction[];
  timestamp: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: 'deadline' | 'task' | 'milestone' | 'opportunity' | 'system';
  read: boolean;
  createdAt: string;
}

export interface NotificationSettings {
  deadlines: boolean;
  dailyTasks: boolean;
  opportunities: boolean;
  roadmapUpdates: boolean;
}

export interface WeeklyStats {
  learningHours: number;
  completedTasks: number;
  projectsCompleted: number;
  skillsImproved: number;
  opportunitiesDiscovered: number;
  history: { day: string; hours: number; tasks: number }[];
}

export interface ProfessionalIdentity {
  resumeHeadline: string;
  resumeSummary: string;
  linkedinHeadline: string;
  linkedinAbout: string;
  lastResumeAnalysis?: {
    targetRole: string;
    matchedKeywords: string[];
    missingSkills: string[];
    recommendations: string[];
    analyzedAt: string;
  };
}

export interface StudentWorkspace {
  userId: string;
  isDemo: boolean;
  profile: StudentProfile;
  twin: CareerTwin;
  dailyTasks: DailyTask[];
  roadmap: RoadmapPhase[];
  roadmapPaused: boolean;
  discovery: CareerDiscoveryState;
  simulations: SimulationSession[];
  resources: LearningResource[];
  projects: ProjectItem[];
  opportunities: OpportunityItem[];
  interviews: MockInterviewSession[];
  agentMessages: AgentMessage[];
  notifications: NotificationItem[];
  notificationSettings: NotificationSettings;
  weeklyStats: WeeklyStats;
  identity: ProfessionalIdentity;
  updatedAt: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  isDemo: boolean;
}
