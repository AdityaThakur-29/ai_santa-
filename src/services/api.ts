export type Category =
  | 'creative'
  | 'developer'
  | 'research'
  | 'productivity'
  | 'learning'
  | 'unsupported';

export type ToolName =
  | 'createStudyPlan'
  | 'generateQuiz'
  | 'explainConcept'
  | 'createInvitation'
  | 'generateCaption'
  | 'generateImage'
  | 'debugCode'
  | 'createReport';

export interface OutputArtifact {
  id: string;
  tool: ToolName;
  type: 'plan' | 'quiz' | 'html' | 'code' | 'document' | 'text' | 'image';
  title: string;
  subtitle?: string;
  content: string;
  data?: Record<string, any>;
}

export interface ExecutionStep {
  tool: ToolName;
  status: 'completed' | 'failed' | 'skipped';
  durationMs: number;
  summary: string;
  error?: string;
}

export type ExecutionStatusType =
  | 'completed'
  | 'partial'
  | 'failed'
  | 'needs_input'
  | 'declined';

export interface ChatApiResponse {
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
  error?: {
    code: string;
    message: string;
  };
}

export interface ChatThreadItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  category?: Category;
  assumptions?: string[];
  outputs?: OutputArtifact[];
  execution?: {
    status: ExecutionStatusType;
    steps: ExecutionStep[];
    totalDurationMs: number;
  };
  isError?: boolean;
  errorCode?: string;
  originalWish?: string;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

async function fetchJsonSafe(url: string, options: RequestInit): Promise<{ res: Response; data: any }> {
  const res = await fetch(url, options);
  const rawText = await res.text();
  const trimmed = rawText.trim();

  // Guard against HTML responses from standalone Vite dev server or gateway timeout pages
  if (trimmed.startsWith('<') || trimmed.toLowerCase().startsWith('<!doctype')) {
    throw new Error('HTML_RESPONSE_FALLBACK');
  }

  try {
    const data = JSON.parse(trimmed);
    return { res, data };
  } catch {
    throw new Error('Server returned an unexpected non-JSON response. Please retry your wish.');
  }
}

export async function sendWishRequest({
  sessionId,
  message,
}: {
  sessionId?: string;
  message: string;
}): Promise<ChatApiResponse> {
  const payload: RequestInit = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, message }),
  };

  let result: { res: Response; data: any };
  try {
    result = await fetchJsonSafe(`${API_BASE}/api/chat`, payload);
  } catch (err: any) {
    // If running standalone Vite on :5173 without VITE_API_BASE_URL set, try localhost:5050 automatically
    if (err?.message === 'HTML_RESPONSE_FALLBACK' && !API_BASE && typeof window !== 'undefined') {
      try {
        result = await fetchJsonSafe('http://localhost:5050/api/chat', payload);
      } catch {
        throw new Error(
          'Could not reach the SANTA AI backend server. Please try again in a moment.'
        );
      }
    } else {
      throw err;
    }
  }

  const { res, data } = result;
  if (!res.ok || data.success === false) {
    const errMsg = data?.error?.message || 'Failed to process your wish.';
    const errCode = data?.error?.code || 'AI_PROVIDER_ERROR';
    const err = new Error(errMsg) as Error & { code?: string; responseData?: ChatApiResponse };
    err.code = errCode;
    err.responseData = data;
    throw err;
  }

  return data as ChatApiResponse;
}

export async function clearSessionRequest(sessionId: string): Promise<void> {
  try {
    await fetch(`${API_BASE}/api/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
    });
  } catch {
    // ignore cleanup error
  }
}
