'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Building2,
  ChevronRight,
  ClipboardList,
  Download,
  FileBadge2,
  GitBranch,
  Layers,
  Loader2,
  X,
} from 'lucide-react';
import { useStrategicData } from '@/components/providers/StrategicDataProvider';
import {
  buildObjectiveDrillDown,
  formatIndicatorValue,
} from '@/lib/domain/calculations';
import { getOrgUnit, PDCL_META } from '@/lib/domain/org-hierarchy';
import { PERSPECTIVE_META } from '@/lib/domain/portaria-002-2025';
import type { ObjectiveEvaluation } from '@/lib/domain/types';
import {
  ProgressBar,
  StatusBadge,
  VerificationBadge,
} from '@/components/ui/StatusBadge';
import { downloadOfficialPdf } from '@/lib/pdf/download-pdf';

interface ObjectiveDrillDownModalProps {
  objectiveEvaluation: ObjectiveEvaluation | null;
  onClose: () => void;
}

type DrillLevel = 2 | 3 | 4 | 5;

export function ObjectiveDrillDownModal({
  objectiveEvaluation,
  onClose,
}: ObjectiveDrillDownModalProps) {
  const { state, activeCycle, activeUserUnit } = useStrategicData();
  const [level, setLevel] = useState<DrillLevel>(2);
  const [selectedIeCode, setSelectedIeCode] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (!objectiveEvaluation) return;
    setLevel(2);
    setSelectedIeCode(objectiveEvaluation.objective.initiatives[0]?.code ?? null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [objectiveEvaluation, onClose]);

  const drillData = useMemo(() => {
    if (!objectiveEvaluation) return null;
    return buildObjectiveDrillDown(state, objectiveEvaluation, activeCycle.id);
  }, [state, objectiveEvaluation, activeCycle.id]);

  if (!objectiveEvaluation || !drillData) return null;

  const { objective } = objectiveEvaluation;
  const persp = PERSPECTIVE_META[objective.perspective];
  const ownerUnit = getOrgUnit(drillData.ownerUnitId);
  const activeIe =
    drillData.initiatives.find((i) => i.ieCode === selectedIeCode) ??
    drillData.initiatives[0];

  const handleExportOePdf = async () => {
    setExporting(true);
    try {
      await downloadOfficialPdf({
        docKind: 'relatorio_parcial',
        docCode: `PMMS-DRILL-${objective.id}-${activeCycle.id}`,
        docTypeLabel: `PAINEL DE MONITORAMENTO (5 NÍVEIS) — ${objective.code}`,
        title: `${objective.code} — ${objective.title}`,
        unitHeader: activeUserUnit.headerTitle,
        cycleName: activeCycle.name,
        statusLabel: `Atingimento Médio: ${objectiveEvaluation.averageProgress}%`,
        metadata: [
          { label: 'Perspectiva BSC', value: persp.label },
          { label: 'Unidade Gestora Titular', value: ownerUnit ? `${ownerUnit.code} — ${ownerUnit.name}` : drillData.ownerUnitId },
          { label: 'Metas Atingidas', value: `${objectiveEvaluation.achievedCount} de ${objectiveEvaluation.totalCount}` },
          { label: 'Planos Setoriais/Op. Vinculados', value: String(drillData.tacticalPlans.length) },
        ],
        sections: [
          {
            heading: 'Nível 2 — Metas Distribuídas nos 4 Ciclos Anuais de Gestão',
            table: {
              headers: ['Ciclo Anual', 'Meta Prevista (%)', 'Realizado (%)'],
              rows: drillData.annualCycles.map((c) => [
                c.label,
                `${c.plannedPercent}%`,
                `${c.actualPercent}%`,
              ]),
            },
          },
          {
            heading: 'Nível 3 — Indicadores do Ciclo Atual',
            table: {
              headers: ['Código', 'Indicador', 'Categoria PDCL', 'Atual', 'Progresso'],
              colWidths: [12, 42, 16, 16, 14],
              rows: objectiveEvaluation.indicators.map((ev) => [
                ev.indicator.code,
                ev.indicator.name,
                PDCL_META[ev.config.pdclCategory].label,
                formatIndicatorValue(ev.indicator, ev.currentValue),
                `${ev.progress}%`,
              ]),
            },
          },
          {
            heading: 'Nível 5 — Iniciativas Estratégicas (Pesos %, 5W2H e Evidências)',
            table: {
              headers: ['IE', 'Descrição', 'Peso', '5W2H', 'Evidências', 'Progresso'],
              colWidths: [12, 42, 10, 10, 12, 14],
              rows: drillData.initiatives.map((ie) => [
                ie.ieCode,
                ie.description,
                `${ie.weightPercent}%`,
                String(ie.actionPlans.length),
                String(ie.evidenceReports.length),
                `${ie.combinedProgress}%`,
              ]),
            },
          },
        ],
        filename: `PMMS_DrillDown_${objective.id}_${activeCycle.id}.pdf`,
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Drill-Down em 5 níveis de ${objective.code}`}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="border-b border-slate-200 bg-[#0B1F3A] px-6 py-4 text-white">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={onClose}
                  className="text-slate-300 underline-offset-2 hover:text-white hover:underline cursor-pointer"
                >
                  Nível 1: Mapa Estratégico
                </button>
                <ChevronRight className="h-3 w-3 text-slate-400" />
                <span className="rounded bg-[#C89B3C] px-2 py-0.5 text-[10px] font-extrabold text-[#071426]">
                  {objective.code}
                </span>
                <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-200">
                  {persp.shortLabel}
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                  <Building2 className="h-3 w-3" />
                  Titular: {ownerUnit?.code || drillData.ownerUnitId}
                </span>
              </div>
              <h2 className="mt-2 text-base font-bold leading-snug text-white sm:text-lg">
                {objective.title}
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                disabled={exporting}
                onClick={handleExportOePdf}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#C89B3C] px-3 py-1.5 text-xs font-bold text-[#071426] hover:bg-[#D9B052] cursor-pointer"
              >
                {exporting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                PDF OE
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar Drill-Down"
                className="rounded-lg bg-white/10 p-2 text-slate-200 hover:bg-white/20 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* 5-Level Depth Selector */}
          <div className="mt-4 flex flex-wrap gap-1.5">
            {(
              [
                { id: 2 as const, label: 'Nível 2: 4 Ciclos Anuais' },
                { id: 3 as const, label: 'Nível 3: Ciclo Atual' },
                { id: 4 as const, label: 'Nível 4: Evolução Mensal' },
                { id: 5 as const, label: 'Nível 5: IEs, 5W2H e Evidências' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLevel(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  level === tab.id
                    ? 'bg-white text-[#0B1F3A] shadow-xs'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {level === 2 ? (
            /* NÍVEL 2 — 4 CICLOS ANUAIS DE GESTÃO */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#0B1F3A]">
                    Nível 2 — Distribuição Quadrienal (4 Ciclos Anuais de Gestão = 100%)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Comparativo interanual entre a meta acumulada prevista por
                    ciclo e o desempenho apurado do {objective.code}.
                  </p>
                </div>
                <StatusBadge status={objectiveEvaluation.overallStatus} />
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
                <div className="h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={drillData.annualCycles}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                      <YAxis
                        domain={[0, 100]}
                        tickFormatter={(v) => `${v}%`}
                        tick={{ fontSize: 11, fill: '#64748b' }}
                      />
                      <Tooltip formatter={(val: number) => `${val}%`} />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Bar
                        dataKey="plannedPercent"
                        name="Meta Prevista (%)"
                        fill="#94a3b8"
                        radius={[6, 6, 0, 0]}
                      />
                      <Bar
                        dataKey="actualPercent"
                        name="Realizado (%)"
                        fill="#0B1F3A"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {drillData.annualCycles.map((c) => (
                  <div
                    key={c.cycleNumber}
                    className="rounded-xl border border-slate-200 bg-white p-3.5"
                  >
                    <p className="text-[11px] font-bold text-slate-500">
                      {c.label}
                    </p>
                    <p className="tabular-nums mt-1 text-xl font-extrabold text-[#0B1F3A]">
                      {c.actualPercent}%
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Previsto: <strong>{c.plannedPercent}%</strong>
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : level === 3 ? (
            /* NÍVEL 3 — CICLO ATUAL */
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-[#0B1F3A]">
                Nível 3 — Indicadores e Metas no Ciclo Atual ({activeCycle.name})
              </h3>
              {objectiveEvaluation.indicators.map((ev) => {
                const pdcl = PDCL_META[ev.config.pdclCategory];
                return (
                  <div
                    key={ev.indicator.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-[#0B1F3A] px-2 py-0.5 text-[10px] font-bold text-[#D9B052]">
                          {ev.indicator.code}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${pdcl.badgeClass}`}
                        >
                          {pdcl.pdclStep} • {pdcl.label}
                        </span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          {ev.config.calculationMode === 'regra_a_fases'
                            ? 'Regra A (Fases)'
                            : 'Regra B (Numérica)'}
                        </span>
                        {ev.latestMeasurement ? (
                          <VerificationBadge
                            status={ev.latestMeasurement.verificationStatus}
                            compact
                          />
                        ) : null}
                      </div>
                      <StatusBadge status={ev.status} compact />
                    </div>
                    <p className="text-xs font-bold text-slate-900">
                      {ev.indicator.name}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                      <span>
                        Atual:{' '}
                        <strong className="text-[#0B1F3A]">
                          {formatIndicatorValue(ev.indicator, ev.currentValue)}
                        </strong>{' '}
                        · {ev.indicator.metaLabel}
                      </span>
                      <span className="tabular-nums font-extrabold text-[#0B1F3A]">
                        {ev.progress}%
                      </span>
                    </div>
                    <ProgressBar value={ev.progress} status={ev.status} height="sm" />
                  </div>
                );
              })}
            </div>
          ) : level === 4 ? (
            /* NÍVEL 4 — COMPORTAMENTO MENSAL */
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-[#0B1F3A]">
                  Nível 4 — Comportamento Mensal do {objective.code} ({activeCycle.startYear})
                </h3>
                <p className="text-xs text-slate-500">
                  Evolução acumulada mês a mês dos indicadores vinculados ao
                  objetivo ao longo do ano vigente.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={drillData.monthlySeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="monthLabel" tick={{ fontSize: 11, fill: '#475569' }} />
                      <YAxis
                        domain={[0, 100]}
                        tickFormatter={(v) => `${v}%`}
                        tick={{ fontSize: 11, fill: '#64748b' }}
                      />
                      <Tooltip formatter={(val: number) => [`${val}%`, 'Progresso Médio']} />
                      <Line
                        type="monotone"
                        dataKey="averageProgress"
                        stroke="#0B1F3A"
                        strokeWidth={2.5}
                        dot={{ r: 3.5, fill: '#C89B3C', stroke: '#0B1F3A' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          ) : (
            /* NÍVEL 5 — DETALHAMENTO POR IE, PLANOS 5W2H E EVIDÊNCIAS */
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-[#0B1F3A]">
                  Nível 5 — Detalhamento por Iniciativa Estratégica (IE), Planos 5W2H e Evidências
                </h3>
                <p className="text-xs text-slate-500">
                  Selecione uma Iniciativa Estratégica para inspecionar seu peso
                  relativo, Planos de Ação 5W2H e Relatórios de Evidências.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {drillData.initiatives.map((ie) => (
                  <button
                    key={ie.ieCode}
                    type="button"
                    onClick={() => setSelectedIeCode(ie.ieCode)}
                    className={`rounded-xl border px-3 py-2 text-left text-xs transition cursor-pointer ${
                      activeIe?.ieCode === ie.ieCode
                        ? 'border-[#0B1F3A] bg-[#0B1F3A] text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="font-extrabold">{ie.ieCode}</span>
                    <span className="ml-2 rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-bold">
                      Peso {ie.weightPercent}% • {ie.combinedProgress}%
                    </span>
                  </button>
                ))}
              </div>

              {activeIe ? (
                <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="rounded bg-[#0B1F3A] px-2 py-0.5 text-[10px] font-bold text-[#D9B052]">
                        {activeIe.ieCode} • Peso {activeIe.weightPercent}% no {objective.code}
                      </span>
                      <p className="mt-1.5 text-sm font-bold text-slate-900">
                        {activeIe.description}
                      </p>
                      {activeIe.linkedIndicator ? (
                        <p className="mt-0.5 text-xs text-slate-600">
                          Indicador vinculado:{' '}
                          <strong>{activeIe.linkedIndicator.indicator.code}</strong> —{' '}
                          {activeIe.linkedIndicator.indicator.name} ({activeIe.linkedIndicator.progress}%)
                        </p>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href="/desdobramento?tab=alinhamento"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
                      >
                        <Layers className="h-3.5 w-3.5 text-[#C89B3C]" />
                        Alinhamento Vertical
                      </Link>
                      <Link
                        href="/desdobramento"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#102A4C]"
                      >
                        <GitBranch className="h-3.5 w-3.5 text-[#D9B052]" />
                        Gerir no Desdobramento
                      </Link>
                    </div>
                  </div>

                  {/* Linked 5W2H / OKR Execution Plans */}
                  <div className="space-y-2">
                    <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <ClipboardList className="h-3.5 w-3.5 text-indigo-600" />
                      Planos de Execução 5W2H / OKR Vinculados ({activeIe.actionPlans.length})
                    </p>
                    {activeIe.actionPlans.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-slate-300 bg-white p-3 text-xs text-slate-500">
                        Nenhum Plano 5W2H ou OKR cadastrado para esta IE ainda.
                      </p>
                    ) : (
                      activeIe.actionPlans.map(({ plan, phaseProgress }) => {
                        const isOkr = plan.executionMethod === 'okr';
                        return (
                          <div
                            key={plan.id}
                            className="rounded-xl border border-slate-200 bg-white p-3 text-xs space-y-1.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold uppercase ${
                                    isOkr
                                      ? 'bg-violet-700 text-white'
                                      : 'bg-[#0B1F3A] text-[#D9B052]'
                                  }`}
                                >
                                  {isOkr ? 'OKR' : '5W2H'}
                                </span>
                                <span className="font-mono font-bold text-[#0B1F3A]">
                                  {plan.docCode}
                                </span>
                              </div>
                              <span className="tabular-nums rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800 ring-1 ring-emerald-200">
                                {isOkr ? 'Avanço OKR' : 'Execução Fases (Regra A)'}:{' '}
                                {phaseProgress}%
                              </span>
                            </div>
                            <p className="font-semibold text-slate-800">
                              {isOkr ? plan.okrObjective || plan.what : plan.what}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Responsável: {plan.who} • Prazo: {plan.whenStart} a {plan.whenEnd}
                            </p>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Linked Evidences */}
                  <div className="space-y-2">
                    <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <FileBadge2 className="h-3.5 w-3.5 text-emerald-600" />
                      Relatórios de Evidências Vinculados ({activeIe.evidenceReports.length})
                    </p>
                    {activeIe.evidenceReports.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-slate-300 bg-white p-3 text-xs text-slate-500">
                        Nenhuma evidência registrada para esta IE ainda.
                      </p>
                    ) : (
                      activeIe.evidenceReports.map((ev) => (
                        <div
                          key={ev.id}
                          className="rounded-xl border border-slate-200 bg-white p-3 text-xs space-y-1"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono font-bold text-[#0B1F3A]">
                              {ev.docCode} ({ev.period})
                            </span>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                              {ev.status.replaceAll('_', ' ')}
                            </span>
                          </div>
                          <p className="text-slate-700">{ev.executionSummary}</p>
                          <p className="text-[11px] font-semibold text-emerald-800">
                            Lastro ({ev.materialType}): {ev.materialReference}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
            <Layers className="h-3.5 w-3.5 text-[#0B1F3A]" />
            Drill-Down Multinível SisGEGov/PMMS (Níveis 1 a 5)
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
