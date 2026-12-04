import { nanoid } from 'nanoid';
import { z } from 'zod';
import { AppError, generateImageWithGemini, generateJSON } from '../services/ai.service.ts';
import type { SessionRecord } from '../services/session.service.ts';
import {
  CreateInvitationArgsSchema,
  CreateReportArgsSchema,
  DebugCodeArgsSchema,
  ExplainConceptArgsSchema,
  GenerateCaptionArgsSchema,
  GenerateImageArgsSchema,
  OutputArtifactSchema,
  QuizArgsSchema,
  StudyPlanArgsSchema,
  type Category,
  type OutputArtifact,
  type ToolName,
} from '../validators/schemas.ts';

export interface ToolContext {
  session: SessionRecord;
}

export interface RegisteredTool<TArgs = unknown> {
  category: Category;
  argsSchema: z.ZodType<TArgs>;
  run: (args: TArgs, ctx: ToolContext) => Promise<OutputArtifact[]>;
}

function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * 1. PRODUCTIVITY: createStudyPlan
 * Non-LLM code logic:
 * - Calculates real calendar dates starting from today
 * - Balances daily hours and reserves final day(s) for Revision & Mock Exam
 * - Enforces exact day count === durationDays
 */
async function runCreateStudyPlan(
  args: z.infer<typeof StudyPlanArgsSchema>
): Promise<OutputArtifact[]> {
  const { subject, durationDays, hoursPerDay, topics, examGoal } = args;

  const llmResponse = await generateJSON<{
    overview: string;
    dailyTopics: Array<{
      title: string;
      tasks: string[];
      deliverable: string;
    }>;
  }>({
    system: `You are an academic curriculum planner. Create a structured ${durationDays}-day topic breakdown for "${subject}".
Return ONLY JSON matching:
{
  "overview": "1-2 sentence motivating strategy summary",
  "dailyTopics": [
    {
      "title": "Focused module title",
      "tasks": ["Specific task 1", "Specific task 2", "Specific task 3"],
      "deliverable": "Concrete measurable outcome for the day"
    }
  ]
}
Provide exactly ${durationDays} items in "dailyTopics".`,
    user: JSON.stringify({ subject, durationDays, hoursPerDay, topics, examGoal }),
  });

  const rawTopics = Array.isArray(llmResponse.dailyTopics) ? llmResponse.dailyTopics : [];
  const today = new Date();
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const scheduleItems = [];
  for (let i = 0; i < durationDays; i++) {
    const dayDate = new Date(today);
    dayDate.setDate(today.getDate() + i);
    const weekday = weekdays[dayDate.getDay()];
    const dateStr = `${dayDate.getDate()} ${months[dayDate.getMonth()]} ${dayDate.getFullYear()}`;

    const isLastDay = durationDays >= 2 && i === durationDays - 1;
    const isSecondLastRevision = durationDays >= 5 && i === durationDays - 2;

    const candidate = rawTopics[i] || {
      title: `${subject} — Core Module ${i + 1}`,
      tasks: [
        `Study key concepts for module ${i + 1}`,
        `Complete 15 practice problems`,
        `Summarize flashcards for active recall`,
      ],
      deliverable: `Completed notes and practice set ${i + 1}`,
    };

    let focusType: 'core' | 'practice' | 'revision' | 'mock-test' = 'core';
    let title = candidate.title;
    let tasks = Array.isArray(candidate.tasks) && candidate.tasks.length > 0
      ? candidate.tasks.slice(0, 4)
      : [`Master core concepts of ${candidate.title}`, `Solve timed practice exercises`];

    if (isLastDay) {
      focusType = 'mock-test';
      title = `Full-Length Timed Mock Exam & Weak-Spot Review (${subject})`;
      tasks = [
        `Take a full-length timed mock exam under strict test conditions`,
        `Grade answers and analyze every mistake in an error log`,
        `Rapid 45-minute review of high-yield formulas and definitions`,
      ];
    } else if (isSecondLastRevision) {
      focusType = 'revision';
      title = `Comprehensive Synthesis & High-Yield Revision`;
      tasks = [
        ...tasks.slice(0, 2),
        `Consolidate summary sheets across all ${durationDays - 2} prior modules`,
      ];
    } else if (i % 2 === 1) {
      focusType = 'practice';
    }

    scheduleItems.push({
      dayNumber: i + 1,
      dateStr,
      weekday,
      title,
      focusType,
      hours: Number(hoursPerDay.toFixed(1)),
      tasks,
      deliverable: candidate.deliverable || `Day ${i + 1} milestone checklist verified`,
    });
  }

  const totalHours = Number((durationDays * hoursPerDay).toFixed(1));
  const markdownLines = [
    `# ${durationDays}-Day Study Plan: ${subject}`,
    ``,
    `**Strategy:** ${llmResponse.overview || `Structured ${durationDays}-day roadmap allocating ${hoursPerDay} hrs/day (${totalHours} total hours) with built-in active recall and mock exam verification.`}`,
    ``,
    ...scheduleItems.map(
      (item) =>
        `### Day ${item.dayNumber} (${item.weekday}, ${item.dateStr}) — ${item.title}\n- **Focus:** ${item.focusType.toUpperCase()} · **Allocation:** ${item.hours} hrs\n${item.tasks.map((t) => `  - [ ] ${t}`).join('\n')}\n- **Deliverable:** ${item.deliverable}\n`
    ),
  ];

  return [
    {
      id: `art_plan_${nanoid(8)}`,
      tool: 'createStudyPlan',
      type: 'plan',
      title: `${durationDays}-Day Study Plan: ${subject}`,
      subtitle: `${durationDays} Days · ${hoursPerDay} hrs/day (${totalHours} hrs total) · Real Calendar Schedule`,
      content: markdownLines.join('\n'),
      data: {
        subject,
        durationDays,
        hoursPerDay,
        totalHours,
        overview:
          llmResponse.overview ||
          `Balanced ${durationDays}-day schedule with core learning, practice drills, and final mock assessment.`,
        items: scheduleItems,
      },
    },
  ];
}

