import { analyzeIntent } from '../services/intent.service.ts';
import { buildPresetResponse, matchHardcodedPreset } from '../services/presets.service.ts';
import { sessionService } from '../services/session.service.ts';
import { executeRegisteredAction } from '../tools/registry.ts';
import type {
  ExecutionStep,
  ExecutionStatusType,
  NormalizedChatResponse,
  OutputArtifact,
} from '../validators/schemas.ts';

const SUPPORTED_HELP =
  'I can only fulfill safe wishes using my verified workshop tools: Study Plans (Productivity), Quizzes & Concept Guides (Learning), HTML Invitations & Social Captions (Creative), Code Debugging (Developer), and Structured Research Reports (Research).';

const TOOL_LABELS: Record<string, string> = {
  createStudyPlan: 'Study Schedule Planner',
  generateQuiz: 'Interactive Quiz Generator',
  explainConcept: 'Concept Explainer',
  createInvitation: 'HTML Invitation Builder',
  generateCaption: 'Social Caption Generator',
  generateImage: 'AI Image Generator',
  debugCode: 'Static Code Debugger',
  createReport: 'Research Report Synthesizer',
};

export async function handleWish({
  sessionId,
  message,
}: {
  sessionId?: string;
  message: string;
}): Promise<NormalizedChatResponse> {
  const startedAt = Date.now();
  const session = sessionService.getOrCreate(sessionId);

  sessionService.appendMessage(session, {
    role: 'user',
    content: message,
  });

  // Instant hardcoded responses for built-in suggestion questions & invitation theme follow-ups
  const presetMatch = matchHardcodedPreset(message, session);
  if (presetMatch) {
    sessionService.addArtifact(session, {
      tool: presetMatch.storedTool,
      args: presetMatch.storedArgs,
      outputs: presetMatch.outputs,
    });
    const presetResponse = buildPresetResponse(presetMatch, session.id, startedAt);
    sessionService.appendMessage(session, {
      role: 'assistant',
      content: presetResponse.message,
      category: presetResponse.category,
      assumptions: presetResponse.assumptions,
      outputs: presetResponse.outputs,
      execution: presetResponse.execution,
    });
    return presetResponse;
  }

  const intent = await analyzeIntent(message, session);

  // 1. Declined / Unsupported path
  if (intent.category === 'unsupported' || intent.refusalReason) {
    const refusalMessage = intent.refusalReason || SUPPORTED_HELP;
    const response: NormalizedChatResponse = {
      success: true,
      sessionId: session.id,
      category: 'unsupported',
      message: refusalMessage,
      outputs: [],
      execution: {
        status: 'declined',
        steps: [],
        totalDurationMs: Date.now() - startedAt,
      },
    };
    sessionService.appendMessage(session, {
      role: 'assistant',
      content: refusalMessage,
      category: 'unsupported',
      outputs: [],
      execution: response.execution,
    });
    return response;
  }

  // 2. Clarification path (no tools run)
  if (intent.needsClarification || intent.actions.length === 0) {
    const question =
      intent.clarificationQuestion ||
      'Could you share a few more details (such as the subject, event date, or code snippet) so I can run the right workshop tool?';
    const response: NormalizedChatResponse = {
      success: true,
      sessionId: session.id,
      category: intent.category,
      message: question,
      outputs: [],
      execution: {
        status: 'needs_input',
        steps: [],
        totalDurationMs: Date.now() - startedAt,
      },
    };
    sessionService.appendMessage(session, {
      role: 'assistant',
      content: question,
      category: intent.category,
      outputs: [],
      execution: response.execution,
    });
    return response;
  }

  // 3. Parallel tool execution (preserves defined action order while cutting multi-tool latency in half)
  const actionOutcomes = await Promise.all(
    intent.actions.map(async (action) => {
      const stepStart = Date.now();
      try {
        const { validatedArgs, outputs } = await executeRegisteredAction(action, { session });
        const durationMs = Date.now() - stepStart;
        return {
          ok: true as const,
          action,
          validatedArgs,
          outputs,
          step: {
            tool: action.tool,
            status: 'completed' as const,
            durationMs,
            summary: `${TOOL_LABELS[action.tool] || action.tool} produced "${outputs[0]?.title || 'Artifact'}"`,
          },
        };
      } catch (err) {
        const durationMs = Date.now() - stepStart;
        const errMsg = err instanceof Error ? err.message : 'Tool execution failed';
        return {
          ok: false as const,
          action,
          outputs: [] as OutputArtifact[],
          step: {
            tool: action.tool,
            status: 'failed' as const,
            durationMs,
            summary: `${TOOL_LABELS[action.tool] || action.tool} failed`,
            error: errMsg,
          },
        };
      }
    })
  );

  const steps: ExecutionStep[] = [];
  const allOutputs: OutputArtifact[] = [];

  for (const outcome of actionOutcomes) {
    steps.push(outcome.step);
    if (outcome.ok) {
      sessionService.addArtifact(session, {
        tool: outcome.action.tool,
        args: outcome.validatedArgs,
        outputs: outcome.outputs,
      });
      allOutputs.push(...outcome.outputs);
    }
  }

  const completedSteps = steps.filter((s) => s.status === 'completed');
  const failedSteps = steps.filter((s) => s.status === 'failed');

  let overallStatus: ExecutionStatusType = 'completed';
  if (completedSteps.length === 0) {
    overallStatus = 'failed';
  } else if (failedSteps.length > 0) {
    overallStatus = 'partial';
  }

  let messageSummary = '';
  if (overallStatus === 'completed') {
    const titles = allOutputs.map((o) => o.title).join(' & ');
    messageSummary = `Ho ho ho! Your gift is ready under the tree: ${titles}. Tap the gift box to open it on your table!`;
  } else if (overallStatus === 'partial') {
    const okList = completedSteps.map((s) => TOOL_LABELS[s.tool] || s.tool).join(', ');
    const failList = failedSteps
      .map((s) => `${TOOL_LABELS[s.tool] || s.tool} (${s.error})`)
      .join(', ');
    messageSummary = `Completed ${okList}, with a small hiccup in ${failList}.`;
  } else {
    const failReasons = failedSteps.map((s) => s.error || 'Unknown error').join('; ');
    messageSummary = `Sorry, I couldn't finish crafting that gift: ${failReasons}`;
  }

  const totalDurationMs = Date.now() - startedAt;

  const response: NormalizedChatResponse = {
    success: overallStatus !== 'failed',
    sessionId: session.id,
    category: intent.category,
    message: messageSummary,
    assumptions:
      intent.assumptions && intent.assumptions.length > 0 ? intent.assumptions : undefined,
    outputs: allOutputs,
    execution: {
      status: overallStatus,
      steps,
      totalDurationMs,
    },
  };

  sessionService.appendMessage(session, {
    role: 'assistant',
    content: messageSummary,
    category: intent.category,
    assumptions: response.assumptions,
    outputs: allOutputs,
    execution: response.execution,
  });

  return response;
}
