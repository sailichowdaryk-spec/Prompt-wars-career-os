import React, { useRef, useState } from 'react';
import { Check, Cpu, Send, X } from 'lucide-react';
import { MarkdownText } from '../components/MarkdownText';
import { api } from '../services/api';
import type { StudentWorkspace } from '../types';

interface CareerAgentPageProps {
  workspace: StudentWorkspace;
  onUpdateWorkspace: (ws: StudentWorkspace) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const QUICK_PROMPTS = [
  'I want to become an AI engineer. I know basic Python, but I have never built a project.',
  'Create a 4-task daily plan for today fitting my study hours.',
  'Recommend a beginner project that improves my Career Twin skill gaps.',
  'Search for free student coding competitions or fellowships I am eligible for.',
];

export function CareerAgentPage({
  workspace,
  onUpdateWorkspace,
  onNotify,
}: CareerAgentPageProps) {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const handleSend = async (e?: React.FormEvent, overrideText?: string) => {
    e?.preventDefault();
    const text = (overrideText ?? input).trim();
    if (!text || sending) return;
    if (!overrideText) setInput('');
    setSending(true);
    try {
      const res = await api.sendAgentMessage(text);
      await onUpdateWorkspace(res.workspace);
      setTimeout(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
      }, 50);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Career Agent failed to respond.', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleToolDecision = async (
    messageId: string,
    actionId: string,
    decision: 'applied' | 'dismissed'
  ) => {
    setApplyingId(actionId);
    try {
      const res = await api.applyAgentTool(messageId, actionId, decision);
      await onUpdateWorkspace(res.workspace);
      onNotify(
        decision === 'applied'
          ? 'Approved and applied AI recommendation to your FUTURIX workspace.'
          : 'Dismissed proposed action.'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to execute action.', 'error');
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <div className="flex h-[calc(100vh-8.5rem)] min-h-[540px] flex-col space-y-4">
      <div className="flex flex-col justify-between gap-3 border-b border-slate-800/80 pb-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-blue-400">Central Career Orchestrator</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white">AI Career Agent</h1>
          <p className="mt-1 text-xs text-slate-400">
            Coordinates Discovery, Learning, Project Mentor, Opportunity, and Identity agents using your live Career Twin. Changes always ask your confirmation first.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400 shrink-0">
          <Cpu className="h-4 w-4 text-blue-400" />
          <span>Context: {workspace.profile.name} · Readiness {workspace.twin.readinessScore}%</span>
        </div>
      </div>

      {/* Chat Messages */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto rounded-xl border border-slate-800 bg-[#0D1322] p-5 space-y-5"
      >
        {workspace.agentMessages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-3xl rounded-xl border p-4 ${
                msg.role === 'user'
                  ? 'border-blue-500/30 bg-blue-600/15 text-slate-100'
                  : 'border-slate-800 bg-[#070B14] text-slate-200'
              }`}
            >
              <p className="mb-1.5 text-[11px] font-medium text-slate-400">
                {msg.role === 'user'
                  ? workspace.profile.name
                  : msg.agentUsed || 'Central Career Orchestrator'}
              </p>

              <MarkdownText content={msg.content} />

              {msg.toolActions && msg.toolActions.length > 0 && (
                <div className="mt-4 space-y-2.5 border-t border-slate-800 pt-3">
                  <p className="text-[11px] font-semibold text-blue-300">
                    Proposed FUTURIX Updates (Requires Your Approval)
                  </p>
                  {msg.toolActions.map((act) => (
                    <div
                      key={act.id}
                      className="flex flex-col justify-between gap-3 rounded-lg border border-slate-800 bg-[#0D1322] p-3 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-xs font-medium text-white">{act.summary}</p>
                        <p className="font-mono text-[10px] text-slate-400">Action: {act.name}</p>
                      </div>

                      {act.status === 'proposed' ? (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={applyingId === act.id}
                            onClick={() => handleToolDecision(msg.id, act.id, 'applied')}
                            className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer disabled:opacity-50"
                          >
                            <Check className="h-3.5 w-3.5" />
                            {applyingId === act.id ? 'Applying...' : 'Approve & Apply'}
                          </button>
                          <button
                            type="button"
                            disabled={applyingId === act.id}
                            onClick={() => handleToolDecision(msg.id, act.id, 'dismissed')}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                            Dismiss
                          </button>
                        </div>
                      ) : (
                        <span
                          className={`text-xs font-medium ${
                            act.status === 'applied' ? 'text-emerald-400' : 'text-slate-500'
                          }`}
                        >
                          {act.status === 'applied' ? 'Applied to Workspace' : 'Dismissed'}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {sending && (
          <div className="max-w-md rounded-xl border border-slate-800 bg-[#070B14] p-4 text-xs text-slate-400">
            Orchestrator is analyzing your Career Twin and preparing next steps...
          </div>
        )}
      </div>

      {/* Quick Prompts + Input */}
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => handleSend(undefined, q)}
              className="rounded-md border border-slate-800 bg-[#0D1322] px-2.5 py-1.5 text-[11px] text-slate-300 hover:border-slate-600 hover:text-white cursor-pointer text-left"
            >
              {q}
            </button>
          ))}
        </div>

        <form onSubmit={(e) => handleSend(e)} className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask your Career Agent about goals, roadmaps, skill gaps, projects, or opportunities..."
            className="flex-1 rounded-xl border border-slate-700 bg-[#0D1322] px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-500 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
          >
            <Send className="h-4 w-4" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
