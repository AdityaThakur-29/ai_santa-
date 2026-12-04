import { z } from 'zod';

export const CATEGORIES = [
  'creative',
  'developer',
  'research',
  'productivity',
  'learning',
  'unsupported',
] as const;

export type Category = (typeof CATEGORIES)[number];

export const TOOL_NAMES = [
  'createStudyPlan',
  'generateQuiz',
  'explainConcept',
  'createInvitation',
  'generateCaption',
  'generateImage',
  'debugCode',
  'createReport',
] as const;

export type ToolName = (typeof TOOL_NAMES)[number];

export const ChatRequestSchema = z.object({
  sessionId: z.string().max(64).optional(),
  message: z
    .string()
    .trim()
    .min(1, 'Wish cannot be empty.')
    .max(4000, 'Wish exceeds maximum allowed length of 4000 characters.'),
});

export const IntentActionSchema = z.object({
  tool: z.enum(TOOL_NAMES),
  arguments: z.record(z.string(), z.unknown()),
});

export const IntentSchema = z.object({
  category: z.enum(CATEGORIES),
  actions: z.array(IntentActionSchema).max(3),
  needsClarification: z.boolean(),
  clarificationQuestion: z.string().max(400).nullable().optional(),
  refusalReason: z.string().max(400).nullable().optional(),
  assumptions: z.array(z.string().max(200)).max(4).optional(),
});

export type IntentProposal = z.infer<typeof IntentSchema>;

// Per-tool Argument Schemas
export const StudyPlanArgsSchema = z.object({
  subject: z.string().trim().min(1).max(200),
  durationDays: z.coerce.number().int().min(1).max(30).default(7),
  hoursPerDay: z.coerce.number().min(0.5).max(16).default(3),
  topics: z.array(z.string().trim().min(1).max(120)).max(20).optional(),
  examGoal: z.string().trim().max(200).optional(),
});

export const QuizArgsSchema = z.object({
  topic: z.string().trim().min(1).max(200),
  count: z.coerce.number().int().min(1).max(15).default(5),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
});

export const ExplainConceptArgsSchema = z.object({
  topic: z.string().trim().min(1).max(200),
  level: z.enum(['child', 'beginner', 'advanced']).default('beginner'),
});

export const CreateInvitationArgsSchema = z.object({
  event: z.string().trim().min(1).max(160),
  date: z.string().trim().min(1).max(100).default('25 December 2026'),
  audience: z.string().trim().max(120).default('Friends & Family'),
  theme: z.string().trim().max(120).default('Festive Winter Celebration'),
  palette: z.string().trim().max(100).default('crimson-gold'),
  location: z.string().trim().max(160).default('North Pole Grand Hall'),
  hostName: z.string().trim().max(100).optional(),
});

export const GenerateCaptionArgsSchema = z.object({
  topic: z.string().trim().min(1).max(250),
  platform: z.enum(['instagram', 'linkedin', 'twitter', 'tiktok']).default('instagram'),
  tone: z.string().trim().max(80).default('festive and engaging'),
});

export const GenerateImageArgsSchema = z.object({
  prompt: z.string().trim().min(1).max(1000),
  style: z.string().trim().max(120).default('vivid festive illustration'),
  aspectRatio: z.enum(['1:1', '16:9', '4:3', '3:4', '9:16']).default('1:1'),
});

export const DebugCodeArgsSchema = z.object({
  language: z.string().trim().min(1).max(60).default('javascript'),
  code: z.string().trim().min(1).max(8000, 'Code snippet exceeds 8 KB safety limit.'),
  error: z.string().trim().max(1000).optional(),
});

export const CreateReportArgsSchema = z.object({
  topic: z.string().trim().min(1).max(250),
  outline: z.array(z.string().trim().max(140)).max(8).optional(),
  notes: z.string().trim().max(1500).optional(),
});

// Output Contracts
export const PlanDayItemSchema = z.object({
  dayNumber: z.number().int().min(1),
  dateStr: z.string(),
  weekday: z.string(),
  title: z.string(),
  focusType: z.enum(['core', 'practice', 'revision', 'mock-test']),
  hours: z.number(),
  tasks: z.array(z.string()),
  deliverable: z.string(),
});

export const QuizQuestionItemSchema = z.object({
  id: z.string(),
  question: z.string(),
  options: z.array(z.string()).length(4),
  answerIndex: z.number().int().min(0).max(3),
  explanation: z.string(),
});

export const OutputArtifactSchema = z.object({
  id: z.string(),
  tool: z.enum(TOOL_NAMES),
  type: z.enum(['plan', 'quiz', 'html', 'code', 'document', 'text', 'image']),
  title: z.string(),
  subtitle: z.string().optional(),
  content: z.string(),
  data: z.record(z.string(), z.unknown()).optional(),
});

export type OutputArtifact = z.infer<typeof OutputArtifactSchema>;

export const ExecutionStepSchema = z.object({
  tool: z.enum(TOOL_NAMES),
  status: z.enum(['completed', 'failed', 'skipped']),
  durationMs: z.number().int().nonnegative(),
  summary: z.string(),
  error: z.string().optional(),
});

export type ExecutionStep = z.infer<typeof ExecutionStepSchema>;

export type ExecutionStatusType =
  | 'completed'
  | 'partial'
  | 'failed'
  | 'needs_input'
  | 'declined';

export interface NormalizedChatResponse {
  success: boolean;
  sessionId: string;
  category: Category;
  message: string;
  assumptions?: string[];
  outputs: OutputArtifact[];
  execution: {
    status: ExecutionStatusType;
    steps: ExecutionStep[];
    totalDurationMs: number;
  };
}