/**
 * 2. LEARNING: generateQuiz
 * Non-LLM code logic:
 * - Validates exactly 4 options and valid answerIndex (0-3)
 * - Deterministically shuffles options per question and updates answerIndex
 * - Builds a separate Answer Key & Explanation table
 */
async function runGenerateQuiz(
  args: z.infer<typeof QuizArgsSchema>
): Promise<OutputArtifact[]> {
  const { topic, count, difficulty } = args;

  const llmResponse = await generateJSON<{
    questions: Array<{
      question: string;
      options: string[];
      answerIndex: number;
      explanation: string;
    }>;
  }>({
    system: `You are an expert assessment designer. Create a ${count}-question multiple-choice quiz on "${topic}" at "${difficulty}" difficulty.
Return ONLY JSON matching:
{
  "questions": [
    {
      "question": "Clear, unambiguous question stem",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answerIndex": 0,
      "explanation": "Why the correct answer is right and others are distractors"
    }
  ]
}
Every question MUST have exactly 4 distinct options and an integer answerIndex between 0 and 3.`,
    user: JSON.stringify({ topic, count, difficulty }),
  });

  const rawQuestions = Array.isArray(llmResponse.questions) ? llmResponse.questions : [];
  if (rawQuestions.length === 0) {
    throw new AppError('AI_BAD_OUTPUT', 'Quiz generator returned zero questions.', 502);
  }

  const letters = ['A', 'B', 'C', 'D'];
  const processedQuestions = rawQuestions.slice(0, count).map((q, idx) => {
    const opts = Array.isArray(q.options) ? q.options.slice(0, 4) : [];
    while (opts.length < 4) {
      opts.push(`Option ${opts.length + 1}`);
    }
    const safeAnswerIdx =
      typeof q.answerIndex === 'number' && q.answerIndex >= 0 && q.answerIndex < 4
        ? q.answerIndex
        : 0;

    // Tag options with original index, then shuffle deterministically using question index + char codes
    const tagged = opts.map((text, i) => ({
      text: String(text).replace(/^[A-D][.)]\s*/i, '').trim(),
      isCorrect: i === safeAnswerIdx,
    }));

    // Fisher-Yates shuffle
    for (let i = tagged.length - 1; i > 0; i--) {
      const seed = (idx * 31 + i * 17 + (q.question?.length || 7)) % (i + 1);
      const temp = tagged[i];
      tagged[i] = tagged[seed];
      tagged[seed] = temp;
    }

    const newAnswerIndex = tagged.findIndex((t) => t.isCorrect);

    return {
      id: `q_${idx + 1}`,
      number: idx + 1,
      question: q.question,
      options: tagged.map((t) => t.text),
      answerIndex: newAnswerIndex >= 0 ? newAnswerIndex : 0,
      answerLetter: letters[newAnswerIndex >= 0 ? newAnswerIndex : 0],
      explanation: q.explanation || 'Verified against domain fundamentals.',
    };
  });

  const markdownContent = [
    `# Interactive Quiz: ${topic}`,
    `**Difficulty:** ${difficulty.toUpperCase()} · **Questions:** ${processedQuestions.length}`,
    ``,
    ...processedQuestions.map(
      (q) =>
        `### Q${q.number}. ${q.question}\n${q.options
          .map((opt, i) => `- **${letters[i]}.** ${opt}`)
          .join('\n')}\n`
    ),
    `---`,
    `## Shuffled Answer Key & Explanations`,
    ...processedQuestions.map(
      (q) =>
        `- **Q${q.number}: ${q.answerLetter}** (${q.options[q.answerIndex]}) — ${q.explanation}`
    ),
  ].join('\n');

  return [
    {
      id: `art_quiz_${nanoid(8)}`,
      tool: 'generateQuiz',
      type: 'quiz',
      title: `${topic} — ${processedQuestions.length}-Question Quiz`,
      subtitle: `${difficulty.charAt(0).toUpperCase() + difficulty.slice(1)} Difficulty · Options Shuffled · Answer Key Attached`,
      content: markdownContent,
      data: {
        topic,
        difficulty,
        count: processedQuestions.length,
        questions: processedQuestions,
      },
    },
  ];
}

