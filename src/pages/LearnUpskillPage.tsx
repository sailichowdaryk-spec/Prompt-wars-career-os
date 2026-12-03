import React, { useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  Search,
  Send,
} from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { MarkdownText } from '../components/MarkdownText';
import { api } from '../services/api';
import type { StudentWorkspace } from '../types';

interface LearnUpskillPageProps {
  workspace: StudentWorkspace;
  onUpdateWorkspace: (ws: StudentWorkspace) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

function safeHref(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '#';
  } catch {
    return '#';
  }
}

const AFFORDABLE_PATHWAYS = [
  {
    name: 'Open-Source & Self-Guided Foundation',
    cost: 'Free ($0)',
    duration: '3–6 months (1 hr/day)',
    prerequisites: 'Basic computer literacy & internet access',
    outcomes: 'Strong programming fundamentals, 2–3 portfolio projects, GitHub fluency',
    careers: 'Software Foundations, Web Dev, Open-Source Fellowships',
  },
  {
    name: 'Free Audit + Community Competitions',
    cost: 'Free ($0) · Optional exam fee',
    duration: '4–8 months',
    prerequisites: 'High school math & beginner coding',
    outcomes: 'Verified algorithmic thinking, Olympiad/Hackathon experience',
    careers: 'CS / AI Degree Prep, Data Analytics, Competitive Programming',
  },
  {
    name: 'Low-Cost Specialization Certificates',
    cost: '$15–$49 / month (Financial Aid available)',
    duration: '2–4 months',
    prerequisites: 'Introductory programming or spreadsheet basics',
    outcomes: 'Guided capstone project + structured credential',
    careers: 'Junior Data Analyst, UI/UX Designer, Cloud Associate',
  },
];

