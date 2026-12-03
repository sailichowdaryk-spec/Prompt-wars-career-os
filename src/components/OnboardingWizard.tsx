import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { api } from '../services/api';
import type { BudgetTier, LearningFocus, StudentProfile, StudentWorkspace } from '../types';

interface OnboardingWizardProps {
  initialProfile: StudentProfile;
  onComplete: (workspace: StudentWorkspace) => void;
}

function parseList(value: string): string[] {
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function OnboardingWizard({ initialProfile, onComplete }: OnboardingWizardProps) {
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState(initialProfile.name || '');
  const [age, setAge] = useState(initialProfile.age ? String(initialProfile.age) : '');
  const [educationLevel, setEducationLevel] = useState(
    initialProfile.educationLevel || 'High School'
  );
  const [yearOfStudy, setYearOfStudy] = useState(initialProfile.yearOfStudy || '');
  const [streamOrDegree, setStreamOrDegree] = useState(initialProfile.streamOrDegree || '');
  const [schoolOrCollege, setSchoolOrCollege] = useState(initialProfile.schoolOrCollege || '');
  const [country, setCountry] = useState(initialProfile.country || '');
  const [location, setLocation] = useState(initialProfile.location || '');

  const [enjoyedSubjects, setEnjoyedSubjects] = useState(initialProfile.enjoyedSubjects.join(', '));
  const [difficultSubjects, setDifficultSubjects] = useState(
    initialProfile.difficultSubjects.join(', ')
  );
  const [interests, setInterests] = useState(initialProfile.interests.join(', '));
  const [existingSkills, setExistingSkills] = useState(initialProfile.existingSkills.join(', '));
  const [hobbies, setHobbies] = useState(initialProfile.hobbies.join(', '));

  const [undecidedCareer, setUndecidedCareer] = useState(initialProfile.undecidedCareer);
  const [targetCareerGoal, setTargetCareerGoal] = useState(
    initialProfile.undecidedCareer ? '' : initialProfile.targetCareerGoal
  );
  const [careerAspirations, setCareerAspirations] = useState(
    initialProfile.careerAspirations || ''
  );

  const [learningStyle, setLearningStyle] = useState(
    initialProfile.learningStyle || 'Visual & interactive examples'
  );
  const [dailyStudyHours, setDailyStudyHours] = useState(
    String(initialProfile.dailyStudyHours || 1)
  );
  const [budgetTier, setBudgetTier] = useState<BudgetTier>(
    initialProfile.budgetTier || 'Low / Free Only'
  );
  const [preferredLanguage, setPreferredLanguage] = useState(
    initialProfile.preferredLanguage || 'English'
  );
  const [learningFocus, setLearningFocus] = useState<LearningFocus>(
    initialProfile.learningFocus || 'Project-based'
  );

  const handleFinish = async () => {
    if (!name.trim()) {
      setError('Please enter your name.');
      setStep(1);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload: Partial<StudentProfile> = {
        name: name.trim(),
        age: age ? Number(age) : null,
        educationLevel,
        yearOfStudy: yearOfStudy.trim(),
        streamOrDegree: streamOrDegree.trim(),
        schoolOrCollege: schoolOrCollege.trim(),
        country: country.trim(),
        location: location.trim(),
        enjoyedSubjects: parseList(enjoyedSubjects),
        difficultSubjects: parseList(difficultSubjects),
        interests: parseList(interests),
        existingSkills: parseList(existingSkills),
        hobbies: parseList(hobbies),
        undecidedCareer,
        targetCareerGoal: undecidedCareer
          ? 'Undecided — Exploring Paths'
          : targetCareerGoal.trim() || 'Undecided — Exploring Paths',
        careerAspirations: careerAspirations.trim(),
        learningStyle,
        dailyStudyHours: Math.max(0.5, Number(dailyStudyHours) || 1),
        budgetTier,
        preferredLanguage: preferredLanguage.trim() || 'English',
        learningFocus,
        onboardingCompleted: true,
      };
      const res = await api.saveProfile(payload);
      onComplete(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save onboarding.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070B14] px-4 py-12 text-slate-100">
      <div className="mx-auto max-w-2xl rounded-xl border border-slate-800 bg-[#0D1322] p-6 sm:p-8">
        <div className="flex items-center justify-between border-b border-slate-800 pb-5">
          <div>
            <p className="font-mono text-xs text-blue-400 tabular-nums">Step {step} of 4</p>
            <h1 className="mt-1 font-display text-2xl font-bold text-white">
              Personalize your FUTURIX
            </h1>
          </div>
          <button
            type="button"
            onClick={handleFinish}
            disabled={saving}
            className="text-xs font-medium text-slate-400 hover:text-white cursor-pointer"
          >
            Skip optional & finish
          </button>
        </div>

        <div className="mt-4 h-1.5 w-full rounded-full bg-slate-800">
          <div
            className="h-1.5 rounded-full bg-blue-600 transition-all"
            style={{ width: `${(step / 4) * 100}%` }}
          />
        </div>

        <div className="mt-6 space-y-5">
          {step === 1 && (
            <>
              <h2 className="font-display text-lg font-semibold text-white">
                01. Background & Education
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-300">Name *</label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">Age (optional)</label>
                  <input
                    type="number"
                    min={10}
                    max={80}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="e.g., 16"
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Current Education Level
                  </label>
                  <select
                    value={educationLevel}
                    onChange={(e) => setEducationLevel(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white"
                  >
                    <option value="Middle / High School">Middle / High School</option>
                    <option value="Completed Class 10 / Grade 10">Completed Class 10 / Grade 10</option>
                    <option value="Completed Class 12 / Grade 12">Completed Class 12 / Grade 12</option>
                    <option value="Undergraduate (Bachelor's)">Undergraduate (Bachelor&apos;s)</option>
                    <option value="Postgraduate (Master's)">Postgraduate (Master&apos;s)</option>
                    <option value="Recent Graduate / Self-Taught">Recent Graduate / Self-Taught</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Class / Year of Study
                  </label>
                  <input
                    value={yearOfStudy}
                    onChange={(e) => setYearOfStudy(e.target.value)}
                    placeholder="e.g., Class 11 or 2nd Year"
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">Stream or Degree</label>
                  <input
                    value={streamOrDegree}
                    onChange={(e) => setStreamOrDegree(e.target.value)}
                    placeholder="e.g., Science / B.Tech CS / Undecided"
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    School / College (optional)
                  </label>
                  <input
                    value={schoolOrCollege}
                    onChange={(e) => setSchoolOrCollege(e.target.value)}
                    placeholder="Optional"
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">Country</label>
                  <input
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="e.g., India, United States"
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">City / Location</label>
                  <input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g., Bengaluru"
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h2 className="font-display text-lg font-semibold text-white">
                02. Subjects, Interests & Skills
              </h2>
              <p className="text-xs text-slate-400">Separate multiple items with commas. Skip any optional field.</p>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Subjects You Enjoy
                  </label>
                  <input
                    value={enjoyedSubjects}
                    onChange={(e) => setEnjoyedSubjects(e.target.value)}
                    placeholder="e.g., Mathematics, Computer Science, Design"
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Subjects You Find Difficult (optional)
                  </label>
                  <input
                    value={difficultSubjects}
                    onChange={(e) => setDifficultSubjects(e.target.value)}
                    placeholder="e.g., Organic Chemistry, Memorization"
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">Interests</label>
                  <input
                    value={interests}
                    onChange={(e) => setInterests(e.target.value)}
                    placeholder="e.g., AI, UI/UX, Problem-solving, Sustainability"
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Existing Skills (even beginner level)
                  </label>
                  <input
                    value={existingSkills}
                    onChange={(e) => setExistingSkills(e.target.value)}
                    placeholder="e.g., Basic Python, Excel, Public Speaking"
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">Hobbies</label>
                  <input
                    value={hobbies}
                    onChange={(e) => setHobbies(e.target.value)}
                    placeholder="e.g., Chess, Digital sketching, Blogging"
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h2 className="font-display text-lg font-semibold text-white">
                03. Career Direction (No Pressure)
              </h2>
              <div className="rounded-lg border border-slate-700 bg-[#070B14] p-4">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={undecidedCareer}
                    onChange={(e) => setUndecidedCareer(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-600 accent-blue-600"
                  />
                  <div>
                    <span className="text-sm font-medium text-white">
                      I don&apos;t know what career I want yet.
                    </span>
                    <p className="mt-1 text-xs text-slate-400">
                      Recommended if you&apos;re still exploring. FUTURIX will help you test paths before locking a goal.
                    </p>
                  </div>
                </label>
              </div>

              {!undecidedCareer && (
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Target Career Goal
                  </label>
                  <input
                    value={targetCareerGoal}
                    onChange={(e) => setTargetCareerGoal(e.target.value)}
                    placeholder="e.g., AI Engineer, UI/UX Designer, Data Scientist"
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Career Aspirations or Questions (optional)
                </label>
                <textarea
                  rows={3}
                  value={careerAspirations}
                  onChange={(e) => setCareerAspirations(e.target.value)}
                  placeholder="Share anything you're curious about or hoping to achieve..."
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white"
                />
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <h2 className="font-display text-lg font-semibold text-white">
                04. Learning Style, Schedule & Budget
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Preferred Learning Style
                  </label>
                  <select
                    value={learningStyle}
                    onChange={(e) => setLearningStyle(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white"
                  >
                    <option value="Visual & interactive examples">Visual & interactive examples</option>
                    <option value="Video tutorials & guided walk-throughs">Video tutorials</option>
                    <option value="Reading documentation & books">Reading & documentation</option>
                    <option value="Hands-on trial and error">Hands-on trial and error</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Daily Available Study Time (hours)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="12"
                    value={dailyStudyHours}
                    onChange={(e) => setDailyStudyHours(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Learning Resource Budget
                  </label>
                  <select
                    value={budgetTier}
                    onChange={(e) => setBudgetTier(e.target.value as BudgetTier)}
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white"
                  >
                    <option value="Low / Free Only">Low / Free Only</option>
                    <option value="Moderate">Moderate (Affordable courses)</option>
                    <option value="Flexible">Flexible</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Preferred Language
                  </label>
                  <input
                    value={preferredLanguage}
                    onChange={(e) => setPreferredLanguage(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-300">
                    Preferred Approach
                  </label>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {(['Academic', 'Practical', 'Project-based'] as LearningFocus[]).map((focus) => (
                      <button
                        key={focus}
                        type="button"
                        onClick={() => setLearningFocus(focus)}
                        className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                          learningFocus === focus
                            ? 'border-blue-500 bg-blue-600/20 text-white'
                            : 'border-slate-700 bg-[#070B14] text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {focus}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {error && (
          <p className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </p>
        )}

        <div className="mt-8 flex items-center justify-between border-t border-slate-800 pt-5">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(4, s + 1))}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
            >
              Next Step
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={handleFinish}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer disabled:opacity-60"
            >
              <Check className="h-3.5 w-3.5" />
              {saving ? 'Saving Career Twin...' : 'Launch FUTURIX'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