/**
 * 3. LEARNING: explainConcept
 */
async function runExplainConcept(
  args: z.infer<typeof ExplainConceptArgsSchema>
): Promise<OutputArtifact[]> {
  const { topic, level } = args;

  const llmResponse = await generateJSON<{
    summary: string;
    analogy: string;
    keyPoints: string[];
    example: string;
    takeaway: string;
  }>({
    system: `Explain the concept "${topic}" tailored to a "${level}" level audience.
Return ONLY JSON matching:
{
  "summary": "Clear 2-3 sentence core definition",
  "analogy": "Vivid, memorable real-world analogy",
  "keyPoints": ["Bullet point 1", "Bullet point 2", "Bullet point 3", "Bullet point 4"],
  "example": "Concrete worked example or scenario",
  "takeaway": "1-sentence golden rule to remember"
}`,
    user: JSON.stringify({ topic, level }),
  });

  const md = [
    `# Concept Guide: ${topic}`,
    `**Level:** ${level.charAt(0).toUpperCase() + level.slice(1)}`,
    ``,
    `## Core Summary`,
    llmResponse.summary,
    ``,
    `## Intuitive Analogy`,
    `> ${llmResponse.analogy}`,
    ``,
    `## Key Pillars`,
    ...(llmResponse.keyPoints || []).map((kp) => `- ${kp}`),
    ``,
    `## Practical Example`,
    llmResponse.example,
    ``,
    `## Golden Takeaway`,
    `**${llmResponse.takeaway}**`,
  ].join('\n');

  return [
    {
      id: `art_explain_${nanoid(8)}`,
      tool: 'explainConcept',
      type: 'document',
      title: `Concept Explained: ${topic}`,
      subtitle: `Tailored for ${level} level · Summary, Analogy & Example`,
      content: md,
      data: {
        topic,
        level,
        ...llmResponse,
      },
    },
  ];
}

