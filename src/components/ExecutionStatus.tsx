import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import type { ExecutionStep, ExecutionStatusType } from '../services/api.ts';

interface ExecutionStatusProps {
  status: ExecutionStatusType;
  steps: ExecutionStep[];
  totalDurationMs: number;
  category?: string;
}

const STATUS_META: Record<
  ExecutionStatusType,
  {
    label: string;
    icon: React.FC<{ className?: string }>;
    textColor: string;
    borderColor: string;
    bgColor: string;
  }
> = {
  completed: {
    label: 'Verified Execution Complete',
    icon: CheckCircle2,
    textColor: 'text-[#16A34A]',
    borderColor: 'border-[#16A34A]/30',
    bgColor: 'bg-[#16A34A]/10',
  },
  partial: {
    label: 'Partial Tool Execution',
    icon: AlertTriangle,
    textColor: 'text-[#D97706]',
    borderColor: 'border-[#D97706]/30',
    bgColor: 'bg-[#D97706]/10',
  },
  failed: {
    label: 'Tool Execution Failed',
    icon: XCircle,
    textColor: 'text-[#DC2626]',
    borderColor: 'border-[#DC2626]/30',
    bgColor: 'bg-[#DC2626]/10',
  },
  needs_input: {
    label: 'Clarification Needed (No Tools Run)',
    icon: HelpCircle,
    textColor: 'text-[#F5C451]',
    borderColor: 'border-[#F5C451]/30',
    bgColor: 'bg-[#F5C451]/10',
  },
  declined: {
    label: 'Request Declined by Safety Policy',
    icon: ShieldAlert,
    textColor: 'text-[#DC2626]',
    borderColor: 'border-[#DC2626]/30',
    bgColor: 'bg-[#DC2626]/10',
  },
};

export const ExecutionStatus: React.FC<ExecutionStatusProps> = ({
  status,
  steps,
  totalDurationMs,
  category,
}) => {
  const meta = STATUS_META[status] || STATUS_META.completed;
  const StatusIcon = meta.icon;

  return (
    <div
      className={`mt-3 rounded-xl border ${meta.borderColor} ${meta.bgColor} px-3.5 py-2.5 text-xs`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <StatusIcon className={`w-4 h-4 ${meta.textColor} shrink-0`} />
          <span className={`font-semibold ${meta.textColor}`}>{meta.label}</span>
          {category && (
            <>
              <span className="text-slate-500" aria-hidden="true">
                ·
              </span>
              <span className="text-slate-300 capitalize">Domain: {category}</span>
            </>
          )}
        </div>
        <span className="font-mono tabular-nums text-slate-400">
          {(totalDurationMs / 1000).toFixed(2)}s total
        </span>
      </div>

      {steps.length > 0 && (
        <div className="mt-2 pt-2 border-t border-white/10 space-y-1.5">
          {steps.map((step, idx) => (
            <div
              key={`${step.tool}_${idx}`}
              className="flex flex-wrap items-center justify-between gap-2 text-slate-200"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Wrench className="w-3.5 h-3.5 text-[#22D3EE] shrink-0" />
                <span className="font-mono text-[#22D3EE] font-medium">{step.tool}</span>
                <span className="text-slate-500" aria-hidden="true">
                  ·
                </span>
                <span className="truncate text-slate-300">
                  {step.status === 'completed' ? step.summary : step.error || step.summary}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                <span
                  className={
                    step.status === 'completed'
                      ? 'text-[#16A34A]'
                      : step.status === 'failed'
                        ? 'text-[#DC2626]'
                        : 'text-slate-400'
                  }
                >
                  {step.status}
                </span>
                <span className="text-slate-500" aria-hidden="true">
                  ·
                </span>
                <span className="text-slate-400">{step.durationMs}ms</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
