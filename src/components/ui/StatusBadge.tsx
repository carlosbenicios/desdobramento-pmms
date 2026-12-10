'use client';

import React from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FlaskConical,
  Minus,
  RotateCcw,
} from 'lucide-react';
import { STATUS_META, VERIFICATION_META } from '@/lib/domain/calculations';
import type { EvaluationStatus, VerificationStatus } from '@/lib/domain/types';

export function StatusBadge({
  status,
  compact = false,
}: {
  status: EvaluationStatus;
  compact?: boolean;
}) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap ${
        meta.bgClass
      } ${meta.textClass} ${meta.borderClass} ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      {compact ? meta.shortLabel : meta.label}
    </span>
  );
}

export function VerificationBadge({
  status,
  compact = false,
}: {
  status: VerificationStatus;
  compact?: boolean;
}) {
  const meta = VERIFICATION_META[status];
  const Icon =
    status === 'verified'
      ? CheckCircle2
      : status === 'returned'
      ? RotateCcw
      : Clock;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-semibold whitespace-nowrap ${
        meta.bgClass
      } ${meta.textClass} ${meta.borderClass} ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
      }`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      {compact ? meta.shortLabel : meta.label}
    </span>
  );
}

export function PilotBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-violet-200 bg-violet-50 px-1.5 py-0.5 text-[10px] font-bold text-violet-800 whitespace-nowrap">
      <FlaskConical className="h-2.5 w-2.5 shrink-0" />
      Piloto PoC
    </span>
  );
}

export function TrendPill({
  trend,
}: {
  trend: 'improving' | 'declining' | 'stable' | 'none';
}) {
  if (trend === 'none') return null;
  if (trend === 'improving') {
    return (
      <span
        className="inline-flex items-center gap-0.5 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700"
        title="Evolução positiva frente à medição anterior"
      >
        <ArrowUpRight className="h-3 w-3" />
        Melhora
      </span>
    );
  }
  if (trend === 'declining') {
    return (
      <span
        className="inline-flex items-center gap-0.5 rounded-md bg-red-50 px-1.5 py-0.5 text-[11px] font-semibold text-red-700"
        title="Piora frente à medição anterior"
      >
        <ArrowDownRight className="h-3 w-3" />
        Queda
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-0.5 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600"
      title="Estável frente à medição anterior"
    >
      <Minus className="h-3 w-3" />
      Estável
    </span>
  );
}

export function ProgressBar({
  value,
  status,
  height = 'md',
}: {
  value: number;
  status: EvaluationStatus;
  height?: 'sm' | 'md';
}) {
  const color = STATUS_META[status].color;
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div
      className={`w-full overflow-hidden rounded-full bg-slate-100 ${
        height === 'sm' ? 'h-1.5' : 'h-2.5'
      }`}
    >
      <div
        className="h-full rounded-full transition-all duration-500 ease-out"
        style={{ width: `${clamped}%`, backgroundColor: color }}
      />
    </div>
  );
}
