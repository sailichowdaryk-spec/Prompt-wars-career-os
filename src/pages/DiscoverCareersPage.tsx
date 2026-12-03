import React, { useState } from 'react';
import { ArrowRight, Check, Columns, Compass, HelpCircle } from 'lucide-react';
import { api } from '../services/api';
import type { CareerRecommendation, NavSection, StudentWorkspace } from '../types';

interface DiscoverCareersPageProps {
  workspace: StudentWorkspace;
  onUpdateWorkspace: (ws: StudentWorkspace) => Promise<void>;
  onNavigate: (section: NavSection) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const ASSESSMENT_QUESTIONS = [
  {
    id: 'enjoyed_work',
    label: 'Which activity naturally holds your focus longest?',
    options: [
      'Solving tricky puzzles and turning rough ideas into neat visual tools',
      'Designing clean layouts, stories, or interfaces people enjoy using',
      'Analyzing patterns in numbers, charts, or real-world experiments',
      'Organizing people, pitching ideas, and solving practical business bottlenecks',
    ],
  },
  {
    id: 'thinking_style',
    label: 'When facing an unfamiliar problem, what is your first instinct?',
    options: [
      'Break it into smaller logical steps and test one piece at a time',
      'Sketch out what the final experience should look and feel like',
      'Look for examples, data, or evidence to compare options',
      'Ask who is affected and brainstorm creative workarounds',
    ],
  },
  {
    id: 'team_preference',
    label: 'Which working environment sounds most energizing?',
    options: [
      'Quiet focus time first, then sharing demos with friends',
      'Collaborating closely in a studio or workshop setting',
      'Researching deep questions independently with structured milestones',
      'Fast-moving team discussions, customer feedback, and iteration',
    ],
  },
  {
    id: 'motivation',
    label: 'What outcome makes a project feel genuinely rewarding to you?',
    options: [
      'Making tools that help classmates or communities solve everyday problems',
      'Creating something visually polished and intuitive',
      'Uncovering a surprising insight hidden inside messy information',
      'Launching something from scratch that people actually adopt',
    ],
  },
];

export function DiscoverCareersPage({
  workspace,
  onUpdateWorkspace,
  onNavigate,
  onNotify,
}: DiscoverCareersPageProps) {
  const [answers, setAnswers] = useState<Record<string, string>>(
    workspace.discovery.answers || {}
  );
  const [discovering, setDiscovering] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [whatIfInput, setWhatIfInput] = useState('');
  const [whatIfLoading, setWhatIfLoading] = useState(false);
  const [settingGoal, setSettingGoal] = useState<string | null>(null);

  const handleRunAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    setDiscovering(true);
    try {
      const res = await api.runDiscovery(answers);
      await onUpdateWorkspace(res.workspace);
      onNotify('Generated personalized career recommendations and updated your Career Twin.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to analyze assessment.', 'error');
    } finally {
      setDiscovering(false);
    }
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev
    );
  };

  const handleSelectCareerGoal = async (rec: CareerRecommendation) => {
    setSettingGoal(rec.id);
    try {
      const res = await api.generateRoadmap(rec.title);
      await onUpdateWorkspace(res.workspace);
      onNotify(`Set "${rec.title}" as your active goal and updated your roadmap!`);
      onNavigate('roadmap');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update career goal.', 'error');
    } finally {
      setSettingGoal(null);
    }
  };

  const handleWhatIf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!whatIfInput.trim()) return;
    setWhatIfLoading(true);
    try {
      const res = await api.runWhatIf(whatIfInput.trim());
      await onUpdateWorkspace(res.workspace);
      setWhatIfInput('');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to run What-If analysis.', 'error');
    } finally {
      setWhatIfLoading(false);
    }
  };

  const comparedCareers = workspace.discovery.recommendations.filter((r) =>
    compareIds.includes(r.id)
  );

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-800/80 pb-6">
        <p className="text-xs font-medium text-blue-400">Exploratory Discovery Engine</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
          Discover Careers
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Explore directions based on your interests and preferences. Note: short assessments offer exploratory guidance rather than scientific aptitude measurement.
        </p>
      </div>

      {/* Assessment Form */}
      <form
        onSubmit={handleRunAssessment}
        className="rounded-xl border border-slate-800 bg-[#0D1322] p-6 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-white">
            Interest & Thinking Style Reflection
          </h2>
          {workspace.discovery.assessmentCompleted && (
            <span className="text-xs font-medium text-emerald-400">
              Completed · Update anytime to refresh matches
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {ASSESSMENT_QUESTIONS.map((q) => (
            <div key={q.id} className="space-y-2.5">
              <p className="text-xs font-medium text-slate-200">{q.label}</p>
              <div className="space-y-2">
                {q.options.map((opt) => {
                  const selected = answers[q.id] === opt;
                  return (
                    <button
                      type="button"
                      key={opt}
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                      className={`w-full rounded-lg border px-3 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                        selected
                          ? 'border-blue-500 bg-blue-600/15 text-white'
                          : 'border-slate-800 bg-[#070B14] text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end border-t border-slate-800 pt-4">
          <button
            type="submit"
            disabled={discovering}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer disabled:opacity-60"
          >
            <Compass className="h-4 w-4" />
            {discovering
              ? 'Generating Career Matches...'
              : workspace.discovery.assessmentCompleted
                ? 'Refresh AI Recommendations'
                : 'Generate Career Recommendations'}
          </button>
        </div>
      </form>

      {/* Recommendations */}
      {workspace.discovery.recommendations.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-white">
              Recommended Career & Exploration Paths
            </h2>
            <p className="text-xs text-slate-400">
              Select up to 3 careers to compare side by side ({compareIds.length}/3 selected)
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {workspace.discovery.recommendations.map((rec) => {
              const isCompared = compareIds.includes(rec.id);
              return (
                <div
                  key={rec.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0D1322] p-6"
                >
                  <div className="space-y-4">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-white">{rec.title}</h3>
                      <p className="mt-2 text-xs leading-relaxed text-slate-300">
                        {rec.description}
                      </p>
                    </div>

                    <div className="border-t border-slate-800/80 pt-3">
                      <p className="text-[11px] font-medium text-emerald-400">Why it matches you</p>
                      <p className="mt-1 text-xs text-slate-300">{rec.whyMatches}</p>
                    </div>

                    <div className="space-y-2 text-xs text-slate-400">
                      <p>
                        <span className="font-medium text-slate-200">Required skills: </span>
                        {rec.requiredSkills.join(', ')}
                      </p>
                      <p>
                        <span className="font-medium text-slate-200">Recommended subjects: </span>
                        {rec.recommendedSubjects.join(', ')}
                      </p>
                      <p>
                        <span className="font-medium text-slate-200">Pathways: </span>
                        {rec.educationalPathways.join(' · ')}
                      </p>
                      <p>
                        <span className="font-medium text-slate-200">Starter projects: </span>
                        {rec.potentialProjects.join(', ')}
                      </p>
                      <p>
                        <span className="font-medium text-slate-200">Alternative options: </span>
                        {rec.alternativePathways.join(', ')}
                      </p>
                      <p>
                        <span className="font-medium text-amber-400">Realistic challenges: </span>
                        {rec.challenges}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center gap-2 border-t border-slate-800 pt-4">
                    <button
                      type="button"
                      onClick={() => toggleCompare(rec.id)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer ${
                        isCompared
                          ? 'border-blue-500 bg-blue-600/20 text-blue-300'
                          : 'border-slate-700 text-slate-300 hover:text-white'
                      }`}
                    >
                      <Columns className="h-3.5 w-3.5" />
                      {isCompared ? 'Selected' : 'Compare'}
                    </button>
                    <button
                      type="button"
                      disabled={settingGoal === rec.id}
                      onClick={() => handleSelectCareerGoal(rec)}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer disabled:opacity-50"
                    >
                      {settingGoal === rec.id ? 'Updating Roadmap...' : 'Build Roadmap'}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Side-by-Side Comparison */}
      {comparedCareers.length >= 2 && (
        <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-6 overflow-x-auto">
          <h2 className="font-display text-lg font-semibold text-white">
            Side-by-Side Career Comparison
          </h2>
          <table className="mt-4 w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2 pr-4 font-medium">Dimension</th>
                {comparedCareers.map((c) => (
                  <th key={c.id} className="py-2 pr-4 font-semibold text-white">
                    {c.title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-300">
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-400">Core Skills</td>
                {comparedCareers.map((c) => (
                  <td key={c.id} className="py-3 pr-4">
                    {c.requiredSkills.join(', ')}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-400">Subjects</td>
                {comparedCareers.map((c) => (
                  <td key={c.id} className="py-3 pr-4">
                    {c.recommendedSubjects.join(', ')}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-400">Opportunities</td>
                {comparedCareers.map((c) => (
                  <td key={c.id} className="py-3 pr-4">
                    {c.careerOpportunities.join(', ')}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-400">Challenges</td>
                {comparedCareers.map((c) => (
                  <td key={c.id} className="py-3 pr-4 text-amber-300/90">
                    {c.challenges}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* What-If Career Planner */}
      <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <HelpCircle className="h-4 w-4 text-purple-400" />
          What-If Career Planner
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Test hypothetical pivots—e.g. &ldquo;What if I choose computer science instead of commerce?&rdquo; or &ldquo;What if I learn design instead of programming?&rdquo;
        </p>

        <form onSubmit={handleWhatIf} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            value={whatIfInput}
            onChange={(e) => setWhatIfInput(e.target.value)}
            placeholder="Ask a What-if scenario question..."
            className="flex-1 rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={whatIfLoading}
            className="rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-500 cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {whatIfLoading ? 'Analyzing...' : 'Simulate What-If'}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap gap-2">
          {[
            'What if I learn UI/UX design instead of programming?',
            'What if I choose Computer Science instead of Commerce?',
            'What if I pivot from engineering to product management?',
          ].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setWhatIfInput(preset)}
              className="rounded-md border border-slate-800 bg-[#070B14] px-2.5 py-1 text-[11px] text-slate-400 hover:border-slate-600 hover:text-slate-200 cursor-pointer"
            >
              {preset}
            </button>
          ))}
        </div>

        {workspace.discovery.whatIfHistory.length > 0 && (
          <div className="mt-6 space-y-4 border-t border-slate-800 pt-5">
            {workspace.discovery.whatIfHistory.map((wi) => (
              <div key={wi.id} className="rounded-lg border border-slate-800 bg-[#070B14] p-4">
                <p className="text-xs font-semibold text-purple-300">{wi.question}</p>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">{wi.analysis}</p>
                <ul className="mt-3 space-y-1 text-xs text-emerald-300">
                  {wi.roadmapImpact.map((imp, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{imp}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