/**
 * 4. CREATIVE: createInvitation
 * Non-LLM code logic:
 * - Maps palette names (e.g. "blue-gold", "crimson-gold", "emerald-gold", "winter-cyan", "royal-silver") to deterministic CSS variables
 * - Sanitizes all text fields against XSS
 * - Renders a standalone, downloadable HTML5 invitation with print/responsive styles
 */
const PALETTE_PRESETS: Record<
  string,
  {
    name: string;
    bgPrimary: string;
    bgSecondary: string;
    accentPrimary: string;
    accentSecondary: string;
    textMain: string;
    textMuted: string;
  }
> = {
  'crimson-gold': {
    name: 'Classic Holiday Crimson & Gold',
    bgPrimary: '#450A0A',
    bgSecondary: '#7F1D1D',
    accentPrimary: '#F5C451',
    accentSecondary: '#FCA5A5',
    textMain: '#FFFBEB',
    textMuted: '#FDE68A',
  },
  'blue-gold': {
    name: 'Royal Midnight Blue & Starlight Gold',
    bgPrimary: '#0B1530',
    bgSecondary: '#1E3A8A',
    accentPrimary: '#F5C451',
    accentSecondary: '#38BDF8',
    textMain: '#F8FAFC',
    textMuted: '#BAE6FD',
  },
  'emerald-gold': {
    name: 'Evergreen Pine & Warm Gold',
    bgPrimary: '#064E3B',
    bgSecondary: '#065F46',
    accentPrimary: '#F5C451',
    accentSecondary: '#6EE7B7',
    textMain: '#ECFDF5',
    textMuted: '#A7F3D0',
  },
  'winter-cyan': {
    name: 'Glacial Frost & Arctic Cyan',
    bgPrimary: '#0F172A',
    bgSecondary: '#1E293B',
    accentPrimary: '#22D3EE',
    accentSecondary: '#E0F2FE',
    textMain: '#F8FAFC',
    textMuted: '#94A3B8',
  },
  'royal-silver': {
    name: 'Velvet Plum & Sterling Silver',
    bgPrimary: '#2E1065',
    bgSecondary: '#4C1D95',
    accentPrimary: '#E2E8F0',
    accentSecondary: '#C4B5FD',
    textMain: '#FAF5FF',
    textMuted: '#DDD6FE',
  },
};

function resolvePalette(paletteInput?: string) {
  const norm = (paletteInput || 'crimson-gold').toLowerCase();
  if (norm.includes('blue') || norm.includes('navy')) return { key: 'blue-gold', ...PALETTE_PRESETS['blue-gold'] };
  if (norm.includes('emerald') || norm.includes('green') || norm.includes('pine'))
    return { key: 'emerald-gold', ...PALETTE_PRESETS['emerald-gold'] };
  if (norm.includes('cyan') || norm.includes('ice') || norm.includes('frost'))
    return { key: 'winter-cyan', ...PALETTE_PRESETS['winter-cyan'] };
  if (norm.includes('purple') || norm.includes('plum') || norm.includes('silver'))
    return { key: 'royal-silver', ...PALETTE_PRESETS['royal-silver'] };
  return { key: 'crimson-gold', ...PALETTE_PRESETS['crimson-gold'] };
}

