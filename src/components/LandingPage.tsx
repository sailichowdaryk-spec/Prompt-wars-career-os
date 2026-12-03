import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Compass,
  Layers,
  Map,
  MessageSquare,
  Rocket,
  ShieldCheck,
  Target,
} from 'lucide-react';

interface LandingPageProps {
  onStartJourney: () => void;
  onStartDemo: () => void;
  demoLoading: boolean;
}

const JOURNEY_STEPS = [
  { step: '01', title: 'Career Confusion', detail: 'Start even if you have zero clarity—no forced major selection.' },
  { step: '02', title: 'Career Discovery', detail: 'Explore interests, try mini simulations, and test "What-if" paths.' },
  { step: '03', title: 'Skill Development', detail: 'Track estimated skill gaps and study with free & affordable plans.' },
  { step: '04', title: 'Project Building', detail: 'Turn concepts into real portfolio projects with AI mentoring.' },
  { step: '05', title: 'Opportunity Discovery', detail: 'Match with age-appropriate competitions, fellowships, and internships.' },
  { step: '06', title: 'Career Readiness', detail: 'Practice interviews and build truthful resumes from real work.' },
];

const FAQS = [
  {
    q: 'Do I need to know my career goal before signing up?',
    a: 'No. FUTURIX includes an explicit "I don\'t know what career I want yet" path during onboarding. You can explore multiple fields through interactive simulations and What-if comparisons before committing to a roadmap.',
  },
  {
    q: 'How is FUTURIX different from a job board or standard AI chat?',
    a: 'Job boards list openings without guiding preparation, and standard chats forget who you are after each session. FUTURIX maintains an evolving Career Twin of your skills, projects, and milestones—so every roadmap, daily task, and recommendation stays connected.',
  },
  {
    q: 'Does it work for high school students or learners on a free budget?',
    a: 'Yes. Setting a low or free-only budget prioritizes free courses, official documentation, and open-source tools. Age-aware filtering ensures younger students only see age-appropriate Olympiads, youth buildathons, and learning programs.',
  },
  {
    q: 'Can FUTURIX guarantee jobs or placements?',
    a: 'No platform can honestly guarantee a job. FUTURIX focuses on measurable clarity, consistent daily study habits, real portfolio projects, and verified preparation.',
  },
];

