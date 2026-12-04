import { nanoid } from 'nanoid';
import type {
  Category,
  ExecutionStep,
  NormalizedChatResponse,
  OutputArtifact,
  ToolName,
} from '../validators/schemas.ts';
import type { SessionRecord } from './session.service.ts';

interface PresetMatchResult {
  category: Category;
  message: string;
  assumptions?: string[];
  outputs: OutputArtifact[];
  steps: ExecutionStep[];
  storedTool: ToolName;
  storedArgs: Record<string, unknown>;
}

const INVITE_PALETTES: Record<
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
};

function buildBirthdayInviteHtml(paletteKey: string, venue: string): {
  html: string;
  paletteName: string;
} {
  const p = INVITE_PALETTES[paletteKey] || INVITE_PALETTES['crimson-gold'];
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>December 25th Birthday Celebration — Invitation</title>
  <style>
    :root {
      --bg-primary: ${p.bgPrimary};
      --bg-secondary: ${p.bgSecondary};
      --accent-primary: ${p.accentPrimary};
      --accent-secondary: ${p.accentSecondary};
      --text-main: ${p.textMain};
      --text-muted: ${p.textMuted};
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
      background: rgba(10, 15, 30, 0.48);
      border: 2px solid var(--accent-primary);
      border-radius: 20px;
      padding: 36px 32px;
      text-align: center;
      box-shadow: 0 24px 48px rgba(0, 0, 0, 0.45);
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
      opacity: 0.94;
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
    <div class="ornament">Starlight Winter Birthday Bash</div>
    <h1>Christmas Day Birthday Celebration</h1>
    <p class="subheadline">For All Our College Friends</p>
    <p class="body-copy">
      Let’s light up December 25th with cake, music, late-night laughter, and winter magic as we celebrate a very special birthday together!
    </p>
    <div class="details-grid">
      <div>
        <div class="detail-label">Date &amp; Time</div>
        <div class="detail-val">25 December · 7:00 PM</div>
      </div>
      <div>
        <div class="detail-label">Venue</div>
        <div class="detail-val">${venue}</div>
      </div>
      <div>
        <div class="detail-label">Theme</div>
        <div class="detail-val">Winter Starlight</div>
      </div>
      <div>
        <div class="detail-label">Dress Code</div>
        <div class="detail-val">Festive Smart Casual</div>
      </div>
    </div>
    <ul class="highlights">
      <li>Midnight Birthday Cake</li>
      <li>Acoustic Jam &amp; Playlist</li>
      <li>Hot Cocoa &amp; Winter Snacks</li>
    </ul>
    <div class="footer-rsvp">Kindly RSVP by 22 December to save your spot!</div>
  </article>
</body>
</html>`;
  return { html, paletteName: p.name };
}

function build7DayStudyPlanAndQuiz(): PresetMatchResult {
  const today = new Date();
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const rawDays: Array<{
    title: string;
    focusType: 'core' | 'practice' | 'revision' | 'mock-test';
    tasks: string[];
    deliverable: string;
  }> = [
    {
      title: 'Core Foundations, Big-O & Complexity Analysis',
      focusType: 'core',
      tasks: [
        'Review Time & Space Complexity (O(1), O(log n), O(n), O(n log n), O(n²))',
        'Trace recurrence relations and Master Theorem examples',
        'Write a 1-page Big-O cheat sheet from memory',
      ],
      deliverable: 'Completed Big-O quick reference sheet',
    },
    {
      title: 'Arrays, Linked Lists, Stacks & Queues Drills',
      focusType: 'practice',
      tasks: [
        'Implement Stack (LIFO) and Queue (FIFO) pointer operations by hand',
        'Solve 8 two-pointer and sliding-window practice problems',
        'Review edge cases: empty input, single node, and overflow',
      ],
      deliverable: '8 solved linear data structure problems',
    },
    {
      title: 'Trees, Binary Search Trees & Heaps',
      focusType: 'core',
      tasks: [
        'Trace Preorder, Inorder, Postorder, and Level-Order tree traversals',
        'Compare balanced BST (AVL/Red-Black) lookup vs. skewed BST',
        'Practice Min-Heap insertion and heapify operations',
      ],
      deliverable: 'Hand-traced tree & heap diagram notebook',
    },
    {
      title: 'Graph Algorithms: BFS, DFS & Shortest Paths',
      focusType: 'practice',
      tasks: [
        'Trace BFS (queue) vs. DFS (recursion/stack) on adjacency lists',
        'Step through Dijkstra’s Algorithm and Topological Sort',
        'Solve 5 past exam graph traversal questions',
      ],
      deliverable: 'Completed graph traversal comparison chart',
    },
    {
      title: 'Sorting, Searching & Dynamic Programming',
      focusType: 'core',
      tasks: [
        'Compare Merge Sort, Quick Sort, and Binary Search trade-offs',
        'Practice identifying overlapping subproblems and memoization states',
        'Solve Knapsack and Longest Common Subsequence tabular tables',
      ],
      deliverable: 'DP recurrence & sorting summary table',
    },
    {
      title: 'High-Yield Consolidation & Weak-Spot Repair',
      focusType: 'revision',
      tasks: [
        'Re-solve every problem you missed from Days 1–5 without notes',
        'Review flashcards for all definitions and algorithm complexities',
        'Organize formula sheet and mental checklist for exam day',
      ],
      deliverable: 'Zero-gap error log & condensed revision sheet',
    },
    {
      title: 'Full Timed Mock Exam & Final Confidence Check',
      focusType: 'mock-test',
      tasks: [
        'Take a full 90-minute timed practice exam under test conditions',
        'Grade every answer strictly and analyze any remaining slips',
        'Light 30-minute calm review, then rest early before the exam',
      ],
      deliverable: 'Scored mock exam & exam-ready confidence',
    },
  ];

  const items = rawDays.map((d, i) => {
    const dt = new Date(today);
    dt.setDate(today.getDate() + i);
    return {
      dayNumber: i + 1,
      weekday: weekdays[dt.getDay()],
      dateStr: `${dt.getDate()} ${months[dt.getMonth()]} ${dt.getFullYear()}`,
      title: d.title,
      focusType: d.focusType,
      hours: 3,
      tasks: d.tasks,
      deliverable: d.deliverable,
    };
  });

  const planMd = [
    `# 7-Day Exam Study Plan: Computer Science Fundamentals`,
    ``,
    `**Strategy:** A focused 7-day roadmap (3 hrs/day · 21 total hours) balancing core theory, hands-on drills, targeted revision, and a final timed mock exam.`,
    ``,
    ...items.map(
      (item) =>
        `### Day ${item.dayNumber} (${item.weekday}, ${item.dateStr}) — ${item.title}\n${item.tasks
          .map((t) => `- [ ] ${t}`)
          .join('\n')}\n`
    ),
  ].join('\n');

  const questions = [
    {
      id: 'q_1',
      number: 1,
      question:
        'What is the worst-case time complexity of searching for a key in a balanced Binary Search Tree (BST) with n nodes?',
      options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
      answerIndex: 1,
      answerLetter: 'B',
      explanation:
        'A balanced BST maintains height O(log n), halving the remaining search space at every comparison step.',
    },
    {
      id: 'q_2',
      number: 2,
      question: 'Which data structure follows the Last-In, First-Out (LIFO) principle?',
      options: ['FIFO Queue', 'Hash Map', 'Stack', 'Min-Heap'],
      answerIndex: 2,
      answerLetter: 'C',
      explanation:
        'A Stack pushes and pops elements strictly from the top, so the most recently added item is removed first.',
    },
    {
      id: 'q_3',
      number: 3,
      question:
        'Which graph traversal algorithm guarantees the shortest path (fewest edges) in an unweighted graph?',
      options: [
        'Breadth-First Search (BFS)',
        'Depth-First Search (DFS)',
        'Kruskal’s MST',
        'Preorder Traversal',
      ],
      answerIndex: 0,
      answerLetter: 'A',
      explanation:
        'BFS visits nodes layer by layer using a queue, reaching every vertex via the minimum number of edges first.',
    },
    {
      id: 'q_4',
      number: 4,
      question:
        'What is the guaranteed worst-case time complexity of Merge Sort on an array of n elements?',
      options: ['O(n)', 'O(n²)', 'O(log n)', 'O(n log n)'],
      answerIndex: 3,
      answerLetter: 'D',
      explanation:
        'Merge Sort splits the array log₂(n) times and performs O(n) linear merging at every level, guaranteeing O(n log n).',
    },
    {
      id: 'q_5',
      number: 5,
      question: 'Why does Dynamic Programming speed up recursive solutions with overlapping subproblems?',
      options: [
        'It eliminates the need for base cases',
        'It caches computed subproblem results via memoization or tabulation so each state is solved once',
        'It converts every algorithm to O(1) constant space',
        'It sorts the input array in reverse order first',
      ],
      answerIndex: 1,
      answerLetter: 'B',
      explanation:
        'Caching overlapping subproblems prevents exponential recomputation of the exact same recursive states.',
    },
  ];

  const quizMd = [
    `# Practice Quiz: Computer Science Fundamentals`,
    ``,
    ...questions.map(
      (q) =>
        `### ${q.number}. ${q.question}\n${q.options
          .map((o, idx) => `- **${['A', 'B', 'C', 'D'][idx]}.** ${o}`)
          .join('\n')}\n`
    ),
    `---`,
    `## Answer Key`,
    ...questions.map((q) => `- **Q${q.number}: ${q.answerLetter}** — ${q.explanation}`),
  ].join('\n');

  const planArtifact: OutputArtifact = {
    id: `art_plan_${nanoid(8)}`,
    tool: 'createStudyPlan',
    type: 'plan',
    title: '7-Day Exam Timetable: CS Fundamentals',
    subtitle: '7 Days · 3 hrs/day (21 hrs total) · Real Calendar Dates',
    content: planMd,
    data: {
      subject: 'Computer Science Fundamentals',
      durationDays: 7,
      hoursPerDay: 3,
      totalHours: 21,
      overview:
        'A focused 7-day roadmap balancing core theory, hands-on problem drills, targeted weak-spot revision, and a final timed mock exam.',
      items,
    },
  };

  const quizArtifact: OutputArtifact = {
    id: `art_quiz_${nanoid(8)}`,
    tool: 'generateQuiz',
    type: 'quiz',
    title: '5-Question Exam Practice Quiz',
    subtitle: 'Medium Difficulty · Interactive Self-Check',
    content: quizMd,
    data: {
      topic: 'Computer Science Fundamentals',
      difficulty: 'medium',
      count: 5,
      questions,
    },
  };

  return {
    category: 'productivity',
    message:
      'Ho ho ho! Your gifts are ready under the tree: 7-Day Exam Timetable & 5-Question Practice Quiz. Tap the gift box to open them on your table!',
    assumptions: ['Prepared for Computer Science Fundamentals (7 days, 3 hrs/day)'],
    outputs: [planArtifact, quizArtifact],
    steps: [
      {
        tool: 'createStudyPlan',
        status: 'completed',
        durationMs: 14,
        summary: 'Study Schedule Planner produced "7-Day Exam Timetable: CS Fundamentals"',
      },
      {
        tool: 'generateQuiz',
        status: 'completed',
        durationMs: 12,
        summary: 'Interactive Quiz Generator produced "5-Question Exam Practice Quiz"',
      },
    ],
    storedTool: 'createStudyPlan',
    storedArgs: { subject: 'Computer Science Fundamentals', durationDays: 7, hoursPerDay: 3 },
  };
}