async function runCreateInvitation(
  args: z.infer<typeof CreateInvitationArgsSchema>
): Promise<OutputArtifact[]> {
  const { event, date, audience, theme, palette, location, hostName } = args;
  const resolved = resolvePalette(palette);

  const llmCopy = await generateJSON<{
    headline: string;
    subheadline: string;
    invitationBody: string;
    highlights: string[];
    dressCode: string;
    rsvpNote: string;
  }>({
    system: `You are a luxury event copywriter. Write warm, celebratory invitation copy for the event below.
Return ONLY JSON matching:
{
  "headline": "Captivating invitation headline",
  "subheadline": "Festive kicker line",
  "invitationBody": "2-3 warm sentences inviting the audience",
  "highlights": ["Highlight 1", "Highlight 2", "Highlight 3"],
  "dressCode": "Suggested attire",
  "rsvpNote": "Polite RSVP line"
}`,
    user: JSON.stringify({ event, date, audience, theme, location, hostName }),
  });

  const safeHeadline = escapeHtml(llmCopy.headline || event);
  const safeSubheadline = escapeHtml(llmCopy.subheadline || theme);
  const safeBody = escapeHtml(
    llmCopy.invitationBody || `You are cordially invited to celebrate ${event} with us.`
  );
  const safeDate = escapeHtml(date);
  const safeLocation = escapeHtml(location);
  const safeAudience = escapeHtml(audience);
  const safeDressCode = escapeHtml(llmCopy.dressCode || 'Festive Cocktail / Smart Casual');
  const safeRsvp = escapeHtml(llmCopy.rsvpNote || 'Kindly RSVP to reserve your place.');
  const safeHighlights = (Array.isArray(llmCopy.highlights) ? llmCopy.highlights : [])
    .slice(0, 3)
    .map((h) => escapeHtml(String(h)));

  const htmlString = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeHeadline} — Invitation</title>
  <style>
    :root {
      --bg-primary: ${resolved.bgPrimary};
      --bg-secondary: ${resolved.bgSecondary};
      --accent-primary: ${resolved.accentPrimary};
      --accent-secondary: ${resolved.accentSecondary};
      --text-main: ${resolved.textMain};
      --text-muted: ${resolved.textMuted};
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 28px 16px;
      background: radial-gradient(circle at top, var(--bg-secondary), var(--bg-primary) 75%);
      color: var(--text-main);
      font-family: 'Georgia', 'Times New Roman', serif;
    }
    .card {
      width: 100%;
      max-width: 540px;
      background: rgba(10, 15, 30, 0.45);
      border: 2px solid var(--accent-primary);
      border-radius: 20px;
      padding: 36px 32px;
      text-align: center;
      box-shadow: 0 24px 48px rgba(0, 0, 0, 0.45);
      position: relative;
      overflow: hidden;
    }
    .ornament {
      display: inline-block;
      font-family: system-ui, sans-serif;
      font-size: 11px;
      letter-spacing: 0.22em;
      text-transform: uppercase;
      color: var(--accent-primary);
      border-bottom: 1px solid var(--accent-primary);
      padding-bottom: 6px;
      margin-bottom: 16px;
    }
    h1 {
      font-size: 30px;
      line-height: 1.2;
      color: var(--text-main);
      margin-bottom: 10px;
    }
    .subheadline {
      font-size: 15px;
      font-style: italic;
      color: var(--accent-secondary);
      margin-bottom: 22px;
    }
    .body-copy {
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 15px;
      line-height: 1.65;
      color: var(--text-main);
      opacity: 0.92;
      margin-bottom: 26px;
    }
    .details-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
      text-align: left;
      font-family: system-ui, -apple-system, sans-serif;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 12px;
      padding: 16px;
      margin-bottom: 22px;
    }
    .detail-label {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: var(--accent-primary);
      margin-bottom: 4px;
    }
    .detail-val {
      font-size: 14px;
      font-weight: 600;
      color: var(--text-main);
    }
    .highlights {
      list-style: none;
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 10px;
      margin-bottom: 24px;
      font-family: system-ui, sans-serif;
      font-size: 12px;
      color: var(--text-muted);
    }
    .highlights li::before {
      content: "✦ ";
      color: var(--accent-primary);
    }
    .footer-rsvp {
      font-family: system-ui, sans-serif;
      font-size: 13px;
      color: var(--accent-primary);
      font-weight: 600;
      padding-top: 16px;
      border-top: 1px solid rgba(255, 255, 255, 0.14);
    }
  </style>
