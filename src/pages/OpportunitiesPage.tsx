import React, { useState } from 'react';
import { Calendar, ExternalLink, Search, ShieldAlert } from 'lucide-react';
import { api } from '../services/api';
import type { ApplicationStatus, StudentWorkspace } from '../types';

interface OpportunitiesPageProps {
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

const TRACKER_STATUSES: ApplicationStatus[] = [
  'None',
  'Saved',
  'Planning to Apply',
  'Applied',
  'Shortlisted',
  'Interviewing',
  'Selected',
  'Rejected',
];

export function OpportunitiesPage({
  workspace,
  onUpdateWorkspace,
  onNotify,
}: OpportunitiesPageProps) {
  const [tab, setTab] = useState<'discover' | 'tracker' | 'safety'>('discover');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [beginnerOnly, setBeginnerOnly] = useState(false);
  const [freeOnly, setFreeOnly] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [groundedSources, setGroundedSources] = useState<{ title: string; uri: string }[]>([]);

  const [safetyText, setSafetyText] = useState('');
  const [checkingSafety, setCheckingSafety] = useState(false);
  const [safetyResult, setSafetyResult] = useState<{
    riskLevel: 'Low Indicators' | 'Moderate Caution' | 'High Caution';
    warningSigns: string[];
    verificationSteps: string[];
    saferNextSteps: string[];
    summary: string;
  } | null>(null);

  const handleLiveSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearching(true);
    try {
      const res = await api.searchOpportunities(
        searchQuery.trim() || `${workspace.profile.targetCareerGoal} student competitions scholarships`
      );
      await onUpdateWorkspace(res.workspace);
      setGroundedSources(res.groundedLinks || []);
      onNotify('Added web-grounded opportunity results matching your profile.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Opportunity search failed.', 'error');
    } finally {
      setSearching(false);
    }
  };

  const updateTrackerStatus = async (oppId: string, status: ApplicationStatus) => {
    const nextOpps = workspace.opportunities.map((o) =>
      o.id === oppId ? { ...o, trackerStatus: status } : o
    );
    await onUpdateWorkspace({ ...workspace, opportunities: nextOpps });
  };

