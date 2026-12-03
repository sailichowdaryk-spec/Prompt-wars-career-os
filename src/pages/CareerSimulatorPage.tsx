import React, { useState } from 'react';
import { Code2, Database, Layout, Megaphone, Play, Rocket, ThumbsDown, ThumbsUp } from 'lucide-react';
import { MarkdownText } from '../components/MarkdownText';
import { api } from '../services/api';
import type { StudentWorkspace } from '../types';

interface CareerSimulatorPageProps {
  workspace: StudentWorkspace;
  onUpdateWorkspace: (ws: StudentWorkspace) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const ROLES = [
  { id: 'Software Engineer', label: 'Software Engineer', desc: 'Debug logic, functions, and edge cases', icon: Code2 },
  { id: 'Data Scientist', label: 'Data Scientist', desc: 'Analyze mini datasets & spot patterns', icon: Database },
  { id: 'UI/UX Designer', label: 'UI/UX Designer', desc: 'Critique & improve cluttered layouts', icon: Layout },
  { id: 'Entrepreneur', label: 'Entrepreneur', desc: 'Allocate limited startup budget & strategy', icon: Rocket },
  { id: 'Digital Marketer', label: 'Digital Marketer', desc: 'Design audience & campaign angles', icon: Megaphone },
];

export function CareerSimulatorPage({
  workspace,
  onUpdateWorkspace,
  onNotify,
}: CareerSimulatorPageProps) {
  const [selectedRole, setSelectedRole] = useState('Software Engineer');
  const [activeChallenge, setActiveChallenge] = useState<{
    careerRole: string;
    title: string;
    challengePrompt: string;
    hints: string[];
  } | null>(null);
  const [submission, setSubmission] = useState('');
  const [loadingChallenge, setLoadingChallenge] = useState(false);
  const [evaluating, setEvaluating] = useState(false);

  const handleStartSimulation = async (role: string) => {
    setSelectedRole(role);
    setLoadingChallenge(true);
    setActiveChallenge(null);
    setSubmission('');
    try {
      const res = await api.generateSimulation(role);
      setActiveChallenge({ careerRole: role, ...res.challenge });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load challenge.', 'error');
    } finally {
      setLoadingChallenge(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChallenge || !submission.trim()) return;
    setEvaluating(true);
    try {
      const res = await api.evaluateSimulation({
        careerRole: activeChallenge.careerRole,
        title: activeChallenge.title,
        challengePrompt: activeChallenge.challengePrompt,
        userSubmission: submission.trim(),
      });
      await onUpdateWorkspace(res.workspace);
      setActiveChallenge(null);
      setSubmission('');
      onNotify('Simulation evaluated and recorded in your Career Twin!');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to evaluate simulation.', 'error');
    } finally {
      setEvaluating(false);
    }
  };

  const setEnjoyment = async (simId: string, enjoyed: boolean) => {
    const nextSims = workspace.simulations.map((s) =>
      s.id === simId ? { ...s, enjoyed } : s
    );
    await onUpdateWorkspace({ ...workspace, simulations: nextSims });
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-800/80 pb-6">
        <p className="text-xs font-medium text-purple-400">Experience Before Committing</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
          Career Simulator
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Test real day-to-day problem solving across different roles through 10-minute practical challenges.
        </p>
      </div>

      {/* Role Picker */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {ROLES.map((r) => {
          const Icon = r.icon;
          const isSelected = selectedRole === r.id;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => handleStartSimulation(r.id)}
              disabled={loadingChallenge}
              className={`flex flex-col items-start rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                isSelected
                  ? 'border-blue-500 bg-blue-600/10'
                  : 'border-slate-800 bg-[#0D1322] hover:border-slate-700'
              }`}
            >
              <Icon className="h-5 w-5 text-blue-400" />
              <p className="mt-3 font-display text-sm font-semibold text-white">{r.label}</p>
              <p className="mt-1 text-xs text-slate-400">{r.desc}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-blue-400">
                <Play className="h-3 w-3" />
                Start Challenge
              </span>
            </button>
          );
        })}
      </div>

      {loadingChallenge && (
        <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-8 text-center text-sm text-slate-300">
          Preparing a fresh {selectedRole} practical challenge...
        </div>
      )}

      {activeChallenge && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-blue-500/40 bg-[#0D1322] p-6 space-y-5"
        >
          <div>
            <p className="text-xs font-medium text-blue-400">{activeChallenge.careerRole} Simulation</p>
            <h2 className="mt-1 font-display text-xl font-semibold text-white">
              {activeChallenge.title}
            </h2>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#070B14] p-4">
            <MarkdownText content={activeChallenge.challengePrompt} />
          </div>

          {activeChallenge.hints.length > 0 && (
            <div className="text-xs text-slate-400">
              <span className="font-medium text-slate-300">Hints: </span>
              {activeChallenge.hints.join(' · ')}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300">
              Your Solution / Approach
            </label>
            <textarea
              rows={5}
              required
              value={submission}
              onChange={(e) => setSubmission(e.target.value)}
              placeholder="Explain your step-by-step reasoning, code fix, layout decision, or strategy..."
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setActiveChallenge(null)}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs text-slate-300 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={evaluating}
              className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer disabled:opacity-60"
            >
              {evaluating ? 'Evaluating...' : 'Submit for AI Feedback'}
            </button>
          </div>
        </form>
      )}

      {/* Past Simulations */}
      <div className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-white">
          Completed Simulations & Feedback
        </h2>
        {workspace.simulations.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 bg-[#0D1322] p-8 text-center text-xs text-slate-400">
            Pick any role card above to try your first career simulation.
          </div>
        ) : (
          <div className="space-y-4">
            {workspace.simulations.map((sim) => (
              <div key={sim.id} className="rounded-xl border border-slate-800 bg-[#0D1322] p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/80 pb-4">
                  <div>
                    <p className="text-xs text-blue-400">
                      {sim.careerRole} · {sim.createdAt}
                    </p>
                    <h3 className="mt-0.5 font-display text-base font-semibold text-white">
                      {sim.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400">Did you enjoy this?</span>
                    <button
                      type="button"
                      onClick={() => setEnjoyment(sim.id, true)}
                      className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs cursor-pointer ${
                        sim.enjoyed === true
                          ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                          : 'border-slate-700 text-slate-400 hover:text-white'
                      }`}
                    >
                      <ThumbsUp className="h-3 w-3" />
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => setEnjoyment(sim.id, false)}
                      className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs cursor-pointer ${
                        sim.enjoyed === false
                          ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                          : 'border-slate-700 text-slate-400 hover:text-white'
                      }`}
                    >
                      <ThumbsDown className="h-3 w-3" />
                      Not Really
                    </button>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-slate-300">{sim.feedback.summary}</p>

                <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2 lg:grid-cols-4 border-t border-slate-800/80 pt-4">
                  <div>
                    <p className="font-medium text-slate-200">Approach</p>
                    <p className="mt-1 text-slate-400">{sim.feedback.approach}</p>
                  </div>
                  <div>
                    <p className="font-medium text-slate-200">Problem-Solving</p>
                    <p className="mt-1 text-slate-400">{sim.feedback.problemSolving}</p>
                  </div>
                  <div>
                    <p className="font-medium text-slate-200">Creativity</p>
                    <p className="mt-1 text-slate-400">{sim.feedback.creativity}</p>
                  </div>
                  <div>
                    <p className="font-medium text-slate-200">Decision-Making</p>
                    <p className="mt-1 text-slate-400">{sim.feedback.decisionMaking}</p>
                  </div>
                </div>

                {sim.feedback.improvements.length > 0 && (
                  <div className="border-t border-slate-800/80 pt-3 text-xs text-slate-400">
                    <span className="font-medium text-slate-200">Next improvements: </span>
                    {sim.feedback.improvements.join(' · ')}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
