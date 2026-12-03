import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  ExternalLink,
  FileText,
  FolderGit2,
  Plus,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { MarkdownText } from '../components/MarkdownText';
import { api } from '../services/api';
import type { ProjectItem, StudentWorkspace } from '../types';

interface ProjectsPortfolioPageProps {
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

export function ProjectsPortfolioPage({
  workspace,
  onUpdateWorkspace,
  onNotify,
}: ProjectsPortfolioPageProps) {
  const [tab, setTab] = useState<'projects' | 'generator' | 'github' | 'portfolio' | 'identity'>(
    'projects'
  );

  // Generator state
  const [difficulty, setDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>(
    'Beginner'
  );
  const [focusArea, setFocusArea] = useState('');
  const [generating, setGenerating] = useState(false);

  // Mentor / Quality state
  const [mentorPrompts, setMentorPrompts] = useState<Record<string, string>>({});
  const [mentorReplies, setMentorReplies] = useState<Record<string, string>>({});
  const [qualityNotes, setQualityNotes] = useState<Record<string, string>>({});
  const [busyProjectId, setBusyProjectId] = useState<string | null>(null);

  // GitHub state
  const [ghUsername, setGhUsername] = useState(workspace.profile.githubUsername || '');
  const [ghLoading, setGhLoading] = useState(false);
  const [ghRepos, setGhRepos] = useState<
    Array<{
      id: number;
      name: string;
      url: string;
      description: string;
      language: string;
      stars: number;
      updatedAt: string;
    }>
  >([]);

  // Professional Identity state
  const [jobDescription, setJobDescription] = useState('');
  const [generatingIdentity, setGeneratingIdentity] = useState(false);

  const handleGenerateProjects = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await api.generateProjects(difficulty, focusArea.trim() || undefined);
      await onUpdateWorkspace(res.workspace);
      setTab('projects');
      onNotify(`Generated ${difficulty} project recommendations.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to generate projects.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const toggleProjectMilestone = async (projectId: string, milestoneId: string) => {
    const nextProjects = workspace.projects.map((p) => {
      if (p.id !== projectId) return p;
      const milestones = p.milestones.map((m) =>
        m.id === milestoneId ? { ...m, done: !m.done } : m
      );
      return { ...p, milestones };
    });
    await onUpdateWorkspace({ ...workspace, projects: nextProjects });
  };

  const updateProjectStatus = async (projectId: string, status: ProjectItem['status']) => {
    const today = new Date().toISOString().slice(0, 10);
    const target = workspace.projects.find((p) => p.id === projectId);
    const becomingCompleted = target && target.status !== 'Completed' && status === 'Completed';

    const nextProjects = workspace.projects.map((p) =>
      p.id === projectId
        ? { ...p, status, showInPortfolio: status === 'Completed' ? true : p.showInPortfolio }
        : p
    );

    const nextWs: StudentWorkspace = {
      ...workspace,
      projects: nextProjects,
      weeklyStats: becomingCompleted
        ? { ...workspace.weeklyStats, projectsCompleted: workspace.weeklyStats.projectsCompleted + 1 }
        : workspace.weeklyStats,
      twin: becomingCompleted
        ? {
            ...workspace.twin,
            achievements: [...workspace.twin.achievements, `Completed project: ${target.title}`],
            evolutionLog: [
              {
                id: `ev-proj-${Date.now()}`,
                date: today,
                event: `Completed project "${target.title}"`,
                domain: 'Projects',
                deltaSummary: 'Published to Portfolio and synced to Career Twin.',
                readinessAfter: workspace.twin.readinessScore,
              },
              ...workspace.twin.evolutionLog,
            ],
          }
        : workspace.twin,
    };

    await onUpdateWorkspace(nextWs);
    if (becomingCompleted) {
      onNotify('Project marked Completed and added to your Portfolio & Career Twin!');
    }
  };

  const togglePortfolioVisibility = async (projectId: string) => {
    const nextProjects = workspace.projects.map((p) =>
      p.id === projectId ? { ...p, showInPortfolio: !p.showInPortfolio } : p
    );
    await onUpdateWorkspace({ ...workspace, projects: nextProjects });
  };

  const handleAskProjectMentor = async (projectId: string) => {
    const prompt = (mentorPrompts[projectId] || '').trim();
    if (!prompt) return;
    setBusyProjectId(projectId);
    try {
      const res = await api.askProjectMentor(projectId, prompt);
      setMentorReplies((prev) => ({ ...prev, [projectId]: res.answer }));
      setMentorPrompts((prev) => ({ ...prev, [projectId]: '' }));
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Project mentor error.', 'error');
    } finally {
      setBusyProjectId(null);
    }
  };

  const handleGenerateReadme = async (projectId: string) => {
    setBusyProjectId(projectId);
    try {
      const res = await api.generateReadme(projectId);
      await onUpdateWorkspace(res.workspace);
      onNotify('Generated professional README draft.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'README generation failed.', 'error');
    } finally {
      setBusyProjectId(null);
    }
  };

  const handleAnalyzeQuality = async (projectId: string) => {
    setBusyProjectId(projectId);
    try {
      const res = await api.analyzeProjectQuality(projectId, qualityNotes[projectId] || '');
      await onUpdateWorkspace(res.workspace);
      onNotify('Indicative project quality review completed.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Quality review failed.', 'error');
    } finally {
      setBusyProjectId(null);
    }
  };

  const handleFetchGithub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ghUsername.trim()) return;
    setGhLoading(true);
    try {
      const res = await api.fetchGithubRepos(ghUsername.trim());
      setGhRepos(res.repos);
      await api.saveProfile({ githubUsername: res.username });
      onNotify(`Loaded ${res.repos.length} public repositories from @${res.username}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'GitHub lookup failed.', 'error');
    } finally {
      setGhLoading(false);
    }
  };

