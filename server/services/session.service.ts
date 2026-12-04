import { nanoid } from 'nanoid';
import type { ExecutionStep, ExecutionStatusType, OutputArtifact, ToolName } from '../validators/schemas.ts';

export interface SessionMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  category?: string;
  assumptions?: string[];
  outputs?: OutputArtifact[];
  execution?: {
    status: ExecutionStatusType;
    steps: ExecutionStep[];
    totalDurationMs: number;
  };
}

export interface StoredArtifactSummary {
  id: string;
  tool: ToolName;
  args: Record<string, unknown>;
  title: string;
  summaryText: string;
  createdAt: string;
}

export interface SessionRecord {
  id: string;
  createdAt: number;
  updatedAt: number;
  messages: SessionMessage[];
  artifacts: StoredArtifactSummary[];
}

const MAX_MESSAGES = 12;
const MAX_ARTIFACTS = 6;
const SESSION_TTL_MS = 1000 * 60 * 60 * 2; // 2 hours

class SessionService {
  private store = new Map<string, SessionRecord>();

  constructor() {
    // Periodic TTL sweep every 15 minutes
    setInterval(() => this.sweepExpired(), 1000 * 60 * 15).unref?.();
  }

  public getOrCreate(sessionId?: string): SessionRecord {
    if (sessionId && this.store.has(sessionId)) {
      const existing = this.store.get(sessionId)!;
      existing.updatedAt = Date.now();
      return existing;
    }
    const newId = sessionId && sessionId.trim().length > 0 ? sessionId.trim() : `santa_${nanoid(10)}`;
    const record: SessionRecord = {
      id: newId,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
      artifacts: [],
    };
    this.store.set(newId, record);
    return record;
  }

  public get(sessionId: string): SessionRecord | undefined {
    return this.store.get(sessionId);
  }

  public appendMessage(session: SessionRecord, msg: Omit<SessionMessage, 'id' | 'timestamp'>): SessionMessage {
    const fullMsg: SessionMessage = {
      ...msg,
      id: `msg_${nanoid(8)}`,
      timestamp: new Date().toISOString(),
    };
    session.messages.push(fullMsg);
    if (session.messages.length > MAX_MESSAGES) {
      session.messages = session.messages.slice(-MAX_MESSAGES);
    }
    session.updatedAt = Date.now();
    return fullMsg;
  }

  public addArtifact(
    session: SessionRecord,
    entry: { tool: ToolName; args: Record<string, unknown>; outputs: OutputArtifact[] }
  ): void {
    const primary = entry.outputs[0];
    if (!primary) return;

    const summary: StoredArtifactSummary = {
      id: primary.id,
      tool: entry.tool,
      args: entry.args,
      title: primary.title,
      summaryText: `${entry.tool} -> "${primary.title}" with args ${JSON.stringify(entry.args).slice(0, 320)}`,
      createdAt: new Date().toISOString(),
    };
    session.artifacts.push(summary);
    if (session.artifacts.length > MAX_ARTIFACTS) {
      session.artifacts = session.artifacts.slice(-MAX_ARTIFACTS);
    }
    session.updatedAt = Date.now();
  }

  public delete(sessionId: string): boolean {
    return this.store.delete(sessionId);
  }

  private sweepExpired(): void {
    const now = Date.now();
    for (const [id, session] of this.store.entries()) {
      if (now - session.updatedAt > SESSION_TTL_MS) {
        this.store.delete(id);
      }
    }
  }
}

export const sessionService = new SessionService();