export function LandingPage({ onStartJourney, onStartDemo, demoLoading }: LandingPageProps) {
  const [previewTab, setPreviewTab] = useState<'overview' | 'twin' | 'agent'>('overview');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [twinImgFailed, setTwinImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#070B14]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            FUTURIX
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a
              href="#how-it-works"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#career-twin"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Career Twin
            </a>
            <a
              href="#career-agent"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Career Agent
            </a>
            <a
              href="#faq"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              FAQ
            </a>
          </nav>

          <div className="shrink-0">
            <button
              onClick={onStartJourney}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Start Your Career Journey
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="mx-auto max-w-7xl px-6 pt-16 pb-20 lg:pt-24 lg:pb-24">
          <div className="grid grid-cols-1 items-stretch gap-12 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-sm font-medium text-blue-400">
                Build the future you imagine.
              </p>
              <h1
                className="mt-4 font-display font-bold tracking-tight text-white text-balance"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.6rem)', lineHeight: 1.08 }}
              >
                Your future doesn&apos;t need to be a guessing game.
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Meet your personal AI Career Companion. Discover your potential, build your skills,
                find opportunities and turn your ambitions into action.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  onClick={onStartJourney}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Start Your Career Journey
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/60 px-5 py-3 text-sm font-medium text-slate-200 hover:border-slate-500 hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Explore How It Works
                </a>
              </div>

              <div className="mt-8 border-t border-slate-800/80 pt-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-200">
                      Want to explore a populated student journey first?
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Open Ananya&apos;s interactive Demo Mode (Age 15 · Class 10 Graduate · Undecided · 1 hr/day)
                    </p>
                  </div>
                  <button
                    onClick={onStartDemo}
                    disabled={demoLoading}
                    className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    {demoLoading ? 'Loading Demo...' : "Launch Ananya's Demo"}
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[320px] overflow-hidden rounded-xl border border-slate-800 bg-[#0D1322]">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_career_compass_1796315470663.jpg"
                    alt="Minimalist evening study workspace illustrating focused career planning"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full min-h-[320px] flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-[#0D1322] to-blue-950/30 p-8 text-center">
                    <Compass className="h-12 w-12 text-blue-400" />
                    <p className="mt-3 font-display text-lg font-semibold text-slate-200">
                      FUTURIX Workspace
                    </p>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#070B14] via-[#070B14]/80 to-transparent p-6">
                  <div className="grid grid-cols-3 gap-4 border-t border-slate-800/80 pt-4 text-left">
                    <div>
                      <p className="text-xs text-slate-400">Workspace Modules</p>
                      <p className="mt-1 font-mono text-lg font-semibold text-white tabular-nums">11</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Specialist Agents</p>
                      <p className="mt-1 font-mono text-lg font-semibold text-blue-400 tabular-nums">6</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Roadmap Phases</p>
                      <p className="mt-1 font-mono text-lg font-semibold text-emerald-400 tabular-nums">8</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Dashboard Preview */}
        <section className="border-t border-slate-800/80 bg-[#0A0F1C] py-20">
          <div className="mx-auto max-w-7xl px-6">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl text-balance">
                  One connected operating system for every stage of growth
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-slate-400">
                  Switch views below to preview how your Dashboard, Career Twin, and AI Career Agent share context.
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#070B14] p-1 self-start">
                {(
                  [
                    { id: 'overview', label: 'Dashboard Overview' },
                    { id: 'twin', label: 'Career Twin' },
                    { id: 'agent', label: 'Career Agent' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setPreviewTab(tab.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      previewTab === tab.id
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8 rounded-xl border border-slate-800 bg-[#0D1322] p-6 sm:p-8">
              {previewTab === 'overview' && (
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                  <div className="space-y-6 lg:col-span-7">
                    <div>
                      <p className="text-xs text-slate-400">
                        Active Track · Class 11 Entry · 1 hr/day · Low / Free Budget
                      </p>
                      <h3 className="mt-1 font-display text-xl font-semibold text-white">
                        Today&apos;s Career GPS Plan
                      </h3>
                    </div>
                    <div className="divide-y divide-slate-800/80 border-y border-slate-800/80">
                      {[
                        { title: 'Practice 3 Python loop & function exercises', time: '20 min', done: true },
                        { title: 'Watch free lesson on lists & dictionaries', time: '15 min', done: false },
                        { title: 'Sketch wireframe for Math Quiz tool', time: '15 min', done: false },
                        { title: 'Explore Indian Computing Olympiad sample problem', time: '10 min', done: false },
                      ].map((t, idx) => (
                        <div key={idx} className="flex items-center justify-between py-3 text-sm">
                          <span className={t.done ? 'text-slate-500 line-through' : 'text-slate-200'}>
                            {t.title}
                          </span>
                          <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0 ml-4">
                            {t.time}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-5 lg:col-span-5 lg:border-l lg:border-slate-800/80 lg:pl-8">
                    <p className="text-xs font-medium text-slate-400">Estimated Readiness Snapshot</p>
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono text-4xl font-semibold text-white tabular-nums">34%</span>
                      <span className="text-xs text-emerald-400">+8% after Debugging Simulation</span>
                    </div>
                    <div className="space-y-3 pt-2">
                      {[
                        { name: 'Mathematical Logic', pct: 72 },
                        { name: 'Algorithmic Thinking', pct: 45 },
                        { name: 'Python Fundamentals', pct: 38 },
                      ].map((s) => (
                        <div key={s.name}>
                          <div className="flex justify-between text-xs text-slate-300">
                            <span>{s.name}</span>
                            <span className="font-mono tabular-nums">{s.pct}%</span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-800">
                            <div
                              className="h-1.5 rounded-full bg-blue-500"
                              style={{ width: `${s.pct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {previewTab === 'twin' && (
                <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
                  <div>
                    <p className="text-xs text-slate-400">Career Identity</p>
                    <p className="mt-2 text-sm leading-relaxed text-slate-200">
                      Analytical Class 10 graduate combining mathematical reasoning with creative visual sketching. Learning 1 hr/day using free resources.
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Top Exploratory Matches</p>
                    <ul className="mt-2 space-y-2 text-sm text-slate-200">
                      <li className="flex justify-between">
                        <span>Computational & AI Foundations</span>
                        <span className="font-mono text-blue-400 tabular-nums">86%</span>
                      </li>
                      <li className="flex justify-between">
                        <span>Product & UI/UX Design</span>
                        <span className="font-mono text-indigo-400 tabular-nums">79%</span>
                      </li>
                      <li className="flex justify-between">
                        <span>Data Storytelling & Analytics</span>
                        <span className="font-mono text-emerald-400 tabular-nums">76%</span>
                      </li>
                    </ul>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Recent Twin Evolution</p>
                    <ul className="mt-2 space-y-2 text-xs text-slate-300">
                      <li>4 days ago · Finished Software Debugging Simulation (+10 Algorithmic Thinking)</li>
                      <li>9 days ago · Completed Discovery Assessment (3 paths mapped)</li>
                    </ul>
                  </div>
                </div>
              )}

              {previewTab === 'agent' && (
                <div className="space-y-4">
                  <div className="rounded-lg border border-slate-800 bg-[#070B14] p-4">
                    <p className="text-xs text-slate-400">Student</p>
                    <p className="mt-1 text-sm text-slate-100">
                      &ldquo;I want to become an AI engineer. I know basic Python, but I have never built a project.&rdquo;
                    </p>
                  </div>
                  <div className="rounded-lg border border-blue-500/30 bg-blue-950/20 p-4">
                    <p className="text-xs text-blue-400">Central Career Orchestrator · Proposal Ready</p>
                    <p className="mt-2 text-sm leading-relaxed text-slate-200">
                      I&apos;ve reviewed your Career Twin. You already have a foundation in Python. Next priorities: (1) strengthen Python functions, (2) practice core math for ML, (3) explore NumPy/Pandas, and (4) build a beginner prediction project. Would you like me to generate your 8-phase roadmap and add your first project?
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* How FUTURIX Works */}
        <section id="how-it-works" className="mx-auto max-w-7xl px-6 py-20">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl text-balance">
              From career confusion to career readiness in six connected stages
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Every action you take—completing a simulation, finishing a project milestone, or practicing an interview—automatically updates your Career Twin and adjusts what comes next.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {JOURNEY_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-slate-800/90 bg-[#0D1322] p-6 transition-colors hover:border-slate-700"
              >
                <span className="font-mono text-xs font-semibold text-blue-400">{item.step}.</span>
                <h3 className="mt-2 font-display text-lg font-semibold text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Career Twin Concept & Asymmetric Bento */}
        <section id="career-twin" className="border-t border-slate-800/80 bg-[#0A0F1C] py-20">
          <div className="mx-auto max-w-7xl px-6">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0D1322]">
                  {!twinImgFailed ? (
                    <img
                      src="/src/assets/images/feature_career_twin_1796315470048.jpg"
                      alt="Geometric glass and titanium nodes representing an evolving digital Career Twin"
                      referrerPolicy="no-referrer"
                      onError={() => setTwinImgFailed(true)}
                      className="aspect-[4/3] w-full object-cover"
                    />
                  ) : (
                    <div className="flex aspect-[4/3] items-center justify-center bg-slate-900">
                      <Layers className="h-12 w-12 text-indigo-400" />
                    </div>
                  )}
                </div>
              </div>

              <div className="lg:col-span-7">
                <p className="text-xs font-medium text-indigo-400">Core Architecture</p>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl text-balance">
                  Your AI Career Twin evolves with every skill and project
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-slate-300">
                  Unlike static profiles or one-off quizzes, your Career Twin maintains a structured, persistent model of your strengths, skill gaps, simulation performance, completed projects, and changing aspirations.
                </p>

                <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 border-t border-slate-800 pt-6">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-white">
                      <Target className="h-4 w-4 text-blue-400" />
                      Evidence-Linked Skill Radar
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                      Estimated proficiency scores track where you stand today versus your target role, always showing the evidence behind each score.
                    </p>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-white">
                      <Map className="h-4 w-4 text-emerald-400" />
                      Adaptive 8-Phase Roadmaps
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                      Change goals or try a &ldquo;What-if&rdquo; pivot anytime—your short, medium, and long-term milestones adapt to your budget and daily hours.
                    </p>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-white">
                      <Rocket className="h-4 w-4 text-purple-400" />
                      Hands-On Career Simulator
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                      Test Software Engineering, Data Science, UI/UX Design, Entrepreneurship, and Marketing through 10-minute challenges before committing.
                    </p>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-white">
                      <ShieldCheck className="h-4 w-4 text-amber-400" />
                      Opportunity Safety Checker
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                      Paste suspicious internship or course listings to check for upfront fee red flags and get verification steps before applying.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* AI Career Agent Architecture */}
        <section id="career-agent" className="mx-auto max-w-7xl px-6 py-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-blue-400">Multi-Agent Orchestrator</p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl text-balance">
                An AI Career Agent that takes real action with your approval
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-300">
                Powered by Google Gemini function calling, the Central Orchestrator coordinates specialist Discovery, Learning, Project Mentor, Opportunity, and Identity agents. It proposes concrete roadmap, skill, and project updates—and asks your permission before writing changes.
              </p>
              <button
                onClick={onStartDemo}
                disabled={demoLoading}
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <MessageSquare className="h-4 w-4 text-blue-400" />
                {demoLoading ? 'Opening Demo...' : 'Test Agent in Demo Mode'}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
              {[
                { name: 'Career Discovery Agent', desc: 'Evaluates interests, runs What-if comparisons, and proposes new goal targets.' },
                { name: 'Learning Agent', desc: 'Identifies skill gaps, generates daily plans, and recommends free/affordable courses.' },
                { name: 'Project Mentor Agent', desc: 'Breaks projects into milestones, drafts READMEs, and helps debug code.' },
                { name: 'Opportunity & Identity Agents', desc: 'Searches web-grounded competitions, checks listing safety, and grounds resumes in real work.' },
              ].map((ag) => (
                <div key={ag.name} className="rounded-xl border border-slate-800 bg-[#0D1322] p-5">
                  <h3 className="font-display text-base font-semibold text-white">{ag.name}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">{ag.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Illustrative Student Journeys */}
        <section className="border-t border-slate-800/80 bg-[#0A0F1C] py-20">
          <div className="mx-auto max-w-7xl px-6">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-white">
                  Illustrative Student Journeys
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Illustrative scenarios showing how FUTURIX adapts to different student constraints.
                </p>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {[
                {
                  name: 'Ananya · Age 15 (Class 10 Graduate, India)',
                  before: 'Unsure between math, computing, and visual design with only 1 hour/day and a free-resource budget.',
                  outcome: 'Used Career Simulator and ZCO prep plan to build her first Python math puzzle tool while keeping Class 11 options open.',
                },
                {
                  name: 'Rohan · 2nd Year Commerce Student',
                  before: 'Wanted to pivot into Data Analytics without paying for expensive bootcamps.',
                  outcome: 'Used Affordable Path Finder and SQL/Spreadsheet projects to build a verified public portfolio.',
                },
                {
                  name: 'Maya · Final-Year CS Undergraduate',
                  before: 'Struggled to articulate project trade-offs during technical and behavioral interviews.',
                  outcome: 'Completed structured Mock Interviews and aligned her Resume Analyzer keywords with entry-level roles.',
                },
              ].map((story) => (
                <div key={story.name} className="rounded-xl border border-slate-800 bg-[#0D1322] p-6">
                  <p className="font-display text-sm font-semibold text-white">{story.name}</p>
                  <p className="mt-3 text-xs leading-relaxed text-slate-400">
                    <span className="font-medium text-slate-300">Starting point: </span>
                    {story.before}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    <span className="font-medium text-emerald-400">With FUTURIX: </span>
                    {story.outcome}
                  </p>
                  <p className="mt-4 text-[11px] text-slate-500">Illustrative example persona</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto max-w-4xl px-6 py-20">
          <h2 className="font-display text-2xl font-bold tracking-tight text-white text-center">
            Frequently Asked Questions
          </h2>
          <div className="mt-8 divide-y divide-slate-800 border-y border-slate-800">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className="py-4">
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between text-left font-medium text-slate-100 hover:text-white cursor-pointer"
                  >
                    <span className="text-sm sm:text-base pr-4">{item.q}</span>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                    )}
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-sm leading-relaxed text-slate-400">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-800/80 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 sm:flex-row">
          <p className="font-display text-sm font-semibold text-white">FUTURIX</p>
          <p className="text-xs text-slate-500">
            Personal AI Career Companion · Built for clarity, skill mastery, and real student action.
          </p>
          <button
            onClick={onStartJourney}
            className="text-xs font-medium text-blue-400 hover:text-blue-300 cursor-pointer"
          >
            Sign In / Create Account
          </button>
        </div>
      </footer>
    </div>
  );
}
