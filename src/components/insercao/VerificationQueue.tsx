'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCheck,
  CheckCircle2,
  ClipboardCheck,
  FlaskConical,
  RotateCcw,
  Search,
  UserCheck,
} from 'lucide-react';
import { useStrategicData } from '@/components/providers/StrategicDataProvider';
import {
  formatIndicatorValue,
  formatNumber,
  formatPeriodLabel,
} from '@/lib/domain/calculations';
import { INDICATOR_MAP, OBJECTIVE_MAP } from '@/lib/domain/portaria-002-2025';
import type { VerificationStatus } from '@/lib/domain/types';
import { PilotBadge, VerificationBadge } from '@/components/ui/StatusBadge';

export function VerificationQueue() {
  const {
    activeCycle,
    activeConfigs,
    cycleMeasurements,
    verificationStats,
    verifyMeasurement,
    bulkVerifyMeasurements,
  } = useStrategicData();

  const [statusFilter, setStatusFilter] = useState<
    VerificationStatus | 'all'
  >('pending_review');
  const [pilotOnly, setPilotOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [auditorName, setAuditorName] = useState('PM-2 / DPE — Verificação PoC');
  const [returningId, setReturningId] = useState<string | null>(null);
  const [returnReason, setReturnReason] = useState('');

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...cycleMeasurements]
      .sort((a, b) => {
        // Pending first, then returned, then verified; newest period first
        const rank = (s: VerificationStatus) =>
          s === 'pending_review' ? 0 : s === 'returned' ? 1 : 2;
        const diff = rank(a.verificationStatus) - rank(b.verificationStatus);
        if (diff !== 0) return diff;
        return b.period.localeCompare(a.period);
      })
      .map((m) => {
        const indicator = INDICATOR_MAP.get(m.indicatorId);
        const objective = indicator
          ? OBJECTIVE_MAP.get(indicator.objectiveId)
          : undefined;
        const config = activeConfigs[m.indicatorId];
        return { m, indicator, objective, config };
      })
      .filter(({ m, indicator, objective, config }) => {
        if (!indicator) return false;
        if (statusFilter !== 'all' && m.verificationStatus !== statusFilter) {
          return false;
        }
        if (pilotOnly && !config?.inPilotScope) return false;
        if (!q) return true;
        return (
          indicator.code.toLowerCase().includes(q) ||
          indicator.name.toLowerCase().includes(q) ||
          (objective?.code.toLowerCase().includes(q) ?? false) ||
          (m.recordedBy?.toLowerCase().includes(q) ?? false) ||
          (m.notes?.toLowerCase().includes(q) ?? false) ||
          formatPeriodLabel(m.period).toLowerCase().includes(q)
        );
      });
  }, [cycleMeasurements, activeConfigs, statusFilter, pilotOnly, search]);

  const visiblePendingIds = useMemo(
    () =>
      rows
        .filter((r) => r.m.verificationStatus === 'pending_review')
        .map((r) => r.m.id),
    [rows]
  );

  const handleConfirmReturn = (measurementId: string) => {
    verifyMeasurement(
      measurementId,
      'returned',
      auditorName,
      returnReason.trim() || 'Ajustar valor apurado ou anexar evidência comprobatória.'
    );
    setReturningId(null);
    setReturnReason('');
  };

  return (
    <div className="space-y-4">
      {/* Verification Governance Header */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3A] text-[#D9B052]">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Fluxo de Verificação Técnica (PM-2 / DPE) — {activeCycle.name}
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Conferência dos lançamentos realizados pelas unidades antes da
                consolidação oficial no painel gerencial (Art. 3º, Inciso II).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5">
              <UserCheck className="h-3.5 w-3.5 text-slate-500" />
              <input
                type="text"
                value={auditorName}
                onChange={(e) => setAuditorName(e.target.value)}
                aria-label="Verificador responsável"
                placeholder="Auditor PM-2 ou Homologador DPE"
                className="w-52 bg-transparent text-xs font-semibold text-slate-800 focus:outline-none"
              />
            </div>

            {visiblePendingIds.length > 0 ? (
              <button
                type="button"
                onClick={() =>
                  bulkVerifyMeasurements(visiblePendingIds, auditorName)
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-800 cursor-pointer"
              >
                <CheckCheck className="h-4 w-4" />
                Validar Pendentes ({visiblePendingIds.length})
              </button>
            ) : null}
          </div>
        </div>

        {/* Filter Strip */}
        <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['pending_review', `Pendentes (${verificationStats.pendingCount})`],
                ['returned', `Devolvidos (${verificationStats.returnedCount})`],
                ['verified', `Validados (${verificationStats.verifiedCount})`],
                ['all', `Todos (${verificationStats.totalCount})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  statusFilter === key
                    ? 'bg-[#0B1F3A] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setPilotOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                pilotOnly
                  ? 'border-violet-300 bg-violet-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-violet-50'
              }`}
            >
              <FlaskConical className="h-3.5 w-3.5" />
              Apenas Piloto PoC
            </button>
          </div>

          <div className="relative w-full lg:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar indicador, responsável..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-900 focus:border-[#0B1F3A] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Queue List */}
      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
          <p className="mt-2 text-sm font-bold text-slate-800">
            Nenhum lançamento neste filtro de verificação
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Altere o status acima ou lance novas medições nas abas Guiado ou Em
            Lote.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map(({ m, indicator, objective, config }) => {
            if (!indicator) return null;
            const isMulti = indicator.inputHelper === 'multi_metric';
            const valueDisplay =
              isMulti && m.subMetricValues
                ? indicator.subMetrics
                    ?.map(
                      (sm) =>
                        `${sm.label}: ${
                          m.subMetricValues?.[sm.id] !== undefined
                            ? formatNumber(m.subMetricValues[sm.id], 0)
                            : '—'
                        }`
                    )
                    .join(' · ')
                : formatIndicatorValue(indicator, m.value);

            return (
              <div
                key={m.id}
                className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs transition hover:border-slate-300"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[#0B1F3A] px-2 py-0.5 text-[11px] font-bold text-white">
                        {objective?.code} • {indicator.code}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                        {formatPeriodLabel(m.period)}
                      </span>
                      <VerificationBadge status={m.verificationStatus} />
                      {config?.inPilotScope ? <PilotBadge /> : null}
                    </div>

                    <h3 className="mt-1.5 text-sm font-bold text-slate-900">
                      {indicator.name}
                    </h3>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span>
                        Valor apurado:{' '}
                        <strong className="tabular-nums text-[#0B1F3A]">
                          {valueDisplay}
                        </strong>
                      </span>
                      <span>
                        Meta: <strong className="text-slate-800">{indicator.metaLabel}</strong>
                      </span>
                      <span>
                        Alimentado por:{' '}
                        <strong className="text-slate-800">
                          {m.recordedBy || 'Lançamento Manual'}
                        </strong>
                      </span>
                    </div>

                    {m.notes ? (
                      <p className="mt-1 text-xs text-slate-500">
                        <strong>Evidência / Obs.:</strong> {m.notes}
                      </p>
                    ) : null}

                    {m.verifiedBy ? (
                      <p
                        className={`mt-1.5 rounded-lg px-2.5 py-1 text-[11px] ${
                          m.verificationStatus === 'returned'
                            ? 'bg-red-50 text-red-800'
                            : 'bg-emerald-50 text-emerald-800'
                        }`}
                      >
                        <strong>
                          {m.verificationStatus === 'returned'
                            ? 'Devolvido por'
                            : 'Validado por'}{' '}
                          {m.verifiedBy}
                        </strong>
                        {m.verifiedAt
                          ? ` em ${new Date(m.verifiedAt).toLocaleString('pt-BR')}`
                          : ''}
                        {m.verificationNotes ? ` — ${m.verificationNotes}` : ''}
                      </p>
                    ) : null}
                  </div>

                  {/* Verification Action Buttons */}
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {m.verificationStatus !== 'verified' ? (
                      <button
                        type="button"
                        onClick={() =>
                          verifyMeasurement(m.id, 'verified', auditorName)
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-800 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Validar
                      </button>
                    ) : null}

                    {returningId === m.id ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <input
                          type="text"
                          value={returnReason}
                          onChange={(e) => setReturnReason(e.target.value)}
                          placeholder="Motivo da devolução..."
                          className="w-56 rounded-xl border border-red-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-red-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleConfirmReturn(m.id)}
                          className="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setReturningId(null);
                            setReturnReason('');
                          }}
                          className="rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setReturningId(m.id);
                          setReturnReason(m.verificationNotes || '');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Devolver p/ Ajuste
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