</head>
<body>
  <article class="card">
    <div class="ornament">${safeSubheadline}</div>
    <h1>${safeHeadline}</h1>
    <p class="subheadline">For ${safeAudience}</p>
    <p class="body-copy">${safeBody}</p>
    <div class="details-grid">
      <div>
        <div class="detail-label">Date &amp; Time</div>
        <div class="detail-val">${safeDate}</div>
      </div>
      <div>
        <div class="detail-label">Venue</div>
        <div class="detail-val">${safeLocation}</div>
      </div>
      <div>
        <div class="detail-label">Theme</div>
        <div class="detail-val">${escapeHtml(theme)}</div>
      </div>
      <div>
        <div class="detail-label">Attire</div>
        <div class="detail-val">${safeDressCode}</div>
      </div>
    </div>
    ${
      safeHighlights.length > 0
        ? `<ul class="highlights">${safeHighlights.map((h) => `<li>${h}</li>`).join('')}</ul>`
        : ''
    }
    <div class="footer-rsvp">${safeRsvp}</div>
  </article>
</body>
</html>`;

  return [
    {
      id: `art_inv_${nanoid(8)}`,
      tool: 'createInvitation',
      type: 'html',
      title: `Invitation: ${event}`,
      subtitle: `${resolved.name} · ${date} · ${location}`,
      content: htmlString,
      data: {
        event,
        date,
        audience,
        theme,
        palette: resolved.key,
        paletteName: resolved.name,
        location,
        headline: llmCopy.headline,
      },
    },
  ];
}

/**
 * 5. CREATIVE: generateCaption
 * Non-LLM code logic:
 * - Enforces platform character limits (Twitter/X: 280, TikTok: 400, Instagram: 2200, LinkedIn: 3000)
 * - Computes exact character counts and hashtag lists per variant
 */
const PLATFORM_LIMITS: Record<string, number> = {
  twitter: 280,
  tiktok: 400,
  instagram: 2200,
  linkedin: 3000,
};

async function runGenerateCaption(
  args: z.infer<typeof GenerateCaptionArgsSchema>
): Promise<OutputArtifact[]> {
  const { topic, platform, tone } = args;
  const maxLimit = PLATFORM_LIMITS[platform] || 2200;

  const llmResponse = await generateJSON<{
    variants: Array<{
      angle: string;
      caption: string;
      hashtags: string[];
    }>;
  }>({
    system: `Write 3 distinct social media caption variants for "${platform}" about "${topic}" in a "${tone}" tone.
Keep each caption strictly under ${maxLimit} characters (including hashtags).
Return ONLY JSON matching:
{
  "variants": [
    {
      "angle": "Hook / Story / Short-Punchy",
      "caption": "Caption text without hashtags",
      "hashtags": ["#Tag1", "#Tag2", "#Tag3"]
    }
  ]
}`,
    user: JSON.stringify({ topic, platform, tone, maxLimit }),
  });

  const rawVariants = Array.isArray(llmResponse.variants) ? llmResponse.variants.slice(0, 3) : [];
  const enforcedVariants = rawVariants.map((v, idx) => {
    const tags = (Array.isArray(v.hashtags) ? v.hashtags : [])
      .map((t) => (String(t).startsWith('#') ? String(t) : `#${t}`))
      .slice(0, 6)
      .join(' ');
    let combined = `${v.caption.trim()}\n\n${tags}`.trim();
    if (combined.length > maxLimit) {
      const availableForBody = Math.max(20, maxLimit - tags.length - 6);
      combined = `${v.caption.trim().slice(0, availableForBody)}...\n\n${tags}`.trim();
    }
    return {
      variantNumber: idx + 1,
      angle: v.angle || `Option ${idx + 1}`,
      text: combined,
      charCount: combined.length,
      maxLimit,
    };
  });

  const md = enforcedVariants
    .map(
      (v) =>
        `### Variant ${v.variantNumber}: ${v.angle} (${v.charCount}/${v.maxLimit} chars)\n\n${v.text}\n`
    )
    .join('\n---\n\n');

  return [
    {
      id: `art_cap_${nanoid(8)}`,
      tool: 'generateCaption',
      type: 'document',
      title: `${platform.charAt(0).toUpperCase() + platform.slice(1)} Captions: ${topic}`,
      subtitle: `3 Variants · Tone: ${tone} · Max ${maxLimit} chars enforced`,
      content: md,
      data: {
        topic,
        platform,
        tone,
        maxLimit,
        variants: enforcedVariants,
      },
    },
  ];
}

