import React, { useState } from 'react';
import { Bell, Check, RotateCcw, Save } from 'lucide-react';
import { api } from '../services/api';
import type { BudgetTier, LearningFocus, StudentWorkspace } from '../types';

interface ProfileSettingsPageProps {
  workspace: StudentWorkspace;
  onUpdateWorkspace: (ws: StudentWorkspace) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function ProfileSettingsPage({
  workspace,
  onUpdateWorkspace,
  onNotify,
}: ProfileSettingsPageProps) {
  const p = workspace.profile;
  const [name, setName] = useState(p.name);
  const [age, setAge] = useState(p.age ? String(p.age) : '');
  const [educationLevel, setEducationLevel] = useState(p.educationLevel);
  const [yearOfStudy, setYearOfStudy] = useState(p.yearOfStudy);
  const [streamOrDegree, setStreamOrDegree] = useState(p.streamOrDegree);
  const [country, setCountry] = useState(p.country);
  const [location, setLocation] = useState(p.location);
  const [interests, setInterests] = useState(p.interests.join(', '));
  const [existingSkills, setExistingSkills] = useState(p.existingSkills.join(', '));
  const [targetCareerGoal, setTargetCareerGoal] = useState(p.targetCareerGoal);
  const [dailyStudyHours, setDailyStudyHours] = useState(String(p.dailyStudyHours));
  const [budgetTier, setBudgetTier] = useState<BudgetTier>(p.budgetTier);
  const [learningFocus, setLearningFocus] = useState<LearningFocus>(p.learningFocus);
  const [saving, setSaving] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.saveProfile({
        name: name.trim(),
        age: age ? Number(age) : null,
        educationLevel,
        yearOfStudy,
        streamOrDegree,
        country,
        location,
        interests: interests
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        existingSkills: existingSkills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        targetCareerGoal: targetCareerGoal.trim(),
        dailyStudyHours: Math.max(0.5, Number(dailyStudyHours) || 1),
        budgetTier,
        learningFocus,
      });
      await onUpdateWorkspace(res.workspace);
      onNotify('Saved profile and updated Career Twin.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleNotificationSetting = async (
    key: keyof StudentWorkspace['notificationSettings']
  ) => {
    await onUpdateWorkspace({
      ...workspace,
      notificationSettings: {
        ...workspace.notificationSettings,
        [key]: !workspace.notificationSettings[key],
      },
    });
  };

  const markAllNotificationsRead = async () => {
    await onUpdateWorkspace({
      ...workspace,
      notifications: workspace.notifications.map((n) => ({ ...n, read: true })),
    });
  };

  const handleResetDemo = async () => {
    try {
      const res = await api.resetDemo();
      await onUpdateWorkspace(res.workspace);
      onNotify("Reset Ananya's Demo workspace to initial state.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Demo reset failed.', 'error');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800/80 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-blue-400">Account, Preferences & Reports</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            Profile & Settings
          </h1>
        </div>
        {workspace.isDemo && (
          <button
            type="button"
            onClick={handleResetDemo}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs font-medium text-amber-300 hover:bg-amber-500/20 cursor-pointer self-start"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Ananya Demo Data
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Profile Form */}
        <form
          onSubmit={handleSaveProfile}
          className="rounded-xl border border-slate-800 bg-[#0D1322] p-6 space-y-4 lg:col-span-7"
        >
          <h2 className="font-display text-lg font-semibold text-white">Student Profile</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300">Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">Age</label>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">Education Level</label>
              <input
                value={educationLevel}
                onChange={(e) => setEducationLevel(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">Year of Study</label>
              <input
                value={yearOfStudy}
                onChange={(e) => setYearOfStudy(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">Stream / Degree</label>
              <input
                value={streamOrDegree}
                onChange={(e) => setStreamOrDegree(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">Country</label>
              <input
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">Location</label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">Daily Study Hours</label>
              <input
                type="number"
                step="0.5"
                value={dailyStudyHours}
                onChange={(e) => setDailyStudyHours(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">Budget Tier</label>
              <select
                value={budgetTier}
                onChange={(e) => setBudgetTier(e.target.value as BudgetTier)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white"
              >
                <option value="Low / Free Only">Low / Free Only</option>
                <option value="Moderate">Moderate</option>
                <option value="Flexible">Flexible</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">Learning Approach</label>
              <select
                value={learningFocus}
                onChange={(e) => setLearningFocus(e.target.value as LearningFocus)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white"
              >
                <option value="Academic">Academic</option>
                <option value="Practical">Practical</option>
                <option value="Project-based">Project-based</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300">Target Career Goal</label>
              <input
                value={targetCareerGoal}
                onChange={(e) => setTargetCareerGoal(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300">Interests</label>
              <input
                value={interests}
                onChange={(e) => setInterests(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300">Existing Skills</label>
              <input
                value={existingSkills}
                onChange={(e) => setExistingSkills(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : 'Save Profile & Sync Twin'}
          </button>
        </form>

        {/* Notifications & Weekly Report */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Bell className="h-4 w-4 text-blue-400" />
                Notification Center
              </div>
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="inline-flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 cursor-pointer"
              >
                <Check className="h-3 w-3" />
                Mark all read
              </button>
            </div>

            <div className="divide-y divide-slate-800/80">
              {workspace.notifications.map((n) => (
                <div key={n.id} className="py-2.5 text-xs">
                  <p className={n.read ? 'text-slate-400' : 'font-medium text-white'}>
                    {n.title}
                  </p>
                  <p className="mt-0.5 text-slate-500">
                    {n.createdAt} · {n.message}
                  </p>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-800 pt-4 space-y-2">
              <p className="text-xs font-medium text-slate-300">Notification Preferences</p>
              {(
                [
                  ['deadlines', 'Opportunity deadline reminders'],
                  ['dailyTasks', 'Daily Career GPS tasks'],
                  ['opportunities', 'New matching opportunities'],
                  ['roadmapUpdates', 'Roadmap milestone updates'],
                ] as const
              ).map(([k, label]) => (
                <label key={k} className="flex items-center justify-between text-xs text-slate-400 cursor-pointer">
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={workspace.notificationSettings[k]}
                    onChange={() => toggleNotificationSetting(k)}
                    className="accent-blue-600"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-6 space-y-3">
            <h2 className="font-display text-base font-semibold text-white">
              Weekly Progress Report
            </h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-slate-400">Tasks Completed</p>
                <p className="font-mono text-lg font-semibold text-white tabular-nums">
                  {workspace.weeklyStats.completedTasks}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Learning Hours</p>
                <p className="font-mono text-lg font-semibold text-blue-400 tabular-nums">
                  {workspace.weeklyStats.learningHours}h
                </p>
              </div>
              <div>
                <p className="text-slate-400">Skills Improved</p>
                <p className="font-mono text-lg font-semibold text-emerald-400 tabular-nums">
                  {workspace.weeklyStats.skillsImproved}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Opportunities Found</p>
                <p className="font-mono text-lg font-semibold text-purple-400 tabular-nums">
                  {workspace.weeklyStats.opportunitiesDiscovered}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
