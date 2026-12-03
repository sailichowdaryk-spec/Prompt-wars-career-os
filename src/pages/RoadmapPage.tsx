import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { api } from '../services/api';
import type { RoadmapPhase, StudentWorkspace } from '../types';

interface RoadmapPageProps {
  workspace: StudentWorkspace;
  onUpdateWorkspace: (ws: StudentWorkspace) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function RoadmapPage({ workspace, onUpdateWorkspace, onNotify }: RoadmapPageProps) {
  const [timeframeFilter, setTimeframeFilter] = useState<string>('All');
  const [newGoalInput, setNewGoalInput] = useState(workspace.profile.targetCareerGoal);
  const [generating, setGenerating] = useState(false);

  const [addingPhaseId, setAddingPhaseId] = useState<string | null>(null);
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newMilestoneDesc, setNewMilestoneDesc] = useState('');
  const [newTaskInputs, setNewTaskInputs] = useState<Record<string, string>>({});

  const handleRegenerateRoadmap = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await api.generateRoadmap(newGoalInput.trim() || workspace.profile.targetCareerGoal);
      await onUpdateWorkspace(res.workspace);
      onNotify('Generated a personalized 8-phase roadmap tailored to your schedule and budget.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to generate roadmap.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const togglePause = async () => {
    await onUpdateWorkspace({
      ...workspace,
      roadmapPaused: !workspace.roadmapPaused,
    });
    onNotify(workspace.roadmapPaused ? 'Roadmap resumed.' : 'Roadmap paused.');
  };

  const toggleMilestone = async (phaseId: string, milestoneId: string) => {
    const nextRoadmap = workspace.roadmap.map((ph) => {
      if (ph.id !== phaseId) return ph;
      return {
        ...ph,
        milestones: ph.milestones.map((ms) => {
          if (ms.id !== milestoneId) return ms;
          const nextDone = !ms.completed;
          return {
            ...ms,
            completed: nextDone,
            tasks: ms.tasks.map((t) => ({ ...t, done: nextDone })),
          };
        }),
      };
    });
    await onUpdateWorkspace({ ...workspace, roadmap: nextRoadmap });
  };