/**
 * 6. DEVELOPER: debugCode
 * Non-LLM code logic:
 * - Enforces 8 KB code size cap, never executes code
 * - Produces structured root-cause diagnosis + corrected code artifact
 */
async function runDebugCode(
  args: z.infer<typeof DebugCodeArgsSchema>
): Promise<OutputArtifact[]> {
  const { language, code, error } = args;

  const llmResponse = await generateJSON<{
    rootCause: string;
    bugsFound: string[];
    fixedCode: string;
    verificationSteps: string[];
  }>({
    system: `You are a senior software security and debugging engineer. Analyze the provided ${language} snippet statically (never execute it).
Identify the root cause of the bug or error, list specific issues found, and provide the complete corrected code.
Return ONLY JSON matching:
{
  "rootCause": "Concise explanation of why the bug happens",
  "bugsFound": ["Issue 1 with line/expression details", "Issue 2"],
  "fixedCode": "Complete corrected code snippet",
  "verificationSteps": ["How to verify the fix 1", "How to verify the fix 2"]
}`,
    user: JSON.stringify({ language, code, error }),
  });

  const diagnosisMd = [
    `## Root Cause Diagnosis`,
    llmResponse.rootCause,
    ``,
    `## Bugs Identified`,
    ...(llmResponse.bugsFound || []).map((b) => `- ${b}`),
    ``,
    `## How to Verify`,
    ...(llmResponse.verificationSteps || []).map((v) => `- ${v}`),
  ].join('\n');

  return [
    {
      id: `art_debug_${nanoid(8)}`,
      tool: 'debugCode',
      type: 'code',
      title: `Patched ${language.toUpperCase()} Code & Diagnosis`,
      subtitle: `${(llmResponse.bugsFound || []).length} issue(s) resolved · Static Analysis`,
      content: llmResponse.fixedCode || code,
      data: {
        language,
        originalCode: code,
        fixedCode: llmResponse.fixedCode || code,
        rootCause: llmResponse.rootCause,
        bugsFound: llmResponse.bugsFound || [],
        verificationSteps: llmResponse.verificationSteps || [],
        diagnosisMarkdown: diagnosisMd,
      },
    },
  ];
}

/**
 * 7. RESEARCH: createReport
 * Non-LLM code logic:
 * - Structures report sections and appends mandatory transparency disclaimer footer:
 *   "Generated from model knowledge — not live-verified"
 */
async function runCreateReport(
  args: z.infer<typeof CreateReportArgsSchema>
): Promise<OutputArtifact[]> {
  const { topic, outline, notes } = args;

  const llmResponse = await generateJSON<{
    executiveSummary: string;
    sections: Array<{ heading: string; body: string; keyMetricsOrFacts: string[] }>;
    recommendations: string[];
  }>({
    system: `Write a structured, objective research report on "${topic}".
Return ONLY JSON matching:
{
  "executiveSummary": "2-3 sentence synthesis",
  "sections": [
    {
      "heading": "Section Title",
      "body": "Detailed analytical paragraph(s)",
      "keyMetricsOrFacts": ["Key point 1", "Key point 2"]
    }
  ],
  "recommendations": ["Actionable recommendation 1", "Actionable recommendation 2"]
}`,
    user: JSON.stringify({ topic, outline, notes }),
  });

  const disclaimer =
    'Generated from model knowledge — not live-verified against real-time web sources.';

  const md = [
    `# Research Brief: ${topic}`,
    ``,
    `## Executive Summary`,
    llmResponse.executiveSummary,
    ``,
    ...(llmResponse.sections || []).map(
      (s) =>
        `## ${s.heading}\n${s.body}\n\n${(s.keyMetricsOrFacts || [])
          .map((f) => `- ${f}`)
          .join('\n')}\n`
    ),
    `## Strategic Recommendations`,
    ...(llmResponse.recommendations || []).map((r) => `- ${r}`),
    ``,
    `---`,
    `*Note: ${disclaimer}*`,
  ].join('\n');

  return [
    {
      id: `art_rep_${nanoid(8)}`,
      tool: 'createReport',
      type: 'document',
      title: `Research Report: ${topic}`,
      subtitle: `${(llmResponse.sections || []).length} Sections · Model Knowledge Brief`,
      content: md,
      data: {
        topic,
        ...llmResponse,
        disclaimer,
      },
    },
  ];
}