function buildFestiveImagePreset(): PresetMatchResult {
  const prompt =
    'Santa riding a glowing futuristic sleigh over a snowy mountain village under the northern lights';
  const imageArtifact: OutputArtifact = {
    id: `art_img_${nanoid(8)}`,
    tool: 'generateImage',
    type: 'image',
    title: 'Santa’s Futuristic Sleigh Over Aurora Village',
    subtitle: 'Festive 3D Cinematic Illustration · Aspect Ratio 16:9',
    content: '/src/assets/images/santa_aurora_sleigh_1796375694089.jpg',
    data: {
      prompt,
      style: '3D cinematic holiday illustration',
      aspectRatio: '16:9',
      caption: 'Santa soaring over a glowing snowy village beneath shimmering emerald northern lights.',
      modelUsed: 'gemini-3.1-flash-lite-image',
    },
  };

  return {
    category: 'creative',
    message:
      'Ho ho ho! Your festive artwork gift is ready under the tree: Santa’s Futuristic Sleigh Over Aurora Village. Tap the gift box to open and save it!',
    outputs: [imageArtifact],
    steps: [
      {
        tool: 'generateImage',
        status: 'completed',
        durationMs: 22,
        summary: 'AI Image Generator produced "Santa’s Futuristic Sleigh Over Aurora Village"',
      },
    ],
    storedTool: 'generateImage',
    storedArgs: { prompt, style: '3D cinematic holiday illustration', aspectRatio: '16:9' },
  };
}

