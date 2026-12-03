import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  MessageSquare,
  Plus,
  RefreshCw,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api';
import type { NavSection, StudentWorkspace } from '../types';

interface OverviewPageProps {
  workspace: StudentWorkspace;
  onUpdateWorkspace: (ws: StudentWorkspace) => Promise<void>;
  onNavigate: (section: NavSection) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function OverviewPage({
  workspace,
  onUpdateWorkspace,
  onNavigate,
  onNotify,
}: OverviewPageProps) {
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [generatingPlan, setGeneratingPlan] = useState(false);

  const p = workspace.profile;
  const totalMilestones = workspace.roadmap.reduce((acc, ph) => acc + ph.milestones.length, 0);
  const doneMilestones = workspace.roadmap.reduce(
    (acc, ph) => acc + ph.milestones.filter((m) => m.completed).length,
    0
  );
  const currentPhase =
    workspace.roadmap.find((ph) => ph.milestones.some((m) => !m.completed))?.phaseName ||
    (workspace.roadmap.length > 0 ? 'Career Readiness' : 'Getting Started');

  const toggleTask = async (taskId: string) => {
    const updatedTasks = workspace.dailyTasks.map((t) =>
      t.id === taskId ? { ...t, completed: !t.completed } : t
    );
    const target = workspace.dailyTasks.find((t) => t.id === taskId);
    const delta = target && !target.completed ? 1 : -1;
    const nextWs: StudentWorkspace = {
      ...workspace,
      dailyTasks: updatedTasks,
      weeklyStats: {
        ...workspace.weeklyStats,
        completedTasks: Math.max(0, workspace.weeklyStats.completedTasks + delta),
      },
    };
    await onUpdateWorkspace(nextWs);
  };

  const addPersonalTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const newTask = {
      id: `dt-${Date.now()}`,
      title: newTaskTitle.trim(),
      category: 'Personal Goal',
      durationMinutes: 20,
      completed: false,
      source: 'Personal' as const,
      date: new Date().toISOString().slice(0, 10),
    };
    setNewTaskTitle('');
    await onUpdateWorkspace({
      ...workspace,
      dailyTasks: [newTask, ...workspace.dailyTasks],
    });
  };