  const handleGenerateIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneratingIdentity(true);
    try {
      const res = await api.generateIdentity(jobDescription.trim() || undefined);
      await onUpdateWorkspace(res.workspace);
      onNotify('Updated Resume & LinkedIn assets from your verified student data.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to generate identity assets.', 'error');
    } finally {
      setGeneratingIdentity(false);
    }
  };

  const portfolioProjects = workspace.projects.filter((p) => p.showInPortfolio);

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800/80 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-purple-400">Build, Document & Present</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            Projects & Portfolio
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Generate ideas, get AI implementation mentoring, connect real GitHub repos, and assemble truthful resumes.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-lg border border-slate-800 bg-[#0D1322] p-1 self-start">
          {(
            [
              { id: 'projects', label: 'My Projects' },
              { id: 'generator', label: 'AI Project Generator' },
              { id: 'github', label: 'GitHub Sync' },
              { id: 'portfolio', label: 'Portfolio Builder' },
              { id: 'identity', label: 'Resume & LinkedIn' },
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

      {tab === 'generator' && (
        <form
          onSubmit={handleGenerateProjects}
          className="rounded-xl border border-slate-800 bg-[#0D1322] p-6 space-y-5 max-w-2xl"
        >
          <h2 className="font-display text-lg font-semibold text-white">AI Project Generator</h2>
          <p className="text-xs text-slate-400">
            Generates realistic projects matching your skills ({workspace.profile.existingSkills.join(', ') || 'beginner'}), time ({workspace.profile.dailyStudyHours}h/day), and goal.
          </p>

          <div>
            <label className="block text-xs font-medium text-slate-300">Difficulty Level</label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(['Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficulty(lvl)}
                  className={`rounded-lg border py-2 text-xs font-medium cursor-pointer ${
                    difficulty === lvl
                      ? 'border-blue-500 bg-blue-600/20 text-white'
                      : 'border-slate-700 bg-[#070B14] text-slate-400'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">
              Topic or Problem Area (optional)
            </label>
            <input
              value={focusArea}
              onChange={(e) => setFocusArea(e.target.value)}
              placeholder="e.g., Math visualization, study productivity, local climate data"
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white"
            />
          </div>

          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            {generating ? 'Generating Ideas...' : 'Generate Project Recommendations'}
          </button>
        </form>
      )}

      {tab === 'projects' && (
        <div className="space-y-6">
          {workspace.projects.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 bg-[#0D1322] p-8 text-center">
              <p className="text-sm text-slate-300">No projects in your workspace yet.</p>
              <button
                type="button"
                onClick={() => setTab('generator')}
                className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Open AI Project Generator
              </button>
            </div>
          ) : (
            workspace.projects.map((proj) => (
              <div
                key={proj.id}
                className="rounded-xl border border-slate-800 bg-[#0D1322] p-6 space-y-5"
              >
                <div className="flex flex-col justify-between gap-4 border-b border-slate-800/80 pb-4 sm:flex-row sm:items-start">
                  <div>
                    <p className="text-xs text-slate-400">
                      {proj.difficulty} · {proj.estimatedDuration} ·{' '}
                      {proj.technologies.join(', ')}
                    </p>
                    <h2 className="mt-1 font-display text-xl font-semibold text-white">
                      {proj.title}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={proj.status}
                      onChange={(e) =>
                        updateProjectStatus(proj.id, e.target.value as ProjectItem['status'])
                      }
                      className="rounded-lg border border-slate-700 bg-[#070B14] px-3 py-1.5 text-xs text-white"
                    >
                      <option value="Idea">Idea</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => togglePortfolioVisibility(proj.id)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                        proj.showInPortfolio
                          ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                          : 'border-slate-700 text-slate-400 hover:text-white'
                      }`}
                    >
                      {proj.showInPortfolio ? 'In Portfolio' : 'Add to Portfolio'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="space-y-4 lg:col-span-6">
                    <div className="text-xs space-y-2">
                      <p className="text-slate-300">
                        <span className="font-semibold text-slate-100">Problem: </span>
                        {proj.problemStatement}
                      </p>
                      <p className="text-slate-300">
                        <span className="font-semibold text-slate-100">Objective: </span>
                        {proj.objective}
                      </p>
                      <p className="text-slate-400">
                        <span className="font-semibold text-slate-200">Learning outcomes: </span>
                        {proj.learningOutcomes.join(' · ')}
                      </p>
                    </div>

                    <div className="border-t border-slate-800/80 pt-3 space-y-2">
                      <p className="text-xs font-semibold text-slate-200">Implementation Milestones</p>
                      {proj.milestones.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => toggleProjectMilestone(proj.id, m.id)}
                          className="flex w-full items-center gap-2 text-left text-xs text-slate-300 hover:text-white cursor-pointer"
                        >
                          {m.done ? (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                          ) : (
                            <Circle className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                          )}
                          <span className={m.done ? 'line-through text-slate-500' : ''}>
                            {m.title}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* AI Mentor, README & Indicative Quality Review */}
                  <div className="space-y-4 lg:col-span-6 lg:border-l lg:border-slate-800/80 lg:pl-6">
                    <div>
                      <p className="text-xs font-semibold text-blue-400">AI Project Mentor</p>
                      <div className="mt-2 flex gap-2">
                        <input
                          value={mentorPrompts[proj.id] || ''}
                          onChange={(e) =>
                            setMentorPrompts((prev) => ({ ...prev, [proj.id]: e.target.value }))
                          }
                          placeholder="Ask for step-by-step code help or debugging tips..."
                          className="flex-1 rounded-lg border border-slate-700 bg-[#070B14] px-3 py-1.5 text-xs text-white"
                        />
                        <button
                          type="button"
                          disabled={busyProjectId === proj.id}
                          onClick={() => handleAskProjectMentor(proj.id)}
                          className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500 cursor-pointer"
                        >
                          Ask
                        </button>
                      </div>
                      {mentorReplies[proj.id] && (
                        <div className="mt-3 rounded-lg border border-slate-800 bg-[#070B14] p-3">
                          <MarkdownText content={mentorReplies[proj.id]} />
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-3">
                      <button
                        type="button"
                        disabled={busyProjectId === proj.id}
                        onClick={() => handleGenerateReadme(proj.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500 cursor-pointer"
                      >
                        <FileText className="h-3.5 w-3.5 text-blue-400" />
                        Generate README
                      </button>

                      <input
                        value={qualityNotes[proj.id] || ''}
                        onChange={(e) =>
                          setQualityNotes((prev) => ({ ...prev, [proj.id]: e.target.value }))
                        }
                        placeholder="Optional code/notes for quality check..."
                        className="flex-1 min-w-[160px] rounded-lg border border-slate-700 bg-[#070B14] px-2.5 py-1.5 text-xs text-white"
                      />
                      <button
                        type="button"
                        disabled={busyProjectId === proj.id}
                        onClick={() => handleAnalyzeQuality(proj.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-purple-500/40 bg-purple-500/10 px-3 py-1.5 text-xs font-medium text-purple-300 hover:bg-purple-500/20 cursor-pointer"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        Analyze Quality
                      </button>
                    </div>

                    {proj.readmeDraft && (
                      <div className="rounded-lg border border-slate-800 bg-[#070B14] p-3">
                        <p className="mb-1 text-[11px] font-medium text-slate-400">Generated README.md</p>
                        <pre className="max-h-40 overflow-auto whitespace-pre-wrap font-mono text-[11px] text-slate-300">
                          {proj.readmeDraft}
                        </pre>
                      </div>
                    )}

                    {proj.qualityReview && (
                      <div className="rounded-lg border border-slate-800 bg-[#070B14] p-3 space-y-2">
                        <p className="text-[11px] font-medium text-amber-300">
                          {proj.qualityReview.disclaimer}
                        </p>
                        <div className="grid grid-cols-5 gap-2 text-center text-[11px]">
                          <div>
                            <p className="text-slate-400">Docs</p>
                            <p className="font-mono text-white tabular-nums">
                              {proj.qualityReview.documentation}
                            </p>
                          </div>
                          <div>
                            <p className="text-slate-400">Function</p>
                            <p className="font-mono text-white tabular-nums">
                              {proj.qualityReview.functionality}
                            </p>
                          </div>
                          <div>
                            <p className="text-slate-400">Structure</p>
                            <p className="font-mono text-white tabular-nums">
                              {proj.qualityReview.organization}
                            </p>
                          </div>
                          <div>
                            <p className="text-slate-400">Depth</p>
                            <p className="font-mono text-white tabular-nums">
                              {proj.qualityReview.complexity}
                            </p>
                          </div>
                          <div>
                            <p className="text-slate-400">Utility</p>
                            <p className="font-mono text-white tabular-nums">
                              {proj.qualityReview.usefulness}
                            </p>
                          </div>
                        </div>
                        <p className="text-xs text-slate-400">
                          Improvements: {proj.qualityReview.improvements.join(' · ')}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'github' && (
        <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Real Public GitHub Integration
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Fetches live public repositories via the official GitHub REST API. FUTURIX never fabricates repositories or contribution metrics.
            </p>
          </div>

          <form onSubmit={handleFetchGithub} className="flex flex-col gap-3 sm:flex-row max-w-lg">
            <input
              value={ghUsername}
              onChange={(e) => setGhUsername(e.target.value)}
              placeholder="Enter GitHub username (e.g., octocat)"
              className="flex-1 rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white"
            />
            <button
              type="submit"
              disabled={ghLoading}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer disabled:opacity-60"
            >
              <FolderGit2 className="h-3.5 w-3.5" />
              {ghLoading ? 'Fetching...' : 'Sync Public Repos'}
            </button>
          </form>

          {ghRepos.length > 0 && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {ghRepos.map((repo) => (
                <div key={repo.id} className="rounded-lg border border-slate-800 bg-[#070B14] p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-mono text-sm font-semibold text-white">{repo.name}</h3>
                    <a
                      href={safeHref(repo.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-blue-400 hover:text-blue-300 inline-flex items-center gap-1"
                    >
                      GitHub <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400">{repo.description}</p>
                  <p className="mt-2 text-[11px] font-mono text-slate-500 tabular-nums">
                    {repo.language} · ★ {repo.stars} · Updated {repo.updatedAt}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'portfolio' && (
        <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <p className="text-xs text-blue-400">Public Portfolio Preview</p>
              <h2 className="font-display text-2xl font-bold text-white">
                {workspace.profile.name}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {workspace.identity.resumeHeadline || workspace.profile.targetCareerGoal}
              </p>
            </div>
          </div>

          {portfolioProjects.length === 0 ? (
            <p className="text-xs text-slate-400">
              Mark any project as &ldquo;Add to Portfolio&rdquo; or &ldquo;Completed&rdquo; in My Projects to showcase it here.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {portfolioProjects.map((p) => (
                <div key={p.id} className="rounded-xl border border-slate-800 bg-[#070B14] p-5">
                  <p className="text-[11px] text-emerald-400">
                    {p.status} · {p.technologies.join(', ')}
                  </p>
                  <h3 className="mt-1 font-display text-lg font-semibold text-white">{p.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">{p.objective}</p>
                  <p className="mt-3 text-[11px] text-slate-400">
                    Outcomes: {p.learningOutcomes.join(' · ')}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'identity' && (
        <div className="space-y-6">
          <form
            onSubmit={handleGenerateIdentity}
            className="rounded-xl border border-slate-800 bg-[#0D1322] p-6 space-y-4"
          >
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Professional Identity — Resume & LinkedIn Assistant
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Strictly grounded in your real profile, skills, projects, and simulations. FUTURIX never fabricates degrees, jobs, or certifications.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                Optional: Paste a target internship or program description to analyze keyword & skill gaps
              </label>
              <textarea
                rows={3}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste internship/scholarship/role description here..."
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white"
              />
            </div>

            <button
              type="submit"
              disabled={generatingIdentity}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer disabled:opacity-60"
            >
              {generatingIdentity
                ? 'Generating from Verified Profile...'
                : 'Generate Resume & LinkedIn Copy'}
            </button>
          </form>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-6 space-y-4">
              <h3 className="font-display text-base font-semibold text-white">
                AI Resume Summary (Fact-Grounded)
              </h3>
              <div>
                <p className="text-[11px] text-slate-400">Headline</p>
                <p className="mt-1 text-sm font-medium text-white">
                  {workspace.identity.resumeHeadline || 'Generate above'}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Summary</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {workspace.identity.resumeSummary || 'No summary generated yet.'}
                </p>
              </div>
              <div className="border-t border-slate-800 pt-3 text-xs text-slate-400">
                <p>
                  <span className="text-slate-200 font-medium">Education: </span>
                  {workspace.profile.educationLevel || 'Not provided'}
                </p>
                <p className="mt-1">
                  <span className="text-slate-200 font-medium">Skills: </span>
                  {workspace.twin.skills.map((s) => s.name).join(', ') || 'None added'}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-6 space-y-4">
              <h3 className="font-display text-base font-semibold text-white">
                LinkedIn Profile Assistant
              </h3>
              <div>
                <p className="text-[11px] text-slate-400">LinkedIn Headline</p>
                <p className="mt-1 text-sm font-medium text-blue-300">
                  {workspace.identity.linkedinHeadline || 'Generate above'}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">About Section</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {workspace.identity.linkedinAbout || 'No About section generated yet.'}
                </p>
              </div>
            </div>
          </div>

          {workspace.identity.lastResumeAnalysis && (
            <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-6 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <ShieldAlert className="h-4 w-4 text-emerald-400" />
                Resume vs Target Description Analysis ({workspace.identity.lastResumeAnalysis.targetRole})
              </div>
              <div className="grid grid-cols-1 gap-4 text-xs md:grid-cols-3">
                <div>
                  <p className="font-medium text-emerald-400">Matched Keywords</p>
                  <p className="mt-1 text-slate-300">
                    {workspace.identity.lastResumeAnalysis.matchedKeywords.join(', ') || 'None'}
                  </p>
                </div>
                <div>
                  <p className="font-medium text-amber-400">Missing Skills / Gaps</p>
                  <p className="mt-1 text-slate-300">
                    {workspace.identity.lastResumeAnalysis.missingSkills.join(', ') || 'None'}
                  </p>
                </div>
                <div>
                  <p className="font-medium text-blue-400">Next Preparation Steps</p>
                  <p className="mt-1 text-slate-300">
                    {workspace.identity.lastResumeAnalysis.recommendations.join(' · ')}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
