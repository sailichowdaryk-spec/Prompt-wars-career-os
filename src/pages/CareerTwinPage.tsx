import React, { useState } from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { Plus } from 'lucide-react';
import type { NavSection, StudentWorkspace } from '../types';

interface CareerTwinPageProps {
  workspace: StudentWorkspace;
  onUpdateWorkspace: (ws: StudentWorkspace) => Promise<void>;
  onNavigate: (section: NavSection) => void;
}

export function CareerTwinPage({
  workspace,
  onUpdateWorkspace,
  onNavigate,
}: CareerTwinPageProps) {
  const { twin, profile } = workspace;
  const [skillName, setSkillName] = useState('');
  const [skillLevel, setSkillLevel] = useState('45');

  const radarData = twin.skills.map((s) => ({
    skill: s.name.length > 18 ? `${s.name.slice(0, 16)}…` : s.name,
    current: s.currentLevel,
    target: s.targetLevel,
  }));

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!skillName.trim()) return;
    const today = new Date().toISOString().slice(0, 10);
    const level = Math.max(5, Math.min(100, Number(skillLevel) || 40));
    const newSkill = {
      id: `sk-${Date.now()}`,
      name: skillName.trim(),
      category: 'Self-Tracked',
      currentLevel: level,
      targetLevel: Math.max(level + 20, 80),
      importance: 'Core' as const,
      priority: 'Medium' as const,
      evidenceSource: 'Estimated: Student self-entry',
      lastUpdated: today,
    };
    setSkillName('');
    await onUpdateWorkspace({
      ...workspace,
      twin: {
        ...twin,
        skills: [...twin.skills, newSkill],
        evolutionLog: [
          {
            id: `ev-${Date.now()}`,
            date: today,
            event: `Added skill "${newSkill.name}" (${level}% est.)`,
            domain: 'Skills',
            deltaSummary: 'Manually added to Career Twin skill map.',
            readinessAfter: twin.readinessScore,
          },
          ...twin.evolutionLog,
        ],
      },
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800/80 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-indigo-400">Evolving Digital Career Profile</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            My AI Career Twin
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Updates automatically as you finish assessments, simulations, courses, projects, and interviews.
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-400">Estimated Readiness</p>
          <p className="font-mono text-3xl font-bold text-white tabular-nums">
            {twin.readinessScore}%
          </p>
        </div>
      </div>

      {/* My Career Identity */}
      <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-lg font-semibold text-white">My Career Identity</h2>
          <div className="text-xs text-slate-400">
            <span>{profile.educationLevel || 'Education not set'}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>Goal: {profile.targetCareerGoal}</span>
          </div>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-slate-200">{twin.identitySummary}</p>
        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-800 pt-4 text-xs text-slate-400 sm:grid-cols-3">
          <div>
            <span className="font-medium text-slate-300">Interests: </span>
            {profile.interests.length > 0 ? profile.interests.join(', ') : 'Not specified yet'}
          </div>
          <div>
            <span className="font-medium text-slate-300">Achievements: </span>
            {twin.achievements.length > 0 ? twin.achievements.join(' · ') : 'None logged yet'}
          </div>
          <div>
            <span className="font-medium text-slate-300">Projects & Simulations: </span>
            <span className="tabular-nums">
              {workspace.projects.filter((p) => p.status === 'Completed').length} completed projects ·{' '}
              {workspace.simulations.length} simulations
            </span>
          </div>
        </div>
      </div>

      {/* Skill Map & Strengths / Development Areas */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-6 lg:col-span-6">
          <h2 className="font-display text-lg font-semibold text-white">Skill Map (Estimated)</h2>
          <p className="mt-1 text-xs text-slate-400">
            Scores reflect available evidence from assessments, simulations, and self-reports.
          </p>
          {radarData.length >= 3 ? (
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#1E293B" />
                  <PolarAngleAxis dataKey="skill" stroke="#94A3B8" fontSize={11} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#475569" fontSize={10} />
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
            <div className="mt-6 rounded-lg border border-dashed border-slate-800 p-6 text-center text-xs text-slate-400">
              Add at least 3 skills below or run Career Discovery to render your Skill Map radar.
            </div>
          )}

          <form onSubmit={handleAddSkill} className="mt-4 flex flex-wrap gap-2 border-t border-slate-800 pt-4">
            <input
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              placeholder="Add skill (e.g., SQL, Figma)"
              className="flex-1 min-w-[160px] rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              min={5}
              max={100}
              value={skillLevel}
              onChange={(e) => setSkillLevel(e.target.value)}
              className="w-20 rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white tabular-nums"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-500 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Skill
            </button>
          </form>
        </div>

        <div className="space-y-6 lg:col-span-6">
          <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-6">
            <h2 className="font-display text-lg font-semibold text-white">
              Evidence-Backed Strengths
            </h2>
            {twin.strengths.length === 0 ? (
              <p className="mt-3 text-xs text-slate-400">
                Complete the Career Discovery Assessment to surface strengths.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-800/80">
                {twin.strengths.map((st, idx) => (
                  <div key={idx} className="py-3 first:pt-0 last:pb-0">
                    <p className="text-sm font-medium text-emerald-300">{st.title}</p>
                    <p className="mt-1 text-xs text-slate-400">{st.evidence}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-6">
            <h2 className="font-display text-lg font-semibold text-white">Development Areas</h2>
            {twin.developmentAreas.length === 0 ? (
              <p className="mt-3 text-xs text-slate-400">
                Development priorities appear after assessments or simulations.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-800/80">
                {twin.developmentAreas.map((da, idx) => (
                  <div key={idx} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-slate-100">{da.title}</p>
                      <span className="text-xs font-medium text-amber-400">
                        {da.priority} Priority
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{da.reason}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Career Compatibility */}
      <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-white">Career Compatibility</h2>
          <button
            onClick={() => onNavigate('discover')}
            className="text-xs font-medium text-blue-400 hover:text-blue-300 cursor-pointer"
          >
            Explore Paths →
          </button>
        </div>
        {twin.compatibility.length === 0 ? (
          <p className="mt-3 text-xs text-slate-400">
            Run Career Discovery to calculate compatibility across pathways.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            {twin.compatibility.map((c) => (
              <div key={c.career} className="rounded-lg border border-slate-800 bg-[#070B14] p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-white">{c.career}</h3>
                  <span className="font-mono text-sm font-semibold text-blue-400 tabular-nums">
                    {c.alignmentScore}%
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-emerald-400">{c.matchNote}</p>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">{c.reasoning}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Career Twin Evolution Timeline */}
      <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-6">
        <h2 className="font-display text-lg font-semibold text-white">Career Twin Evolution</h2>
        <p className="mt-1 text-xs text-slate-400">
          Chronological record of how your skills, goals, and readiness have shifted over time.
        </p>
        <div className="mt-5 divide-y divide-slate-800/80 border-t border-slate-800/80">
          {twin.evolutionLog.map((ev) => (
            <div key={ev.id} className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-medium text-slate-100">{ev.event}</p>
                <p className="mt-0.5 text-xs text-slate-400">
                  {ev.date} · {ev.domain} · {ev.deltaSummary}
                </p>
              </div>
              <span className="font-mono text-xs text-blue-400 tabular-nums shrink-0">
                Readiness: {ev.readinessAfter}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