  const handleRegenerateDaily = async () => {
    setGeneratingPlan(true);
    try {
      const res = await api.generateDailyPlan();
      await onUpdateWorkspace(res.workspace);
      onNotify("Generated a fresh Career GPS plan for today's study window.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to generate daily plan.', 'error');
    } finally {
      setGeneratingPlan(false);
    }
  };

  const completedToday = workspace.dailyTasks.filter((t) => t.completed).length;

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800/80 pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {getTimeGreeting()}, {p.name}!
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Let&apos;s make progress towards your future.
          </p>
        </div>
        <div className="text-xs text-slate-400">
          <span>{p.educationLevel || 'Student'}</span>
          <span className="mx-2" aria-hidden="true">·</span>
          <span className="tabular-nums">{p.dailyStudyHours} hr/day schedule</span>
          <span className="mx-2" aria-hidden="true">·</span>
          <span>{p.budgetTier}</span>
        </div>
      </div>

      {/* Career Goal & Readiness Summary (Where am I? How far?) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-6 lg:col-span-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div>
              <p className="text-xs font-medium text-blue-400">Where You Are & Career Goal</p>
              <h2 className="mt-1 font-display text-xl font-semibold text-white">
                {p.targetCareerGoal}
              </h2>
              <p className="mt-2 text-xs text-slate-400">
                Current stage: <span className="text-slate-200">{currentPhase}</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {doneMilestones} of {totalMilestones} roadmap milestones completed
                </span>
              </p>
            </div>
            <button
              onClick={() => onNavigate('roadmap')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#070B14] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500 cursor-pointer whitespace-nowrap shrink-0"
            >
              Open Roadmap
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-6 border-t border-slate-800/80 pt-5 sm:grid-cols-4">
            <div>
              <p className="text-xs text-slate-400">Estimated Readiness</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
                {workspace.twin.readinessScore}%
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Weekly Learning</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-blue-400 tabular-nums">
                {workspace.weeklyStats.learningHours}h
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Tasks Completed</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
                {workspace.weeklyStats.completedTasks}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Active Projects</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-purple-400 tabular-nums">
                {workspace.projects.length}
              </p>
            </div>
          </div>
          <p className="mt-4 text-[11px] text-slate-500">
            Readiness basis: {workspace.twin.readinessBasis}
          </p>
        </div>

        {/* AI Career Coach Widget */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0D1322] p-6 lg:col-span-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-400">
              <MessageSquare className="h-3.5 w-3.5" />
              AI Career Coach
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-200">
              Based on your progress, here&apos;s what I recommend doing next:
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              {workspace.dailyTasks.find((t) => !t.completed)?.title ||
                (workspace.discovery.assessmentCompleted
                  ? 'Try a new Career Simulation or generate your next beginner project milestone.'
                  : 'Take the Career Discovery Assessment to unlock tailored career matches.')}
            </p>
          </div>

          <button
            onClick={() => onNavigate('agent')}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 transition-colors cursor-pointer"
          >
            Open Full Career Agent
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Career GPS Today's Plan + Skill Progress */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Career GPS — Today&apos;s Plan
              </h2>
              <p className="text-xs text-slate-400 tabular-nums">
                {completedToday} of {workspace.dailyTasks.length} completed today
              </p>
            </div>
            <button
              onClick={handleRegenerateDaily}
              disabled={generatingPlan}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#070B14] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${generatingPlan ? 'animate-spin' : ''}`} />
              {generatingPlan ? 'Generating...' : 'AI Refresh Plan'}
            </button>
          </div>

          <form onSubmit={addPersonalTask} className="mt-4 flex gap-2">
            <input
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Add a personal study task for today..."
              className="flex-1 rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </form>

          {workspace.dailyTasks.length === 0 ? (
            <div className="mt-6 rounded-lg border border-dashed border-slate-800 p-6 text-center">
              <p className="text-sm text-slate-400">No tasks scheduled for today yet.</p>
              <button
                onClick={handleRegenerateDaily}
                className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
              >
                Generate Today&apos;s AI Plan
              </button>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-800/80 border-t border-slate-800/80">
              {workspace.dailyTasks.map((task) => (
                <button
                  key={task.id}
                  onClick={() => toggleTask(task.id)}
                  className="flex w-full items-start justify-between gap-3 py-3 text-left hover:bg-slate-800/30 px-2 rounded transition-colors cursor-pointer"
                >
                  <div className="flex items-start gap-3">
                    {task.completed ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                    )}
                    <div>
                      <p
                        className={`text-sm ${
                          task.completed ? 'text-slate-500 line-through' : 'text-slate-100'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {task.category} · {task.source}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
                    {task.durationMinutes}m
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Skill Progress & Weekly Chart */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-white">
                Estimated Skill Progress
              </h2>
              <button
                onClick={() => onNavigate('twin')}
                className="text-xs font-medium text-blue-400 hover:text-blue-300 cursor-pointer"
              >
                Full Skill Map
              </button>
            </div>
            {workspace.twin.skills.length === 0 ? (
              <p className="mt-4 text-xs text-slate-400">
                Complete Discovery or add skills in your Career Twin to see skill progress.
              </p>
            ) : (
              <div className="mt-4 space-y-3.5">
                {workspace.twin.skills.slice(0, 5).map((sk) => (
                  <div key={sk.id}>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-200">{sk.name}</span>
                      <span className="font-mono text-slate-400 tabular-nums">
                        {sk.currentLevel}% / {sk.targetLevel}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-800">
                      <div
                        className="h-1.5 rounded-full bg-blue-500 transition-all"
                        style={{ width: `${sk.currentLevel}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-6">
            <h2 className="font-display text-base font-semibold text-white">Weekly Study Hours</h2>
            <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
              {workspace.weeklyStats.learningHours} hrs logged · {workspace.weeklyStats.skillsImproved} skills improved · {workspace.weeklyStats.opportunitiesDiscovered} opportunities found
            </p>
            <div className="mt-4 h-40 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={workspace.weeklyStats.history}>
                  <XAxis dataKey="day" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} width={24} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#070B14',
                      borderColor: '#1E293B',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: '#F1F5F9',
                    }}
                  />
                  <Bar dataKey="hours" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Recommended For You */}
      <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-white">Recommended For You</h2>
          <p className="text-xs text-slate-400">Connected across Learning, Projects & Opportunities</p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-800/80">
          <div className="pt-4 md:pt-0 md:pr-6">
            <p className="text-xs font-medium text-blue-400">Learning Resource</p>
            <h3 className="mt-1.5 text-sm font-semibold text-white">
              {workspace.resources[0]?.title || 'Explore Free Courses'}
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              {workspace.resources[0]
                ? `${workspace.resources[0].platform} · ${workspace.resources[0].costCategory}`
                : 'Generate personalized free and affordable learning links.'}
            </p>
            <button
              onClick={() => onNavigate('learn')}
              className="mt-3 text-xs font-medium text-blue-400 hover:text-blue-300 cursor-pointer"
            >
              Open Learn & Upskill →
            </button>
          </div>

          <div className="pt-4 md:pt-0 md:px-6">
            <p className="text-xs font-medium text-purple-400">Recommended Project</p>
            <h3 className="mt-1.5 text-sm font-semibold text-white">
              {workspace.projects[0]?.title || 'Generate a Starter Project'}
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              {workspace.projects[0]
                ? `${workspace.projects[0].difficulty} · ${workspace.projects[0].estimatedDuration}`
                : 'Build a hands-on project matched to your skills.'}
            </p>
            <button
              onClick={() => onNavigate('projects')}
              className="mt-3 text-xs font-medium text-purple-400 hover:text-purple-300 cursor-pointer"
            >
              Open Projects & Portfolio →
            </button>
          </div>

          <div className="pt-4 md:pt-0 md:pl-6">
            <p className="text-xs font-medium text-emerald-400">Top Opportunity Match</p>
            <h3 className="mt-1.5 text-sm font-semibold text-white">
              {workspace.opportunities[0]?.name || 'Discover Opportunities'}
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              {workspace.opportunities[0]
                ? `${workspace.opportunities[0].type} · ${workspace.opportunities[0].matchScore}% match · ${workspace.opportunities[0].sourceLabel}`
                : 'Search age-appropriate hackathons, scholarships, and competitions.'}
            </p>
            <button
              onClick={() => onNavigate('opportunities')}
              className="mt-3 text-xs font-medium text-emerald-400 hover:text-emerald-300 cursor-pointer"
            >
              Open Opportunities →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