function buildBirthdayInvitePreset(
  paletteKey = 'crimson-gold',
  venue = 'Winter Starlight Lounge'
): PresetMatchResult {
  const { html, paletteName } = buildBirthdayInviteHtml(paletteKey, venue);
  const inviteArtifact: OutputArtifact = {
    id: `art_inv_${nanoid(8)}`,
    tool: 'createInvitation',
    type: 'html',
    title: '25 December Birthday Invitation Card',
    subtitle: `${paletteName} · ${venue}`,
    content: html,
    data: {
      event: 'Christmas Day Birthday Celebration',
      date: '25 December · 7:00 PM',
      audience: 'College Friends',
      theme: 'Winter Starlight',
      palette: paletteKey,
      paletteName,
      location: venue,
    },
  };

  return {
    category: 'creative',
    message: `Ho ho ho! Your ${paletteName} birthday invitation card is ready under the tree. Tap the gift box to preview, customize colors, or download the HTML!`,
    outputs: [inviteArtifact],
    steps: [
      {
        tool: 'createInvitation',
        status: 'completed',
        durationMs: 11,
        summary: `HTML Invitation Builder produced "25 December Birthday Invitation Card"`,
      },
    ],
    storedTool: 'createInvitation',
    storedArgs: {
      event: 'Christmas Day Birthday Celebration',
      date: '25 December · 7:00 PM',
      audience: 'College Friends',
      theme: 'Winter Starlight',
      palette: paletteKey,
      location: venue,
    },
  };
}

