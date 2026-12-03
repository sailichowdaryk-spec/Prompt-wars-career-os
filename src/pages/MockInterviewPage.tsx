import React, { useRef, useState } from 'react';
import { Mic, MicOff, Play, Send } from 'lucide-react';
import { api } from '../services/api';
import type { MockInterviewSession, StudentWorkspace } from '../types';

interface MockInterviewPageProps {
  workspace: StudentWorkspace;
  onUpdateWorkspace: (ws: StudentWorkspace) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function MockInterviewPage({
  workspace,
  onUpdateWorkspace,
  onNotify,
}: MockInterviewPageProps) {
  const [targetCareer, setTargetCareer] = useState(workspace.profile.targetCareerGoal);
  const [jobRole, setJobRole] = useState('Junior / Student Candidate');
  const [experienceLevel, setExperienceLevel] = useState('Beginner / Student');
  const [interviewType, setInterviewType] = useState('Mixed (Technical + Behavioral)');
  const [difficulty, setDifficulty] = useState('Beginner-Friendly');
  const [starting, setStarting] = useState(false);

  const [activeSessionId, setActiveSessionId] = useState<string | null>(
    workspace.interviews[0]?.id || null
  );
  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({});
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);
  const [recordingQuestionId, setRecordingQuestionId] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  const handleStartSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setStarting(true);
    try {
      const res = await api.generateInterview({
        targetCareer,
        jobRole,
        experienceLevel,
        interviewType,
        difficulty,
      });
      await onUpdateWorkspace(res.workspace);
      setActiveSessionId(res.session.id);
      onNotify('Mock interview questions generated.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to start mock interview.', 'error');
    } finally {
      setStarting(false);
    }
  };

  const toggleVoiceInput = (questionId: string) => {
    if (!speechSupported) {
      onNotify('Voice recognition is not supported in this browser; please type your answer.', 'error');
      return;
    }
    if (recordingQuestionId === questionId) {
      recognitionRef.current?.stop();
      setRecordingQuestionId(null);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = 'en-US';
    rec.onresult = (ev) => {
      let transcript = '';
      for (let i = 0; i < ev.results.length; i++) {
        transcript += `${ev.results[i][0].transcript} `;
      }
      setDraftAnswers((prev) => ({
        ...prev,
        [questionId]: `${prev[questionId] ? `${prev[questionId]} ` : ''}${transcript.trim()}`,
      }));
    };
    rec.onerror = () => setRecordingQuestionId(null);
    rec.onend = () => setRecordingQuestionId(null);
    recognitionRef.current = rec;
    setRecordingQuestionId(questionId);
    rec.start();
  };

  const handleEvaluate = async (session: MockInterviewSession, questionId: string) => {
    const answer = (draftAnswers[questionId] || '').trim();
    if (!answer) return;
    setEvaluatingId(questionId);
    try {
      const res = await api.evaluateInterviewAnswer(session.id, questionId, answer);
      await onUpdateWorkspace(res.workspace);
      onNotify('Answer evaluated and logged to Career Twin.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Evaluation failed.', 'error');
    } finally {
      setEvaluatingId(null);
    }
  };

  const activeSession =
    workspace.interviews.find((s) => s.id === activeSessionId) || workspace.interviews[0] || null;

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-800/80 pb-6">
        <p className="text-xs font-medium text-blue-400">Practice & Structured Feedback</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
          Mock Interviews
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Practice technical, HR, behavioral, and situational questions by typing or speaking. Feedback evaluates answer content and structure—never claiming to judge personality or facial expressions from voice.
        </p>
      </div>

      {/* Session Configurator */}
      <form
        onSubmit={handleStartSession}
        className="rounded-xl border border-slate-800 bg-[#0D1322] p-6 space-y-4"
      >
        <h2 className="font-display text-lg font-semibold text-white">Start New Mock Interview</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="block text-xs font-medium text-slate-300">Target Career</label>
            <input
              value={targetCareer}
              onChange={(e) => setTargetCareer(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300">Role / Program</label>
            <input
              value={jobRole}
              onChange={(e) => setJobRole(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300">Experience Level</label>
            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white"
            >
              <option value="Beginner / Student">Beginner / Student</option>
              <option value="Internship Applicant">Internship Applicant</option>
              <option value="Entry-Level / Fresher">Entry-Level / Fresher</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300">Interview Type</label>
            <select
              value={interviewType}
              onChange={(e) => setInterviewType(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white"
            >
              <option value="Mixed (Technical + Behavioral)">Mixed (Tech + Behavioral)</option>
              <option value="Technical">Technical</option>
              <option value="HR & Motivation">HR & Motivation</option>
              <option value="Behavioral">Behavioral</option>
              <option value="Situational">Situational</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300">Difficulty</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-white"
            >
              <option value="Beginner-Friendly">Beginner-Friendly</option>
              <option value="Standard">Standard</option>
              <option value="Challenging">Challenging</option>
            </select>
          </div>
        </div>
        <button
          type="submit"
          disabled={starting}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer disabled:opacity-60"
        >
          <Play className="h-3.5 w-3.5" />
          {starting ? 'Generating Questions...' : 'Generate Mock Interview'}
        </button>
      </form>

      {/* Active Session + History */}
      {workspace.interviews.length > 0 && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-4">
            <h2 className="font-display text-sm font-semibold text-slate-300">Interview History</h2>
            {workspace.interviews.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveSessionId(s.id)}
                className={`w-full rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                  activeSession?.id === s.id
                    ? 'border-blue-500 bg-blue-600/10'
                    : 'border-slate-800 bg-[#0D1322] hover:border-slate-700'
                }`}
              >
                <p className="text-xs font-semibold text-white">{s.jobRole}</p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {s.interviewType} · {s.difficulty} · {s.createdAt}
                </p>
              </button>
            ))}
          </div>

          {activeSession && (
            <div className="space-y-5 lg:col-span-8">
              {activeSession.questions.map((q, idx) => (
                <div key={q.id} className="rounded-xl border border-slate-800 bg-[#0D1322] p-6 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-medium text-blue-400">
                        Question {idx + 1} · {q.category}
                      </p>
                      <h3 className="mt-1 font-display text-base font-semibold text-white">
                        {q.question}
                      </h3>
                    </div>
                  </div>

                  {q.evaluation ? (
                    <div className="space-y-4 border-t border-slate-800 pt-4 text-xs">
                      <p className="text-slate-300">
                        <span className="font-medium text-slate-100">Your Answer: </span>
                        {q.userAnswer}
                      </p>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 rounded-lg border border-slate-800 bg-[#070B14] p-3 text-center">
                        <div>
                          <p className="text-slate-400">Technical Accuracy</p>
                          <p className="mt-1 font-mono text-base font-semibold text-blue-400 tabular-nums">
                            {q.evaluation.technicalAccuracy}%
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-400">Problem-Solving</p>
                          <p className="mt-1 font-mono text-base font-semibold text-emerald-400 tabular-nums">
                            {q.evaluation.problemSolving}%
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-400">Structure</p>
                          <p className="mt-1 font-mono text-base font-semibold text-purple-400 tabular-nums">
                            {q.evaluation.structure}%
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-400">Clarity</p>
                          <p className="mt-1 font-mono text-base font-semibold text-amber-400 tabular-nums">
                            {q.evaluation.clarity}%
                          </p>
                        </div>
                      </div>
                      <div>
                        <p className="font-semibold text-amber-300">Areas to Improve</p>
                        <ul className="mt-1 list-disc pl-4 space-y-1 text-slate-300">
                          {q.evaluation.improvements.map((imp, i) => (
                            <li key={i}>{imp}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-lg border border-emerald-500/20 bg-emerald-950/15 p-3">
                        <p className="font-semibold text-emerald-300">Suggested Stronger Answer</p>
                        <p className="mt-1 leading-relaxed text-slate-200">
                          {q.evaluation.suggestedAnswer}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <textarea
                        rows={4}
                        value={draftAnswers[q.id] || ''}
                        onChange={(e) =>
                          setDraftAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                        }
                        placeholder="Type your response here or use Voice Input..."
                        className="w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-white"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => toggleVoiceInput(q.id)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                            recordingQuestionId === q.id
                              ? 'border-rose-500 bg-rose-500/20 text-rose-300'
                              : 'border-slate-700 text-slate-300 hover:text-white'
                          }`}
                        >
                          {recordingQuestionId === q.id ? (
                            <>
                              <MicOff className="h-3.5 w-3.5" />
                              Stop Voice Input
                            </>
                          ) : (
                            <>
                              <Mic className="h-3.5 w-3.5" />
                              {speechSupported ? 'Voice Input' : 'Voice (Unsupported)'}
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={evaluatingId === q.id || !(draftAnswers[q.id] || '').trim()}
                          onClick={() => handleEvaluate(activeSession, q.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer disabled:opacity-50"
                        >
                          <Send className="h-3.5 w-3.5" />
                          {evaluatingId === q.id ? 'Evaluating...' : 'Submit & Evaluate'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