  const handleSafetyCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!safetyText.trim()) return;
    setCheckingSafety(true);
    try {
      const res = await api.checkOpportunitySafety(safetyText);
      setSafetyResult(res.analysis);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Safety check failed.', 'error');
    } finally {
      setCheckingSafety(false);
    }
  };

  const filteredOpps = workspace.opportunities.filter((o) => {
    if (typeFilter !== 'All' && o.type !== typeFilter) return false;
    if (beginnerOnly && !o.beginnerFriendly) return false;
    if (freeOnly && o.costTier !== 'Free') return false;
    return true;
  });

  const trackedOpps = workspace.opportunities.filter((o) => o.trackerStatus !== 'None');

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800/80 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-emerald-400">Age-Appropriate & Verified</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            Opportunities
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Hackathons, Olympiads, fellowships, scholarships, and internships matched to your eligibility. Sample listings are clearly separated from live web-grounded searches.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-lg border border-slate-800 bg-[#0D1322] p-1 self-start">
          {(
            [
              { id: 'discover', label: 'Discover' },
              { id: 'tracker', label: `Application Tracker (${trackedOpps.length})` },
              { id: 'safety', label: 'Safety Checker' },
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

      {tab === 'discover' && (
        <div className="space-y-6">
          {/* Search + Filters */}
          <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-5 space-y-4">
            <form onSubmit={handleLiveSearch} className="flex flex-col gap-3 sm:flex-row">
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search live web opportunities (e.g., high school coding competitions India 2026, free AI fellowships)..."
                className="flex-1 rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white placeholder-slate-500"
              />
              <button
                type="submit"
                disabled={searching}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Search className="h-3.5 w-3.5" />
                {searching ? 'Searching Web...' : 'Live Search with Google'}
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2">
              {(
                ['All', 'Hackathon', 'Coding Competition', 'Ideathon', 'Internship', 'Scholarship', 'Fellowship'] as const
              ).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                    typeFilter === t
                      ? 'bg-blue-600 text-white'
                      : 'bg-[#070B14] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t}
                </button>
              ))}

              <label className="ml-auto flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={beginnerOnly}
                  onChange={(e) => setBeginnerOnly(e.target.checked)}
                  className="accent-blue-600"
                />
                Beginner-friendly
              </label>
              <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={freeOnly}
                  onChange={(e) => setFreeOnly(e.target.checked)}
                  className="accent-blue-600"
                />
                Free only
              </label>
            </div>
          </div>

          {groundedSources.length > 0 && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/15 p-4 text-xs">
              <p className="font-semibold text-emerald-300">Verified Web Sources Referenced:</p>
              <div className="mt-2 flex flex-wrap gap-3">
                {groundedSources.map((src, i) => (
                  <a
                    key={i}
                    href={safeHref(src.uri)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-400 hover:underline"
                  >
                    {src.title}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Cards */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {filteredOpps.map((opp) => (
              <div
                key={opp.id}
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0D1322] p-6 space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] text-slate-400">
                        {opp.type} · {opp.locationOrOnline} · {opp.costTier} ·{' '}
                        <span className={opp.isSampleDemo ? 'text-amber-400' : 'text-emerald-400'}>
                          {opp.sourceLabel}
                        </span>
                      </p>
                      <h2 className="mt-1 font-display text-lg font-semibold text-white">
                        {opp.name}
                      </h2>
                      <p className="text-xs text-slate-400">{opp.organization}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-lg font-semibold text-blue-400 tabular-nums">
                        {opp.matchScore}%
                      </p>
                      <p className="text-[10px] text-slate-500">Match</p>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-300">{opp.description}</p>

                  <div className="space-y-1.5 text-xs text-slate-400 border-t border-slate-800/80 pt-3">
                    <p>
                      <span className="font-medium text-slate-200">Eligibility: </span>
                      {opp.eligibility}
                    </p>
                    <p>
                      <span className="font-medium text-slate-200">Why it matches: </span>
                      {opp.whyMatches}
                    </p>
                    <p>
                      <span className="font-medium text-slate-200">Deadline: </span>
                      {opp.deadline}
                    </p>
                    {opp.missingRequirements.length > 0 && (
                      <p className="text-amber-300/90">
                        <span className="font-medium">To prepare: </span>
                        {opp.missingRequirements.join(' · ')}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-slate-800 pt-4">
                  <select
                    value={opp.trackerStatus}
                    onChange={(e) =>
                      updateTrackerStatus(opp.id, e.target.value as ApplicationStatus)
                    }
                    className="rounded-lg border border-slate-700 bg-[#070B14] px-3 py-1.5 text-xs text-white"
                  >
                    {TRACKER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st === 'None' ? 'Track Application...' : st}
                      </option>
                    ))}
                  </select>

                  <a
                    href={safeHref(opp.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300"
                  >
                    Official Page
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'tracker' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Calendar className="h-4 w-4 text-amber-400" />
              Deadline Reminders & Application Pipeline
            </div>
            {trackedOpps.length === 0 ? (
              <p className="mt-4 text-xs text-slate-400">
                Save or mark an opportunity in the Discover tab to track it here.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="py-2 pr-4 font-medium">Opportunity</th>
                      <th className="py-2 pr-4 font-medium">Type</th>
                      <th className="py-2 pr-4 font-medium">Deadline</th>
                      <th className="py-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {trackedOpps.map((o) => (
                      <tr key={o.id}>
                        <td className="py-3 pr-4 font-medium text-white">{o.name}</td>
                        <td className="py-3 pr-4 text-slate-400">{o.type}</td>
                        <td className="py-3 pr-4 text-amber-300">{o.deadline}</td>
                        <td className="py-3">
                          <select
                            value={o.trackerStatus}
                            onChange={(e) =>
                              updateTrackerStatus(o.id, e.target.value as ApplicationStatus)
                            }
                            className="rounded border border-slate-700 bg-[#070B14] px-2.5 py-1 text-xs text-white"
                          >
                            {TRACKER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'safety' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSafetyCheck}
            className="rounded-xl border border-slate-800 bg-[#0D1322] p-6 space-y-4 lg:col-span-6"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <ShieldAlert className="h-4 w-4 text-amber-400" />
              Opportunity Safety Checker
            </div>
            <p className="text-xs text-slate-400">
              Paste an internship, job, or course message to check for red flags like registration fees, unrealistic salary promises, or unverified links.
            </p>
            <textarea
              rows={7}
              required
              value={safetyText}
              onChange={(e) => setSafetyText(e.target.value)}
              placeholder="Paste the full text or message of an opportunity listing..."
              className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              disabled={checkingSafety}
              className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-500 cursor-pointer disabled:opacity-60"
            >
              {checkingSafety ? 'Inspecting Indicators...' : 'Analyze Safety Indicators'}
            </button>
          </form>

          <div className="rounded-xl border border-slate-800 bg-[#0D1322] p-6 lg:col-span-6">
            {!safetyResult ? (
              <p className="text-xs text-slate-400">
                Analysis results will appear here. Note: AI analysis highlights risk indicators and verification steps—it never guarantees that an opportunity is safe or fraudulent.
              </p>
            ) : (
              <div className="space-y-4 text-xs">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <span className="font-semibold text-white">Risk Indicator Level</span>
                  <span
                    className={`font-semibold ${
                      safetyResult.riskLevel === 'High Caution'
                        ? 'text-rose-400'
                        : safetyResult.riskLevel === 'Moderate Caution'
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                    }`}
                  >
                    {safetyResult.riskLevel}
                  </span>
                </div>
                <p className="leading-relaxed text-slate-300">{safetyResult.summary}</p>
                <div>
                  <p className="font-semibold text-amber-300">Potential Warning Signs</p>
                  <ul className="mt-1 list-disc pl-4 space-y-1 text-slate-300">
                    {safetyResult.warningSigns.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-blue-300">Verification Steps</p>
                  <ul className="mt-1 list-disc pl-4 space-y-1 text-slate-300">
                    {safetyResult.verificationSteps.map((v, i) => (
                      <li key={i}>{v}</li>
                    ))}
                  </ul>
                </div>
                <p className="border-t border-slate-800 pt-3 text-[11px] text-slate-500">
                  Disclaimer: AI inspection is an advisory check only and cannot guarantee authenticity or safety.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
