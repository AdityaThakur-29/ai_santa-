import React, { useState } from 'react';
import {
  Gift,
  Copy,
  Check,
  Download,
  Calendar,
  CheckSquare,
  Square,
  HelpCircle,
  Eye,
  Code2,
  Palette,
  FileText,
  Terminal,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import type { OutputArtifact } from '../services/api.ts';

interface OutputPreviewProps {
  artifacts: OutputArtifact[];
  activeArtifactId?: string;
  onSelectArtifact: (id: string) => void;
  onTriggerFollowUp: (prompt: string) => void;
}

const FRIENDLY_TOOL_BADGES: Record<string, string> = {
  createStudyPlan: 'Study Schedule',
  generateQuiz: 'Practice Quiz',
  explainConcept: 'Simple Guide',
  createInvitation: 'Invitation Card',
  generateCaption: 'Social Captions',
  generateImage: 'Generated Image',
  debugCode: 'Code Fix',
  createReport: 'Summary Report',
};

export const OutputPreview: React.FC<OutputPreviewProps> = ({
  artifacts,
  activeArtifactId,
  onSelectArtifact,
  onTriggerFollowUp,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [completedTasks, setCompletedTasks] = useState<Record<string, boolean>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [showAnswerKey, setShowAnswerKey] = useState(false);
  const [htmlViewMode, setHtmlViewMode] = useState<'preview' | 'source'>('preview');

  if (artifacts.length === 0) {
    return (
      <div className="rounded-xl bg-[#111F42] border border-white/10 p-6 flex flex-col items-center justify-center text-center">
        <Gift className="w-8 h-8 text-[#F5C451] mb-3" />
        <h3 className="font-display text-base font-bold text-white mb-1">
          No Gift Opened Yet
        </h3>
        <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
          Send a wish to Santa and tap the gift box under the tree to open it on your table.
        </p>
      </div>
    );
  }

  const current =
    artifacts.find((a) => a.id === activeArtifactId) || artifacts[artifacts.length - 1];

  const handleCopy = async (text: string, idKey: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(idKey);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore
    }
  };

  const handleDownload = (artifact: OutputArtifact) => {
    const safeFileName = artifact.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 50);

    if (artifact.type === 'image') {
      const isSvg = artifact.content.startsWith('data:image/svg');
      const isJpg = artifact.content.endsWith('.jpg') || artifact.content.endsWith('.jpeg');
      const ext = isSvg ? 'svg' : isJpg ? 'jpg' : 'png';
      const link = document.createElement('a');
      link.href = artifact.content;
      link.download = `${safeFileName || 'santa-image'}.${ext}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    const isHtml = artifact.type === 'html';
    const isCode = artifact.type === 'code';
    const ext = isHtml ? 'html' : isCode ? 'txt' : 'md';
    const mime = isHtml ? 'text/html;charset=utf-8' : 'text/plain;charset=utf-8';

    const blob = new Blob([artifact.content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeFileName || 'santa-gift'}.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const toggleTask = (taskKey: string) => {
    setCompletedTasks((prev) => ({ ...prev, [taskKey]: !prev[taskKey] }));
  };

  const friendlyBadge = FRIENDLY_TOOL_BADGES[current.tool] || 'Santa Gift';

  return (
    <div className="space-y-4">
      {/* Multi-Gift Tabs (only when a wish generates 2+ items, like Study Plan + Quiz) */}
      {artifacts.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5 pb-1">
          {artifacts.map((art, index) => {
            const isSelected = art.id === current.id;
            return (
              <button
                key={art.id}
                type="button"
                onClick={() => onSelectArtifact(art.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#DC2626] text-white'
                    : 'bg-[#172854] text-slate-300 hover:text-white'
                }`}
              >
                <Gift className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {index + 1}. {art.title}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Clean Gift Header */}
      <div className="rounded-xl bg-[#132247] border border-white/10 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-[#F5C451] mb-0.5">
            {friendlyBadge}
          </span>
          <h3 className="font-display text-base sm:text-lg font-bold text-white leading-snug">
            {current.title}
          </h3>
          {current.subtitle && (
            <p className="text-xs text-slate-300 mt-0.5">{current.subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleCopy(current.content, current.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#0B1530] hover:bg-slate-900 text-slate-200 border border-white/10 transition-colors cursor-pointer"
          >
            {copiedId === current.id ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                <span className="text-[#16A34A]">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleDownload(current)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F5C451] hover:bg-[#eab338] text-[#0B1530] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Save</span>
          </button>
        </div>
      </div>

      {/* 1. STUDY PLAN RENDERER */}
      {current.type === 'plan' && current.data?.items && (
        <div className="space-y-3">
          {current.data.overview && (
            <div className="rounded-xl bg-[#111F42] border border-white/10 p-3.5 text-sm text-slate-200 leading-relaxed">
              {current.data.overview}
            </div>
          )}

          <div className="space-y-2.5">
            {(current.data.items as Array<any>).map((day) => {
              const dayTasks: string[] = Array.isArray(day.tasks) ? day.tasks : [];
              const doneCount = dayTasks.filter(
                (_, tIdx) => completedTasks[`${current.id}_d${day.dayNumber}_t${tIdx}`]
              ).length;

              return (
                <div
                  key={day.dayNumber}
                  className="rounded-xl bg-[#111F42] border border-white/10 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2 text-xs text-[#F5C451] font-semibold">
                      <Calendar className="w-3.5 h-3.5 text-[#22D3EE]" />
                      <span>
                        Day {day.dayNumber} · {day.weekday}, {day.dateStr}
                      </span>
                    </div>
                    <span className="text-xs text-slate-400">
                      {day.hours} hrs · {doneCount}/{dayTasks.length} done
                    </span>
                  </div>

                  <h4 className="font-display text-sm sm:text-base font-bold text-white mb-2">
                    {day.title}
                  </h4>

                  <ul className="space-y-1">
                    {dayTasks.map((taskText, tIdx) => {
                      const key = `${current.id}_d${day.dayNumber}_t${tIdx}`;
                      const isChecked = !!completedTasks[key];
                      return (
                        <li key={key}>
                          <button
                            type="button"
                            onClick={() => toggleTask(key)}
                            className="w-full text-left flex items-start gap-2 text-sm py-1 rounded hover:bg-white/5 px-1.5 transition-colors cursor-pointer"
                          >
                            {isChecked ? (
                              <CheckSquare className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                            )}
                            <span
                              className={
                                isChecked ? 'line-through text-slate-500' : 'text-slate-200'
                              }
                            >
                              {taskText}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. INTERACTIVE QUIZ RENDERER */}
      {current.type === 'quiz' && current.data?.questions && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 rounded-xl bg-[#111F42] border border-white/10 px-3.5 py-2.5">
            <span className="text-xs text-slate-300">
              Tap an answer to check right away
            </span>
            <button
              type="button"
              onClick={() => setShowAnswerKey((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-[#172854] hover:bg-[#1E346B] text-[#F5C451] cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{showAnswerKey ? 'Hide Answers' : 'Show All Answers'}</span>
            </button>
          </div>

          <div className="space-y-3">
            {(current.data.questions as Array<any>).map((q) => {
              const qKey = `${current.id}_${q.id}`;
              const selectedIdx = quizAnswers[qKey];
              const hasAnswered = typeof selectedIdx === 'number';
              const letters = ['A', 'B', 'C', 'D'];

              return (
                <div
                  key={qKey}
                  className="rounded-xl bg-[#111F42] border border-white/10 p-4 space-y-2.5"
                >
                  <h4 className="font-display text-sm font-bold text-white">
                    {q.number}. {q.question}
                  </h4>

                  <div className="grid grid-cols-1 gap-1.5">
                    {(q.options as string[]).map((opt, oIdx) => {
                      const isSelected = selectedIdx === oIdx;
                      const isCorrect = q.answerIndex === oIdx;
                      const showResult = hasAnswered || showAnswerKey;

                      let btnStyle =
                        'bg-[#0B1530] hover:bg-[#172854] border-white/10 text-slate-200';
                      if (showResult) {
                        if (isCorrect) {
                          btnStyle =
                            'bg-[#16A34A]/20 border-[#16A34A] text-white font-medium';
                        } else if (isSelected && !isCorrect) {
                          btnStyle = 'bg-[#DC2626]/20 border-[#DC2626] text-slate-200';
                        }
                      }

                      return (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() =>
                            setQuizAnswers((prev) => ({ ...prev, [qKey]: oIdx }))
                          }
                          className={`w-full text-left px-3 py-2 rounded-lg border text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${btnStyle}`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-[#F5C451]">
                              {letters[oIdx]}.
                            </span>
                            <span>{opt}</span>
                          </div>
                          {showResult && isCorrect && (
                            <span className="text-xs font-semibold text-[#16A34A] shrink-0">
                              ✓ Correct
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {(hasAnswered || showAnswerKey) && (
                    <div className="rounded-lg bg-[#0B1530] p-2.5 text-xs text-slate-300 leading-relaxed">
                      <span className="font-semibold text-[#22D3EE]">Why: </span>
                      {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. HTML INVITATION RENDERER */}
      {current.type === 'html' && (
        <div className="space-y-3">
          <div className="rounded-xl bg-[#111F42] border border-white/10 p-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs text-slate-200">
              <Palette className="w-4 h-4 text-[#F5C451]" />
              <span>Change color theme:</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { label: 'Blue & Gold', prompt: 'Change the invitation to blue and gold.' },
                { label: 'Crimson & Gold', prompt: 'Change the invitation to crimson and gold.' },
                { label: 'Emerald & Gold', prompt: 'Change the invitation to emerald green and gold.' },
                { label: 'Winter Cyan', prompt: 'Change the invitation to winter cyan and frost.' },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onTriggerFollowUp(preset.prompt)}
                  className="px-2.5 py-1 rounded-md text-xs font-medium bg-[#172854] hover:bg-[#1E346B] text-slate-200 border border-white/10 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end">
            <div className="flex items-center gap-1 bg-[#111F42] p-1 rounded-lg border border-white/10">
              <button
                type="button"
                onClick={() => setHtmlViewMode('preview')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                  htmlViewMode === 'preview'
                    ? 'bg-[#172854] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Card View</span>
              </button>
              <button
                type="button"
                onClick={() => setHtmlViewMode('source')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                  htmlViewMode === 'source'
                    ? 'bg-[#172854] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>HTML Code</span>
              </button>
            </div>
          </div>

          {htmlViewMode === 'preview' ? (
            <div className="rounded-xl overflow-hidden border border-white/15 bg-[#0B1530] h-[440px]">
              <iframe
                title={current.title}
                sandbox=""
                srcDoc={current.content}
                className="w-full h-full border-0"
              />
            </div>
          ) : (
            <pre className="rounded-xl bg-[#111F42] border border-white/10 p-4 text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed">
              <code>{current.content}</code>
            </pre>
          )}
        </div>
      )}

      {/* 4. CODE DEBUGGER RENDERER */}
      {current.type === 'code' && (
        <div className="space-y-3">
          {current.data?.rootCause && (
            <div className="rounded-xl bg-[#111F42] border border-white/10 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#F5C451]">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>What went wrong</span>
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">{current.data.rootCause}</p>

              {Array.isArray(current.data.bugsFound) && current.data.bugsFound.length > 0 && (
                <ul className="pt-1 space-y-1 text-xs text-slate-300 list-disc list-inside">
                  {current.data.bugsFound.map((b: string, i: number) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="rounded-xl bg-[#111F42] border border-white/10 overflow-hidden">
            <div className="px-4 py-2 bg-white/5 border-b border-white/10 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-slate-200 font-medium">
                <Terminal className="w-3.5 h-3.5 text-[#22D3EE]" />
                <span>Fixed Code</span>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(current.content, `${current.id}_code`)}
                className="text-[#F5C451] hover:underline cursor-pointer"
              >
                {copiedId === `${current.id}_code` ? 'Copied!' : 'Copy Code'}
              </button>
            </div>
            <pre className="p-4 text-xs sm:text-sm font-mono text-emerald-300 overflow-x-auto leading-relaxed">
              <code>{current.content}</code>
            </pre>
          </div>
        </div>
      )}

      {/* 5. DOCUMENT / TEXT RENDERER */}
      {(current.type === 'document' || current.type === 'text') && (
        <div className="space-y-3">
          {current.tool === 'generateCaption' && Array.isArray(current.data?.variants) ? (
            <div className="space-y-2.5">
              {(current.data.variants as Array<any>).map((v) => (
                <div
                  key={v.variantNumber}
                  className="rounded-xl bg-[#111F42] border border-white/10 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#F5C451]">
                      Option {v.variantNumber} · {v.angle}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(v.text, `${current.id}_v${v.variantNumber}`)}
                      className="text-[#22D3EE] hover:underline cursor-pointer font-medium"
                    >
                      {copiedId === `${current.id}_v${v.variantNumber}` ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
                    {v.text}
                  </p>
                </div>
              ))}
            </div>
          ) : current.tool === 'explainConcept' && current.data?.summary ? (
            <div className="space-y-3">
              <div className="rounded-xl bg-[#111F42] border border-white/10 p-4">
                <div className="text-xs font-semibold text-[#22D3EE] mb-1">In Simple Terms</div>
                <p className="text-sm text-slate-200 leading-relaxed">{current.data.summary}</p>
              </div>

              {current.data.analogy && (
                <div className="rounded-xl bg-[#172854]/60 border border-[#F5C451]/30 p-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F5C451] mb-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Easy Analogy</span>
                  </div>
                  <p className="text-sm text-slate-100 leading-relaxed">
                    &ldquo;{current.data.analogy}&rdquo;
                  </p>
                </div>
              )}

              {Array.isArray(current.data.keyPoints) && (
                <div className="rounded-xl bg-[#111F42] border border-white/10 p-4">
                  <div className="text-xs font-semibold text-[#22D3EE] mb-1.5">Key Takeaways</div>
                  <ul className="space-y-1.5 text-sm text-slate-200 list-disc list-inside">
                    {current.data.keyPoints.map((kp: string, idx: number) => (
                      <li key={idx}>{kp}</li>
                    ))}
                  </ul>
                </div>
              )}

              {current.data.example && (
                <div className="rounded-xl bg-[#111F42] border border-white/10 p-4">
                  <div className="text-xs font-semibold text-[#16A34A] mb-1">Example</div>
                  <p className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
                    {current.data.example}
                  </p>
                </div>
              )}
            </div>
          ) : current.tool === 'createReport' && current.data?.executiveSummary ? (
            <div className="space-y-3">
              <div className="rounded-xl bg-[#111F42] border border-white/10 p-4">
                <div className="text-xs font-semibold text-[#F5C451] mb-1">Summary</div>
                <p className="text-sm text-slate-200 leading-relaxed">
                  {current.data.executiveSummary}
                </p>
              </div>

              {Array.isArray(current.data.sections) &&
                current.data.sections.map((sec: any, idx: number) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-[#111F42] border border-white/10 p-4 space-y-1.5"
                  >
                    <h4 className="font-display text-sm sm:text-base font-bold text-white">
                      {sec.heading}
                    </h4>
                    <p className="text-sm text-slate-300 leading-relaxed">{sec.body}</p>
                    {Array.isArray(sec.keyMetricsOrFacts) &&
                      sec.keyMetricsOrFacts.length > 0 && (
                        <ul className="pt-1 space-y-1 text-xs text-slate-300 list-disc list-inside">
                          {sec.keyMetricsOrFacts.map((fact: string, fIdx: number) => (
                            <li key={fIdx}>{fact}</li>
                          ))}
                        </ul>
                      )}
                  </div>
                ))}

              <div className="rounded-lg bg-[#111F42] border border-white/10 px-3 py-2 text-xs text-slate-400 flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-[#F5C451] shrink-0" />
                <span>
                  {current.data.disclaimer || 'Generated from model knowledge — not live-verified.'}
                </span>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-[#111F42] border border-white/10 p-4 text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
              {current.content}
            </div>
          )}
        </div>
      )}

      {/* 6. GENERATED IMAGE RENDERER */}
      {current.type === 'image' && (
        <div className="space-y-3">
          <div className="rounded-xl overflow-hidden border border-white/15 bg-[#071026] flex items-center justify-center p-2">
            <img
              src={current.content}
              alt={current.title}
              referrerPolicy="no-referrer"
              className="max-h-[440px] w-auto max-w-full rounded-lg object-contain shadow-lg"
            />
          </div>

          {typeof current.data?.prompt === 'string' && (
            <div className="rounded-xl bg-[#111F42] border border-white/10 p-3.5 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-slate-300">
                <span className="font-semibold text-[#F5C451]">Prompt: </span>
                <span>{String(current.data.prompt)}</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  {
                    label: '16:9 Widescreen',
                    prompt: `Generate a 16:9 widescreen image of ${String(current.data.prompt)}`,
                  },
                  {
                    label: '3D Winter Style',
                    prompt: `Generate an image of ${String(current.data.prompt)} in 3D animated winter movie style`,
                  },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onTriggerFollowUp(preset.prompt)}
                    className="px-2.5 py-1 rounded-md text-xs font-medium bg-[#172854] hover:bg-[#1E346B] text-slate-200 border border-white/10 cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