export function LearnUpskillPage({
  workspace,
  onUpdateWorkspace,
  onNotify,
}: LearnUpskillPageProps) {
  const [tab, setTab] = useState<'radar' | 'resources' | 'affordable' | 'mentor'>('radar');
  const [costFilter, setCostFilter] = useState<'All' | 'Free' | 'Affordable' | 'Paid'>('All');
  const [topicQuery, setTopicQuery] = useState('');
  const [loadingResources, setLoadingResources] = useState(false);

  const [mentorInput, setMentorInput] = useState('');
  const [mentorHistory, setMentorHistory] = useState<{ role: 'user' | 'assistant'; text: string }[]>(
    [
      {
        role: 'assistant',
        text: `Hi ${workspace.profile.name}! Ask me any concept you're learning right now—I'll explain it at your current level with simple examples.`,
      },
    ]
  );
  const [mentorLoading, setMentorLoading] = useState(false);

  const radarData = workspace.twin.skills.map((s) => ({
    skill: s.name.length > 16 ? `${s.name.slice(0, 14)}…` : s.name,
    current: s.currentLevel,
    target: s.targetLevel,
  }));

  const handleRecommendResources = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingResources(true);
    try {
      const res = await api.recommendResources(topicQuery.trim() || workspace.profile.targetCareerGoal);
      await onUpdateWorkspace(res.workspace);
      setTopicQuery('');
      onNotify('Added recommended learning resources tailored to your budget.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to fetch resources.', 'error');
    } finally {
      setLoadingResources(false);
    }
  };

  const toggleBookmark = async (id: string) => {
    const next = workspace.resources.map((r) =>
      r.id === id ? { ...r, bookmarked: !r.bookmarked } : r
    );
    await onUpdateWorkspace({ ...workspace, resources: next });
  };

  const toggleCompleted = async (id: string) => {
    const target = workspace.resources.find((r) => r.id === id);
    if (!target) return;
    const nowDone = !target.completed;
    const nextResources = workspace.resources.map((r) =>
      r.id === id ? { ...r, completed: nowDone } : r
    );
    const today = new Date().toISOString().slice(0, 10);
    const nextHistory = nowDone
      ? [
          { id: `lh-${Date.now()}`, title: target.title, platform: target.platform, completedAt: today },
          ...workspace.twin.learningHistory,
        ]
      : workspace.twin.learningHistory;

    const nextSkills = workspace.twin.skills.map((sk, idx) =>
      idx === 0 && nowDone ? { ...sk, currentLevel: Math.min(100, sk.currentLevel + 4) } : sk
    );

    await onUpdateWorkspace({
      ...workspace,
      resources: nextResources,
      twin: {
        ...workspace.twin,
        learningHistory: nextHistory,
        skills: nextSkills,
        evolutionLog: nowDone
          ? [
              {
                id: `ev-res-${Date.now()}`,
                date: today,
                event: `Completed "${target.title}"`,
                domain: 'Learning',
                deltaSummary: 'Logged completed course in Career Twin.',
                readinessAfter: workspace.twin.readinessScore,
              },
              ...workspace.twin.evolutionLog,
            ]
          : workspace.twin.evolutionLog,
      },
    });
  };

  const handleAskMentor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mentorInput.trim()) return;
    const q = mentorInput.trim();
    const updatedHistory = [...mentorHistory, { role: 'user' as const, text: q }];
    setMentorHistory(updatedHistory);
    setMentorInput('');
    setMentorLoading(true);
    try {
      const res = await api.askDoubtMentor(q, updatedHistory);
      setMentorHistory([...updatedHistory, { role: 'assistant', text: res.answer }]);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Doubt Mentor error.', 'error');
    } finally {
      setMentorLoading(false);
    }
  };

  const filteredResources =
    costFilter === 'All'
      ? workspace.resources
      : workspace.resources.filter((r) => r.costCategory === costFilter);

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800/80 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-blue-400">Skill Gap & Resource Center</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            Learn & Upskill
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Prioritizes free and affordable resources matched to your skill gaps and daily schedule.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-lg border border-slate-800 bg-[#0D1322] p-1 self-start">
          {(
            [
              { id: 'radar', label: 'Skill Gap Radar' },
              { id: 'resources', label: 'Learning Resources' },
              { id: 'affordable', label: 'Affordable Paths' },
              { id: 'mentor', label: 'AI Doubt Mentor' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === t.id ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'radar' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-6 lg:col-span-5">
            <h2 className="font-display text-lg font-semibold text-white">
              Skill Gap Radar (Estimated)
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Current estimated proficiency vs target level for {workspace.profile.targetCareerGoal}.
            </p>
            {radarData.length >= 3 ? (
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="#1E293B" />
                    <PolarAngleAxis dataKey="skill" stroke="#94A3B8" fontSize={11} />
                    <PolarRadiusAxis domain={[0, 100]} stroke="#475569" fontSize={10} />
                    <Radar
                      name="Current (Est.)"
                      dataKey="current"
                      stroke="#3B82F6"
                      fill="#3B82F6"
                      fillOpacity={0.35}
                    />
                    <Radar
                      name="Target"
                      dataKey="target"
                      stroke="#10B981"
                      fill="#10B981"
                      fillOpacity={0.12}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#070B14',
                        borderColor: '#1E293B',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="mt-6 text-xs text-slate-400">
                Add at least 3 skills in Career Twin to visualize the radar.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-6 lg:col-span-7 overflow-x-auto">
            <h2 className="font-display text-lg font-semibold text-white">
              Skill Gap Breakdown
            </h2>
            <table className="mt-4 w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-3 font-medium">Skill</th>
                  <th className="py-2 pr-3 font-medium text-right">Current (Est.)</th>
                  <th className="py-2 pr-3 font-medium text-right">Target</th>
                  <th className="py-2 pr-3 font-medium">Importance</th>
                  <th className="py-2 font-medium">Priority</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {workspace.twin.skills.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-800/20">
                    <td className="py-3 pr-3">
                      <p className="font-medium text-white">{s.name}</p>
                      <p className="text-[11px] text-slate-500">{s.evidenceSource}</p>
                    </td>
                    <td className="py-3 pr-3 text-right font-mono text-blue-400 tabular-nums">
                      {s.currentLevel}%
                    </td>
                    <td className="py-3 pr-3 text-right font-mono text-emerald-400 tabular-nums">
                      {s.targetLevel}%
                    </td>
                    <td className="py-3 pr-3 text-slate-300">{s.importance}</td>
                    <td className="py-3">
                      <span
                        className={
                          s.priority === 'High'
                            ? 'text-amber-400 font-medium'
                            : 'text-slate-400'
                        }
                      >
                        {s.priority}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'resources' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-5 space-y-4">
            <form onSubmit={handleRecommendResources} className="flex flex-col gap-3 sm:flex-row">
              <input
                value={topicQuery}
                onChange={(e) => setTopicQuery(e.target.value)}
                placeholder="Ask AI for free/affordable resources on a topic (e.g., Python Lists, Figma UI, SQL)..."
                className="flex-1 rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white placeholder-slate-500"
              />
              <button
                type="submit"
                disabled={loadingResources}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Search className="h-3.5 w-3.5" />
                {loadingResources ? 'Finding Resources...' : 'Find Resources'}
              </button>
            </form>

            <div className="flex flex-wrap gap-1.5">
              {(['All', 'Free', 'Affordable', 'Paid'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCostFilter(c)}
                  className={`rounded-md px-3 py-1 text-xs font-medium cursor-pointer ${
                    costFilter === c
                      ? 'bg-blue-600 text-white'
                      : 'bg-[#070B14] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredResources.map((res) => (
              <div
                key={res.id}
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0D1322] p-5"
              >
                <div>
                  <p className="text-[11px] text-slate-400">
                    {res.platform} · {res.type} · {res.difficulty} · {res.duration} ·{' '}
                    <span className="text-emerald-400 font-medium">{res.costCategory}</span>
                  </p>
                  <h3 className="mt-1.5 font-display text-base font-semibold text-white">
                    {res.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    {res.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => toggleBookmark(res.id)}
                      className={`inline-flex items-center gap-1 text-xs cursor-pointer ${
                        res.bookmarked ? 'text-blue-400' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                      {res.bookmarked ? 'Saved' : 'Save'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCompleted(res.id)}
                      className={`inline-flex items-center gap-1 text-xs cursor-pointer ${
                        res.completed ? 'text-emerald-400' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {res.completed ? 'Completed' : 'Mark Complete'}
                    </button>
                  </div>

                  <a
                    href={safeHref(res.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300"
                  >
                    Open
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'affordable' && (
        <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Affordable Career Path Finder
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Configured for your current budget preference: <span className="text-emerald-400 font-medium">{workspace.profile.budgetTier}</span>. Compare pathways by cost, time, prerequisites, and outcomes.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Pathway</th>
                  <th className="py-2.5 pr-4 font-medium">Cost</th>
                  <th className="py-2.5 pr-4 font-medium">Duration</th>
                  <th className="py-2.5 pr-4 font-medium">Prerequisites</th>
                  <th className="py-2.5 pr-4 font-medium">Outcomes</th>
                  <th className="py-2.5 font-medium">Career Options</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-slate-300">
                {AFFORDABLE_PATHWAYS.map((pw) => (
                  <tr key={pw.name}>
                    <td className="py-4 pr-4 font-semibold text-white">{pw.name}</td>
                    <td className="py-4 pr-4 font-mono text-emerald-400">{pw.cost}</td>
                    <td className="py-4 pr-4 tabular-nums">{pw.duration}</td>
                    <td className="py-4 pr-4 text-slate-400">{pw.prerequisites}</td>
                    <td className="py-4 pr-4">{pw.outcomes}</td>
                    <td className="py-4 text-blue-300">{pw.careers}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'mentor' && (
        <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-blue-400" />
            <h2 className="font-display text-lg font-semibold text-white">AI Doubt Mentor</h2>
          </div>

          <div className="max-h-[420px] space-y-4 overflow-y-auto rounded-lg border border-slate-800 bg-[#070B14] p-4">
            {mentorHistory.map((m, idx) => (
              <div
                key={idx}
                className={`rounded-lg p-3.5 ${
                  m.role === 'user'
                    ? 'ml-auto max-w-xl bg-blue-600/20 border border-blue-500/30 text-slate-100'
                    : 'max-w-2xl bg-[#0D1322] border border-slate-800'
                }`}
              >
                <p className="mb-1 text-[11px] font-medium text-slate-400">
                  {m.role === 'user' ? workspace.profile.name : 'Doubt Mentor'}
                </p>
                <MarkdownText content={m.text} />
              </div>
            ))}
            {mentorLoading && (
              <p className="text-xs text-slate-400">Explaining step-by-step...</p>
            )}
          </div>

          <form onSubmit={handleAskMentor} className="flex gap-2">
            <input
              value={mentorInput}
              onChange={(e) => setMentorInput(e.target.value)}
              placeholder="Ask any doubt (e.g., How do Python dictionaries work? What is Big-O?)"
              className="flex-1 rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white"
            />
            <button
              type="submit"
              disabled={mentorLoading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              Ask
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