  const toggleTask = async (phaseId: string, milestoneId: string, taskId: string) => {
    const nextRoadmap = workspace.roadmap.map((ph) => {
      if (ph.id !== phaseId) return ph;
      return {
        ...ph,
        milestones: ph.milestones.map((ms) => {
          if (ms.id !== milestoneId) return ms;
          const tasks = ms.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t));
          const allDone = tasks.length > 0 && tasks.every((t) => t.done);
          return { ...ms, tasks, completed: allDone };
        }),
      };
    });
    await onUpdateWorkspace({ ...workspace, roadmap: nextRoadmap });
  };

  const addTaskToMilestone = async (phaseId: string, milestoneId: string) => {
    const text = (newTaskInputs[milestoneId] || '').trim();
    if (!text) return;
    const nextRoadmap = workspace.roadmap.map((ph) => {
      if (ph.id !== phaseId) return ph;
      return {
        ...ph,
        milestones: ph.milestones.map((ms) =>
          ms.id === milestoneId
            ? { ...ms, tasks: [...ms.tasks, { id: `t-${Date.now()}`, text, done: false }] }
            : ms
        ),
      };
    });
    setNewTaskInputs((prev) => ({ ...prev, [milestoneId]: '' }));
    await onUpdateWorkspace({ ...workspace, roadmap: nextRoadmap });
  };

  const deleteTask = async (phaseId: string, milestoneId: string, taskId: string) => {
    const nextRoadmap = workspace.roadmap.map((ph) => {
      if (ph.id !== phaseId) return ph;
      return {
        ...ph,
        milestones: ph.milestones.map((ms) =>
          ms.id === milestoneId
            ? { ...ms, tasks: ms.tasks.filter((t) => t.id !== taskId) }
            : ms
        ),
      };
    });
    await onUpdateWorkspace({ ...workspace, roadmap: nextRoadmap });
  };

  const addPersonalMilestone = async (phaseId: string) => {
    if (!newMilestoneTitle.trim()) return;
    const nextRoadmap: RoadmapPhase[] = workspace.roadmap.map((ph) => {
      if (ph.id !== phaseId) return ph;
      return {
        ...ph,
        milestones: [
          ...ph.milestones,
          {
            id: `ms-${Date.now()}`,
            title: newMilestoneTitle.trim(),
            description: newMilestoneDesc.trim() || 'Personal milestone added by student.',
            estimatedTime: 'Flexible',
            resources: [],
            completed: false,
            tasks: [{ id: `t-${Date.now()}`, text: 'Complete first step', done: false }],
          },
        ],
      };
    });
    setAddingPhaseId(null);
    setNewMilestoneTitle('');
    setNewMilestoneDesc('');
    await onUpdateWorkspace({ ...workspace, roadmap: nextRoadmap });
  };

  const filteredPhases =
    timeframeFilter === 'All'
      ? workspace.roadmap
      : workspace.roadmap.filter((ph) => ph.timeframe === timeframeFilter);

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800/80 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-blue-400">Personalized Career GPS</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            My Roadmap
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            8 structured phases tailored to {workspace.profile.dailyStudyHours} hr/day and{' '}
            {workspace.profile.budgetTier} budget.
          </p>
        </div>

        <button
          type="button"
          onClick={togglePause}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0D1322] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-slate-500 cursor-pointer self-start"
        >
          {workspace.roadmapPaused ? (
            <>
              <Play className="h-3.5 w-3.5 text-emerald-400" />
              Resume Roadmap
            </>
          ) : (
            <>
              <Pause className="h-3.5 w-3.5 text-amber-400" />
              Pause Roadmap
            </>
          )}
        </button>
      </div>

      {/* Career Target Switcher + Timeframe Filter */}
      <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-5 space-y-4">
        <form onSubmit={handleRegenerateRoadmap} className="flex flex-col gap-3 sm:flex-row">
          <input
            value={newGoalInput}
            onChange={(e) => setNewGoalInput(e.target.value)}
            placeholder="Target career goal (e.g., AI Engineer, UI/UX Designer)"
            className="flex-1 rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${generating ? 'animate-spin' : ''}`} />
            {generating ? 'Generating 8 Phases...' : 'Generate / Adapt Roadmap'}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-1.5">
          {['All', 'Short-term (7 Days)', 'Medium-term (30 Days)', 'Long-term (90+ Days)'].map(
            (tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframeFilter(tf)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  timeframeFilter === tf
                    ? 'bg-blue-600 text-white'
                    : 'bg-[#070B14] text-slate-400 hover:text-slate-200'
                }`}
              >
                {tf}
              </button>
            )
          )}
        </div>
      </div>

      {workspace.roadmapPaused && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          Your roadmap is currently paused. You can still review milestones or click Resume Roadmap anytime.
        </div>
      )}

      {filteredPhases.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-[#0D1322] p-8 text-center">
          <p className="text-sm text-slate-300">No roadmap phases created yet.</p>
          <p className="mt-1 text-xs text-slate-400">
            Enter a career goal above (or keep exploring) and click Generate / Adapt Roadmap.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredPhases.map((phase) => {
            const doneCount = phase.milestones.filter((m) => m.completed).length;
            return (
              <div
                key={phase.id}
                className="rounded-xl border border-slate-800 bg-[#0D1322] p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
                  <div>
                    <p className="text-xs text-blue-400">
                      Phase {phase.phaseNumber} · {phase.timeframe}
                    </p>
                    <h2 className="mt-0.5 font-display text-lg font-semibold text-white">
                      {phase.phaseName}
                    </h2>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      {doneCount}/{phase.milestones.length} milestones
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setAddingPhaseId(addingPhaseId === phase.id ? null : phase.id)
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:text-white cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      Add Goal
                    </button>
                  </div>
                </div>

                {addingPhaseId === phase.id && (
                  <div className="rounded-lg border border-slate-700 bg-[#070B14] p-4 space-y-3">
                    <input
                      value={newMilestoneTitle}
                      onChange={(e) => setNewMilestoneTitle(e.target.value)}
                      placeholder="Personal milestone title..."
                      className="w-full rounded-lg border border-slate-700 bg-[#0D1322] px-3 py-1.5 text-xs text-white"
                    />
                    <input
                      value={newMilestoneDesc}
                      onChange={(e) => setNewMilestoneDesc(e.target.value)}
                      placeholder="Short description..."
                      className="w-full rounded-lg border border-slate-700 bg-[#0D1322] px-3 py-1.5 text-xs text-white"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setAddingPhaseId(null)}
                        className="px-3 py-1.5 text-xs text-slate-400 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => addPersonalMilestone(phase.id)}
                        className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
                      >
                        Save Milestone
                      </button>
                    </div>
                  </div>
                )}

                <div className="divide-y divide-slate-800/80">
                  {phase.milestones.map((ms) => (
                    <div key={ms.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                      <div className="flex items-start justify-between gap-4">
                        <button
                          type="button"
                          onClick={() => toggleMilestone(phase.id, ms.id)}
                          className="flex items-start gap-3 text-left cursor-pointer"
                        >
                          {ms.completed ? (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                          ) : (
                            <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                          )}
                          <div>
                            <h3
                              className={`text-sm font-semibold ${
                                ms.completed ? 'text-slate-400 line-through' : 'text-white'
                              }`}
                            >
                              {ms.title}
                            </h3>
                            <p className="mt-1 text-xs leading-relaxed text-slate-400">
                              {ms.description}
                            </p>
                          </div>
                        </button>
                        <span className="font-mono text-xs text-slate-400 shrink-0 tabular-nums">
                          {ms.estimatedTime}
                        </span>
                      </div>

                      {ms.resources.length > 0 && (
                        <p className="pl-7 text-[11px] text-slate-400">
                          <span className="text-slate-300 font-medium">Resources: </span>
                          {ms.resources.join(' · ')}
                        </p>
                      )}

                      <div className="pl-7 space-y-1.5">
                        {ms.tasks.map((t) => (
                          <div
                            key={t.id}
                            className="flex items-center justify-between gap-2 text-xs text-slate-300"
                          >
                            <button
                              type="button"
                              onClick={() => toggleTask(phase.id, ms.id, t.id)}
                              className="flex items-center gap-2 text-left hover:text-white cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                readOnly
                                checked={t.done}
                                className="h-3.5 w-3.5 accent-emerald-500"
                              />
                              <span className={t.done ? 'line-through text-slate-500' : ''}>
                                {t.text}
                              </span>
                            </button>
                            <button
                              type="button"
                              aria-label="Delete task"
                              onClick={() => deleteTask(phase.id, ms.id, t.id)}
                              className="text-slate-600 hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        ))}

                        <div className="flex gap-2 pt-1.5">
                          <input
                            value={newTaskInputs[ms.id] || ''}
                            onChange={(e) =>
                              setNewTaskInputs((prev) => ({ ...prev, [ms.id]: e.target.value }))
                            }
                            placeholder="Add task..."
                            className="flex-1 max-w-xs rounded border border-slate-800 bg-[#070B14] px-2.5 py-1 text-xs text-white"
                          />
                          <button
                            type="button"
                            onClick={() => addTaskToMilestone(phase.id, ms.id)}
                            className="rounded border border-slate-700 px-2.5 py-1 text-[11px] text-slate-300 hover:text-white cursor-pointer"
                          >
                            Add Task
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