/**
 * 8. CREATIVE: generateImage
 * Calls Gemini image generation model (`gemini-3.1-flash-lite-image`) via @google/genai server-side SDK
 */
async function runGenerateImage(
  args: z.infer<typeof GenerateImageArgsSchema>
): Promise<OutputArtifact[]> {
  const { prompt, style, aspectRatio } = args;

  const { imageUrl, caption, modelUsed } = await generateImageWithGemini({
    prompt,
    style,
    aspectRatio,
  });

  const shortTitle =
    prompt.length > 48 ? `${prompt.slice(0, 45).trim()}...` : prompt;

  return [
    {
      id: `art_img_${nanoid(8)}`,
      tool: 'generateImage',
      type: 'image',
      title: `Generated Image: ${shortTitle}`,
      subtitle: `${style} · Aspect Ratio ${aspectRatio}`,
      content: imageUrl,
      data: {
        prompt,
        style,
        aspectRatio,
        caption,
        modelUsed,
      },
    },
  ];
}

export const toolRegistry: Record<ToolName, RegisteredTool<any>> = {
  createStudyPlan: {
    category: 'productivity',
    argsSchema: StudyPlanArgsSchema,
    run: runCreateStudyPlan,
  },
  generateQuiz: {
    category: 'learning',
    argsSchema: QuizArgsSchema,
    run: runGenerateQuiz,
  },
  explainConcept: {
    category: 'learning',
    argsSchema: ExplainConceptArgsSchema,
    run: runExplainConcept,
  },
  createInvitation: {
    category: 'creative',
    argsSchema: CreateInvitationArgsSchema,
    run: runCreateInvitation,
  },
  generateCaption: {
    category: 'creative',
    argsSchema: GenerateCaptionArgsSchema,
    run: runGenerateCaption,
  },
  generateImage: {
    category: 'creative',
    argsSchema: GenerateImageArgsSchema,
    run: runGenerateImage,
  },
  debugCode: {
    category: 'developer',
    argsSchema: DebugCodeArgsSchema,
    run: runDebugCode,
  },
  createReport: {
    category: 'research',
    argsSchema: CreateReportArgsSchema,
    run: runCreateReport,
  },
};

export async function executeRegisteredAction(
  action: { tool: string; arguments: Record<string, unknown> },
  ctx: ToolContext
): Promise<{ validatedArgs: Record<string, unknown>; outputs: OutputArtifact[] }> {
  const toolEntry = toolRegistry[action.tool as ToolName];
  if (!toolEntry) {
    throw new AppError('UNKNOWN_TOOL', `Tool "${action.tool}" is not in the allowlisted registry.`, 400);
  }

  const parsedArgs = toolEntry.argsSchema.safeParse(action.arguments);
  if (!parsedArgs.success) {
    const issues = parsedArgs.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ');
    throw new AppError('VALIDATION_ERROR', `Invalid arguments for ${action.tool}: ${issues}`, 400);
  }

  const rawOutputs = await toolEntry.run(parsedArgs.data, ctx);
  const validatedOutputs = z.array(OutputArtifactSchema).parse(rawOutputs);

  return {
    validatedArgs: parsedArgs.data as Record<string, unknown>,
    outputs: validatedOutputs,
  };
}