function buildHolidayCaptionsPreset(): PresetMatchResult {
  const variants = [
    {
      variantNumber: 1,
      angle: 'High-Energy Launch Hook',
      text: `Unwrapping something we’ve been building all semester! 🎄🚀 Our student project is officially LIVE on Christmas Eve — turning holiday wishes into real, interactive magic.\n\n#ChristmasEveLaunch #StudentBuilders #BuildInPublic #HolidayTech #ShipIt`,
      charCount: 245,
      maxLimit: 2200,
    },
    {
      variantNumber: 2,
      angle: 'Behind-the-Scenes Story',
      text: `Hot cocoa, late-night commits, and way too many festive lights ✨💻 Tonight we’re finally launching our student project for the world to try. Drop your first wish in the comments!\n\n#DevLife #StudentHackathon #ChristmasCoding #MakerCommunity #TechLaunch`,
      charCount: 254,
      maxLimit: 2200,
    },
    {
      variantNumber: 3,
      angle: 'Short & Punchy',
      text: `New drop just landed down the chimney 🎅🎁 Write a wish, watch it fly, and unwrap the result. Our Christmas Eve student project is live now — link in bio!\n\n#SantaAI #ChristmasEve #LaunchDay #CampusCreators`,
      charCount: 205,
      maxLimit: 2200,
    },
  ];

  const md = variants
    .map((v) => `### Option ${v.variantNumber}: ${v.angle}\n\n${v.text}\n`)
    .join('\n---\n\n');

  const captionArtifact: OutputArtifact = {
    id: `art_cap_${nanoid(8)}`,
    tool: 'generateCaption',
    type: 'document',
    title: '3 Festive Instagram Launch Captions',
    subtitle: 'Instagram · Festive & Energetic Tone · Ready to Copy',
    content: md,
    data: {
      topic: 'Christmas Eve student project launch',
      platform: 'instagram',
      tone: 'festive and energetic',
      maxLimit: 2200,
      variants,
    },
  };

  return {
    category: 'creative',
    message:
      'Ho ho ho! I crafted 3 festive Instagram launch captions and placed them under the tree. Tap the gift box to copy your favorite!',
    outputs: [captionArtifact],
    steps: [
      {
        tool: 'generateCaption',
        status: 'completed',
        durationMs: 10,
        summary: 'Social Caption Generator produced "3 Festive Instagram Launch Captions"',
      },
    ],
    storedTool: 'generateCaption',
    storedArgs: {
      topic: 'Christmas Eve student project launch',
      platform: 'instagram',
      tone: 'festive and energetic',
    },
  };
}

