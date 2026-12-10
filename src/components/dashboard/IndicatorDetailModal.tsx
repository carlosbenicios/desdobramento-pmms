'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import {
  Calendar,
  ClipboardEdit,
  Database,
  Target,
  UserCheck,
  X,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  formatIndicatorValue,
  formatNumber,
  formatPeriodLabel,
} from '@/lib/domain/calculations';
import { OBJECTIVE_MAP, PERSPECTIVE_META } from '@/lib/domain/portaria-002-2025';
import type { IndicatorEvaluation } from '@/lib/domain/types';
import {
  PilotBadge,
  ProgressBar,
  StatusBadge,
  TrendPill,
  VerificationBadge,
} from '@/components/ui/StatusBadge';

interface IndicatorDetailModalProps {
  evaluation: IndicatorEvaluation | null;
  cycleEndYear?: number;
  onClose: () => void;
}

export function IndicatorDetailModal({
  evaluation,
  cycleEndYear = 2027,
  onClose,
}: IndicatorDetailModalProps) {
  useEffect(() => {
    if (!evaluation) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [evaluation, onClose]);

  if (!evaluation) return null;

  const { indicator, config, history } = evaluation;
  const objective = OBJECTIVE_MAP.get(indicator.objectiveId);
  const perspectiveMeta = objective
    ? PERSPECTIVE_META[objective.perspective]
    : null;

  const isMultiMetric = indicator.inputHelper === 'multi_metric';

  const chartData = !isMultiMetric
    ? history
        .filter((m) => m.value !== null)
        .map((m) => ({
          period: formatPeriodLabel(m.period, true),
          fullPeriod: formatPeriodLabel(m.period),
          value: m.value as number,
        }))
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-slate-950/55 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Detalhes do indicador ${indicator.code}`}
    >
      <div
        className="flex h-full w-full max-w-2xl flex-col overflow-hidden bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="border-b border-slate-200 bg-[#0B1F3A] px-6 py-5 text-white">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-[#C89B3C] px-2 py-0.5 text-xs font-bold text-[#071426]">
                  {objective?.code} • {indicator.code}
                </span>
                {perspectiveMeta ? (
                  <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-medium text-slate-200">
                    {perspectiveMeta.shortLabel}
                  </span>
                ) : null}
                {config.inPilotScope ? <PilotBadge /> : null}
              </div>
              <h2 className="mt-2.5 text-base font-bold leading-snug text-white">
                {indicator.name}
              </h2>
              {objective ? (
                <p className="mt-1 text-xs text-slate-300">{objective.title}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-white/10 p-2 text-slate-200 transition hover:bg-white/20 hover:text-white cursor-pointer"
              aria-label="Fechar painel"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {/* Status & KPI Summary */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <StatusBadge status={evaluation.status} />
                <TrendPill trend={evaluation.trend} />
              </div>
              <span className="tabular-nums text-lg font-extrabold text-slate-900">
                {evaluation.progress}%{' '}
                <span className="text-xs font-medium text-slate-500">
                  da meta
                </span>
              </span>
            </div>

            <div className="mt-3">
              <ProgressBar value={evaluation.progress} status={evaluation.status} />
            </div>

            <p className="mt-2.5 text-xs font-medium text-slate-700">
              {evaluation.statusReason}
            </p>

            {!isMultiMetric ? (
              <div className="mt-4 grid grid-cols-3 gap-3 border-t border-slate-200 pt-3">
                <div>
                  <p className="text-[11px] font-medium text-slate-500">
                    Linha de Base ({config.baselineYear})
                  </p>
                  <p className="tabular-nums mt-0.5 text-sm font-bold text-slate-800">
                    {formatIndicatorValue(indicator, evaluation.baselineValue)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-500">
                    Valor Atual
                  </p>
                  <p className="tabular-nums mt-0.5 text-sm font-bold text-[#0B1F3A]">
                    {formatIndicatorValue(indicator, evaluation.currentValue)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-500">
                    Meta {cycleEndYear}
                  </p>
                  <p className="tabular-nums mt-0.5 text-sm font-bold text-emerald-700">
                    {evaluation.computedTarget !== undefined
                      ? formatIndicatorValue(indicator, evaluation.computedTarget)
                      : indicator.metaLabel}
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-2.5 border-t border-slate-200 pt-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Detalhamento por Métrica (Meta: +10% cada)
                </p>
                {evaluation.subMetricEvaluations?.map((sm) => (
                  <div
                    key={sm.id}
                    className="rounded-xl border border-slate-200 bg-white p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800">
                        {sm.label}
                      </span>
                      <StatusBadge status={sm.status} compact />
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <span className="text-[10px] text-slate-500">
                          Base {config.baselineYear}
                        </span>
                        <p className="tabular-nums font-semibold text-slate-700">
                          {sm.baseline !== undefined ? formatNumber(sm.baseline, 0) : '—'}
                        </p>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500">Atual</span>
                        <p className="tabular-nums font-semibold text-slate-900">
                          {sm.current !== undefined ? formatNumber(sm.current, 0) : '—'}
                        </p>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500">Meta (+10%)</span>
                        <p className="tabular-nums font-semibold text-emerald-700">
                          {sm.computedTarget !== undefined
                            ? formatNumber(sm.computedTarget, 0)
                            : '—'}
                        </p>
                      </div>
                    </div>
                    <div className="mt-2">
                      <ProgressBar value={sm.progress} status={sm.status} height="sm" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Historical Chart */}
          {!isMultiMetric && chartData.length > 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Evolução das Medições
                </h3>
                <span className="text-[11px] font-medium text-slate-500">
                  {indicator.metaLabel}
                </span>
              </div>
              <div className="h-[190px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={chartData}
                    margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="period"
                      tick={{ fontSize: 11, fill: '#64748b' }}
                    />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} width={56} />
                    <Tooltip
                      formatter={(val: number) => [
                        formatIndicatorValue(indicator, val),
                        'Apurado',
                      ]}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                    {evaluation.computedTarget !== undefined ? (
                      <ReferenceLine
                        y={evaluation.computedTarget}
                        stroke="#059669"
                        strokeDasharray="4 4"
                        strokeWidth={2}
                      />
                    ) : null}
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="#0B1F3A"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#C89B3C', stroke: '#0B1F3A', strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : null}

          {/* Governance Metadata */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <Target className="h-3.5 w-3.5 text-[#C89B3C]" />
                Meta Oficial da Portaria
              </div>
              <p className="mt-1 text-xs font-bold text-slate-900">
                {indicator.metaLabel}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <UserCheck className="h-3.5 w-3.5 text-[#C89B3C]" />
                Setor Responsável
              </div>
              <p className="mt-1 text-xs font-bold text-slate-900">
                {config.responsibleUnit}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <Calendar className="h-3.5 w-3.5 text-[#C89B3C]" />
                Periodicidade de Coleta
              </div>
              <p className="mt-1 text-xs font-bold text-slate-900">
                {config.frequency}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <Database className="h-3.5 w-3.5 text-[#C89B3C]" />
                Origem / Base
              </div>
              <p className="mt-1 text-xs font-bold text-slate-900">
                Inserção Manual
                {config.futureSourceNotes.trim() ? (
                  <span className="font-normal text-slate-500">
                    {' '}
                    (Base: {config.futureSourceNotes})
                  </span>
                ) : null}
              </p>
            </div>
          </div>

          {/* Linked Strategic Initiatives */}
          {objective && objective.initiatives.length > 0 ? (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Iniciativas Estratégicas Vinculadas ({objective.code})
              </h3>
              <ul className="mt-2 space-y-1.5">
                {objective.initiatives.map((ie) => (
                  <li
                    key={ie.code}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-700"
                  >
                    <strong className="font-bold text-[#0B1F3A]">
                      {ie.code}:
                    </strong>{' '}
                    {ie.description}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {/* Measurement History Table */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Histórico de Lançamentos ({history.length})
            </h3>
            {history.length === 0 ? (
              <p className="mt-2 rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                Nenhuma medição registrada para este indicador.
              </p>
            ) : (
              <div className="mt-2 overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] font-semibold text-slate-600">
                    <tr>
                      <th className="px-3 py-2">Período</th>
                      <th className="px-3 py-2">Valor Apurado</th>
                      <th className="px-3 py-2">Verificação</th>
                      <th className="px-3 py-2">Observações / Parecer</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {[...history].reverse().map((m) => (
                      <tr key={m.id} className="hover:bg-slate-50/60">
                        <td className="px-3 py-2.5 align-top whitespace-nowrap">
                          <div className="font-semibold text-slate-800">
                            {formatPeriodLabel(m.period)}
                          </div>
                          {m.recordedBy ? (
                            <div className="text-[10px] text-slate-400">
                              {m.recordedBy}
                            </div>
                          ) : null}
                        </td>
                        <td className="tabular-nums px-3 py-2.5 align-top font-bold text-[#0B1F3A]">
                          {isMultiMetric && m.subMetricValues
                            ? Object.entries(m.subMetricValues)
                                .map(([k, v]) => {
                                  const sm = indicator.subMetrics?.find(
                                    (s) => s.id === k
                                  );
                                  return `${sm?.label ?? k}: ${formatNumber(v, 0)}`;
                                })
                                .join(' · ')
                            : formatIndicatorValue(indicator, m.value)}
                        </td>
                        <td className="px-3 py-2.5 align-top">
                          <VerificationBadge
                            status={m.verificationStatus}
                            compact
                          />
                          {m.verifiedBy ? (
                            <div className="mt-0.5 text-[10px] text-slate-500">
                              por {m.verifiedBy}
                            </div>
                          ) : null}
                        </td>
                        <td className="px-3 py-2.5 align-top text-slate-600">
                          <div>{m.notes || '—'}</div>
                          {m.verificationNotes ? (
                            <div className="mt-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-medium text-rose-800">
                              Parecer PM-2/DPE: {m.verificationNotes}
                            </div>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 cursor-pointer"
          >
            Fechar
          </button>
          <Link
            href={`/insercao?oe=${indicator.objectiveId}&ind=${indicator.id}`}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#102A4C]"
          >
            <ClipboardEdit className="h-4 w-4 text-[#D9B052]" />
            Lançar ou Editar Medição
          </Link>
        </div>
      </div>
    </div>
  );
}