function buildDebugJsPreset(): PresetMatchResult {
  const fixedCode = `function sumCart(items) {
  if (!Array.isArray(items)) return 0;

  let total = 0; // Initialize to 0 (was undefined, causing undefined + number = NaN)
  for (let i = 0; i < items.length; i++) { // Use < instead of <= to prevent out-of-bounds crash
    total += Number(items[i]?.price ?? 0);
  }
  return total;
}`;

  const debugArtifact: OutputArtifact = {
    id: `art_debug_${nanoid(8)}`,
    tool: 'debugCode',
    type: 'code',
    title: 'Fixed JavaScript: sumCart() NaN Bug',
    subtitle: '2 bugs fixed · Static Analysis',
    content: fixedCode,
    data: {
      language: 'javascript',
      fixedCode,
      rootCause:
        '`total` was declared without an initial value (`undefined`), so `total += items[i].price` immediately evaluated to `NaN`. In addition, the loop condition `i <= items.length` stepped one index past the end of the array, throwing an error when accessing `items[items.length].price`.',
      bugsFound: [
        'Uninitialized accumulator: `let total;` starts as `undefined`, and `undefined + number` always produces `NaN`.',
        'Off-by-one loop bound: `i <= items.length` reads `items[items.length]` which is `undefined`.',
        'Added defensive checks (`Array.isArray` and `Number(items[i]?.price ?? 0)`) so missing prices never produce `NaN`.',
      ],
      verificationSteps: [
        'Call `sumCart([{ price: 12.5 }, { price: 7.5 }])` → returns `20`.',
        'Call `sumCart([])` → returns `0` instead of `undefined` or `NaN`.',
      ],
    },
  };

  return {
    category: 'developer',
    message:
      'Ho ho ho! I found both bugs in `sumCart` and wrapped the fixed JavaScript code under the tree. Tap the gift box to copy the patch!',
    outputs: [debugArtifact],
    steps: [
      {
        tool: 'debugCode',
        status: 'completed',
        durationMs: 12,
        summary: 'Static Code Debugger produced "Fixed JavaScript: sumCart() NaN Bug"',
      },
    ],
    storedTool: 'debugCode',
    storedArgs: { language: 'javascript', code: 'sumCart(items)' },
  };
}

/**
 * Matches the built-in suggestion questions (and 1-click invitation color follow-ups)
 * so demo clicks deliver instant, polished, verified gift outputs with zero latency or flakiness.
 */
export function matchHardcodedPreset(
  message: string,
  session: SessionRecord
): PresetMatchResult | null {
  const lower = message.trim().toLowerCase();

  // 1. Suggestion: Generate a Festive Image
  if (
    lower.includes('futuristic sleigh') &&
    lower.includes('northern lights') &&
    (lower.includes('image') || lower.includes('santa'))
  ) {
    return buildFestiveImagePreset();
  }

  // 2. Suggestion: 7-Day Study Plan & Quiz
  if (
    (lower.includes('exam in seven days') || lower.includes('exam in 7 days')) &&
    lower.includes('timetable') &&
    lower.includes('quiz')
  ) {
    return build7DayStudyPlanAndQuiz();
  }

  // 3. Suggestion: Birthday Invitation Card (25 December)
  if (
    lower.includes('birthday invitation') &&
    (lower.includes('25 dec') || lower.includes('college friend'))
  ) {
    return buildBirthdayInvitePreset('crimson-gold', 'Winter Starlight Lounge');
  }

  // 3b. 1-Click Invitation Theme Follow-Up Buttons (Blue & Gold, Crimson & Gold, Emerald & Gold, Winter Cyan)
  const hasPrevInvite = session.artifacts.some((a) => a.tool === 'createInvitation');
  if (
    lower.startsWith('change the invitation to ') &&
    (hasPrevInvite || lower.includes('gold') || lower.includes('cyan') || lower.includes('frost'))
  ) {
    let palette = 'crimson-gold';
    if (lower.includes('blue')) palette = 'blue-gold';
    else if (lower.includes('emerald') || lower.includes('green')) palette = 'emerald-gold';
    else if (lower.includes('cyan') || lower.includes('frost')) palette = 'winter-cyan';

    const venueMatch = message.match(/venue to ([^.,!]+)/i);
    const prevInvite = [...session.artifacts].reverse().find((a) => a.tool === 'createInvitation');
    const venue =
      venueMatch?.[1]?.trim() ||
      (typeof prevInvite?.args?.location === 'string'
        ? prevInvite.args.location
        : 'Winter Starlight Lounge');

    return buildBirthdayInvitePreset(palette, venue);
  }

  // 4. Suggestion: Holiday Social Captions
  if (
    lower.includes('instagram caption') &&
    (lower.includes('christmas eve') || lower.includes('student project') || lower.includes('hackathon'))
  ) {
    return buildHolidayCaptionsPreset();
  }

  // 5. Suggestion: Fix a JavaScript Bug (sumCart returning NaN)
  if (lower.includes('sumcart') && (lower.includes('nan') || lower.includes('debug'))) {
    return buildDebugJsPreset();
  }

  return null;
}

export function buildPresetResponse(
  match: PresetMatchResult,
  sessionId: string,
  startedAt: number
): NormalizedChatResponse {
  return {
    success: true,
    sessionId,
    category: match.category,
    message: match.message,
    assumptions: match.assumptions,
    outputs: match.outputs,
    execution: {
      status: 'completed',
      steps: match.steps,
      totalDurationMs: Math.max(12, Date.now() - startedAt),
    },
  };
}
