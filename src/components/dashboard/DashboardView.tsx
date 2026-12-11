'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardEdit,
  Download,
  Eye,
  Filter,
  FlaskConical,
  Layers,
  Search,
  ShieldCheck,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useStrategicData } from '@/components/providers/StrategicDataProvider';
import {
  buildDashboardSummary,
  evaluateAllObjectives,
  formatIndicatorValue,
  formatNumber,
  formatPeriodLabel,
  STATUS_META,
} from '@/lib/domain/calculations';
import {
  PERSPECTIVE_META,
  PERSPECTIVE_ORDER,
  PORTARIA_METADATA,
  TOTAL_DDE_2026_INITIATIVES_COUNT,
  TOTAL_INITIATIVES_COUNT,
} from '@/lib/domain/portaria-002-2025';
import type {
  BscPerspective,
  EvaluationStatus,
  IndicatorEvaluation,
} from '@/lib/domain/types';
import { exportEvaluationCsv } from '@/lib/data/repository';
import {
  PilotBadge,
  ProgressBar,
  StatusBadge,
  TrendPill,
  VerificationBadge,
} from '@/components/ui/StatusBadge';
import { DashboardCharts } from './DashboardCharts';
import { IndicatorDetailModal } from './IndicatorDetailModal';
import { StrategicMapSection } from './StrategicMapSection';
import { ObjectiveDrillDownModal } from './ObjectiveDrillDownModal';

export function DashboardView() {
  const {
    state,
    activeCycle,
    verificationStats,
    pilotIndicatorCount,
    isHydrated,
  } = useStrategicData();

  const [selectedPerspective, setSelectedPerspective] = useState<
    BscPerspective | 'all'
  >('all');
  const [selectedStatus, setSelectedStatus] = useState<
    EvaluationStatus | 'all'
  >('all');
  const [pilotOnly, setPilotOnly] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [showAllPeiInitiatives, setShowAllPeiInitiatives] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());
  const [detailIndicatorId, setDetailIndicatorId] = useState<string | null>(
    null
  );
  const [drillDownObjectiveId, setDrillDownObjectiveId] = useState<
    string | null
  >(null);

  const scopedEvaluations = useMemo(
    () =>
      evaluateAllObjectives(state, {
        cycleId: activeCycle.id,
        pilotOnly,
        verifiedOnly,
      }),
    [state, activeCycle.id, pilotOnly, verifiedOnly]
  );

  const scopedSummary = useMemo(
    () =>
      buildDashboardSummary(state, scopedEvaluations, {
        cycleId: activeCycle.id,
        pilotOnly,
        verifiedOnly,
      }),
    [state, scopedEvaluations, activeCycle.id, pilotOnly, verifiedOnly]
  );

  const detailEvaluation: IndicatorEvaluation | null = useMemo(() => {
    if (!detailIndicatorId) return null;
    for (const obj of scopedEvaluations) {
      const found = obj.indicators.find(
        (i) => i.indicator.id === detailIndicatorId
      );
      if (found) return found;
    }
    return null;
  }, [scopedEvaluations, detailIndicatorId]);

  const drillDownObjectiveEval = useMemo(() => {
    if (!drillDownObjectiveId) return null;
    return (
      scopedEvaluations.find((o) => o.objective.id === drillDownObjectiveId) ??
      null
    );
  }, [scopedEvaluations, drillDownObjectiveId]);

  const filteredObjectives = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return scopedEvaluations
      .filter((objEval) => {
        if (
          selectedPerspective !== 'all' &&
          objEval.objective.perspective !== selectedPerspective
        ) {
          return false;
        }
        return true;
      })
      .map((objEval) => {
        const filteredIndicators = objEval.indicators.filter((indEval) => {
          if (selectedStatus !== 'all' && indEval.status !== selectedStatus) {
            return false;
          }
          if (!q) return true;
          const matchesObj =
            objEval.objective.code.toLowerCase().includes(q) ||
            objEval.objective.title.toLowerCase().includes(q) ||
            objEval.objective.initiatives.some(
              (ie) =>
                ie.code.toLowerCase().includes(q) ||
                ie.description.toLowerCase().includes(q)
            );
          const matchesInd =
            indEval.indicator.code.toLowerCase().includes(q) ||
            indEval.indicator.name.toLowerCase().includes(q) ||
            indEval.indicator.metaLabel.toLowerCase().includes(q) ||
            indEval.config.responsibleUnit.toLowerCase().includes(q);
          return matchesObj || matchesInd;
        });

        return {
          ...objEval,
          visibleIndicators: filteredIndicators,
        };
      })
      .filter((objEval) => objEval.visibleIndicators.length > 0);
  }, [scopedEvaluations, selectedPerspective, selectedStatus, searchQuery]);

  const toggleObjectiveCollapse = (id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => setCollapsedIds(new Set());
  const collapseAll = () =>
    setCollapsedIds(new Set(scopedEvaluations.map((o) => o.objective.id)));

  const handleExportCsv = () => {
    const csv = exportEvaluationCsv(state);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `PMMS_${activeCycle.id}_Painel_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!isHydrated) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 rounded-2xl bg-slate-200/70" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 rounded-2xl bg-slate-200/70" />
          ))}
        </div>
        <div className="h-64 rounded-2xl bg-slate-200/70" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:p-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-[#0B1F3A] px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-[#D9B052]">
              PAINEL DE ACOMPANHAMENTO
            </span>
            <span className="text-xs font-medium text-slate-500">
              {activeCycle.normativeRef}
            </span>
          </div>
          <h1 className="mt-2 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Monitoramento dos Objetivos Estratégicos ({activeCycle.name})
          </h1>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            {PORTARIA_METADATA.institution} — {scopedSummary.totalObjectives}{' '}
            Objetivos Estratégicos • {scopedSummary.totalIndicators} Indicadores
            de Desempenho
            {pilotOnly ? ' (Recorte Piloto PoC)' : ''}
            {verifiedOnly ? ' • Somente Validados' : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 cursor-pointer"
          >
            <Download className="h-4 w-4 text-slate-500" />
            Exportar CSV
          </button>
          <Link
            href="/insercao"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B1F3A] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#102A4C]"
          >
            <ClipboardEdit className="h-4 w-4 text-[#D9B052]" />
            Inserir Medições
          </Link>
        </div>
      </header>

      {/* Doc 1: Mapa Estratégico Institucional (Universal) + Painel Contextual da Unidade */}
      <StrategicMapSection
        evaluations={scopedEvaluations}
        onOpenObjectiveDrillDown={setDrillDownObjectiveId}
      />

      {/* PM-2 / DPE Verification Governance Strip */}
      {verificationStats.totalCount > 0 ? (
        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-5 py-3.5 shadow-2xs sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#0B1F3A]">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Qualidade &amp; Verificação (PM-2 / DPE):
            </span>
            <span className="tabular-nums rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
              {verificationStats.verifiedCount} validado(s)
            </span>
            {verificationStats.pendingCount > 0 ? (
              <span className="tabular-nums rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                {verificationStats.pendingCount} aguardando verificação
              </span>
            ) : null}
            {verificationStats.returnedCount > 0 ? (
              <span className="tabular-nums rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-800">
                {verificationStats.returnedCount} devolvido(s)
              </span>
            ) : null}
          </div>
          <Link
            href="/insercao?tab=verificacao"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] transition hover:border-[#0B1F3A] hover:bg-[#0B1F3A] hover:text-white"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Abrir Fila de Verificação
          </Link>
        </section>
      ) : null}

      {/* Top Executive KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Índice Geral de Atingimento
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B1F3A]/10 text-[#0B1F3A]">
              <Target className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="tabular-nums text-3xl font-extrabold text-slate-900">
              {scopedSummary.overallProgress}%
            </span>
            <span className="text-xs font-medium text-slate-500">
              ({scopedSummary.measuredIndicators}/{scopedSummary.totalIndicators}{' '}
              medidos)
            </span>
          </div>
          <div className="mt-3">
            <ProgressBar
              value={scopedSummary.overallProgress}
              status={
                scopedSummary.overallProgress >= 85
                  ? 'achieved'
                  : scopedSummary.overallProgress >= 65
                  ? 'on_track'
                  : scopedSummary.overallProgress >= 40
                  ? 'warning'
                  : 'critical'
              }
              height="sm"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Metas Atingidas (No Alvo)
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="tabular-nums text-3xl font-extrabold text-emerald-700">
              {scopedSummary.achievedCount}
            </span>
            <span className="text-xs font-medium text-slate-500">
              de {scopedSummary.totalIndicators} indicadores (
              {Math.round(
                (scopedSummary.achievedCount /
                  Math.max(1, scopedSummary.totalIndicators)) *
                  100
              )}
              %)
            </span>
          </div>
          <p className="mt-2.5 text-[11px] text-slate-500">
            Cumprem integralmente o parâmetro da meta do ciclo vigente.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Em Evolução / Atenção
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-3">
            <div>
              <span className="tabular-nums text-3xl font-extrabold text-blue-700">
                {scopedSummary.onTrackCount}
              </span>
              <span className="ml-1 text-xs font-medium text-slate-500">
                em evolução
              </span>
            </div>
            <span className="text-slate-300">|</span>
            <div>
              <span className="tabular-nums text-2xl font-extrabold text-amber-600">
                {scopedSummary.warningCount}
              </span>
              <span className="ml-1 text-xs font-medium text-slate-500">
                atenção
              </span>
            </div>
          </div>
          <p className="mt-2.5 text-[11px] text-slate-500">
            Indicadores em trajetória para cumprimento no biênio.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Críticos / Sem Medição
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-3">
            <div>
              <span className="tabular-nums text-3xl font-extrabold text-red-600">
                {scopedSummary.criticalCount}
              </span>
              <span className="ml-1 text-xs font-medium text-slate-500">
                críticos
              </span>
            </div>
            <span className="text-slate-300">|</span>
            <div>
              <span className="tabular-nums text-2xl font-extrabold text-slate-600">
                {scopedSummary.pendingCount}
              </span>
              <span className="ml-1 text-xs font-medium text-slate-500">
                pendentes
              </span>
            </div>
          </div>
          <p className="mt-2.5 text-[11px] text-slate-500">
            Prioridade de acompanhamento pelo Comando-Geral e Diretorias.
          </p>
        </div>
      </section>

      {/* Visual Analytics Row */}
      <DashboardCharts
        summary={scopedSummary}
        selectedPerspective={selectedPerspective}
        onSelectPerspective={setSelectedPerspective}
        selectedStatus={selectedStatus}
        onSelectStatus={setSelectedStatus}
      />

      {/* Filter & Search Bar */}
      <section className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
        {/* PoC Scope & Verification Filter Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Escopo PoC:
            </span>
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setPilotOnly(false)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition cursor-pointer ${
                  !pilotOnly
                    ? 'bg-white text-[#0B1F3A] shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Todos (35)
              </button>
              <button
                type="button"
                onClick={() => setPilotOnly(true)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-semibold transition cursor-pointer ${
                  pilotOnly
                    ? 'bg-violet-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FlaskConical className="h-3.5 w-3.5" />
                Recorte Piloto PoC ({pilotIndicatorCount})
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Iniciativas (IEs):
            </span>
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setShowAllPeiInitiatives(false)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition cursor-pointer ${
                  !showAllPeiInitiatives
                    ? 'bg-white text-[#0B1F3A] shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                DDE ({TOTAL_DDE_2026_INITIATIVES_COUNT})
              </button>
              <button
                type="button"
                onClick={() => setShowAllPeiInitiatives(true)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition cursor-pointer ${
                  showAllPeiInitiatives
                    ? 'bg-[#0B1F3A] text-[#D9B052] shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                PEI Completo ({TOTAL_INITIATIVES_COUNT})
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Verificação:
            </span>
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setVerifiedOnly(false)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition cursor-pointer ${
                  !verifiedOnly
                    ? 'bg-white text-[#0B1F3A] shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Todos Lançamentos
              </button>
              <button
                type="button"
                onClick={() => setVerifiedOnly(true)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-semibold transition cursor-pointer ${
                  verifiedOnly
                    ? 'bg-emerald-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Apenas Validados
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Perspective Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
              <Filter className="h-3.5 w-3.5" />
              Eixo:
            </span>
            <button
              type="button"
              onClick={() => setSelectedPerspective('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                selectedPerspective === 'all'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Todos ({scopedSummary.totalObjectives} OEs)
            </button>
            {PERSPECTIVE_ORDER.map((persp) => {
              const meta = PERSPECTIVE_META[persp];
              const active = selectedPerspective === persp;
              return (
                <button
                  key={persp}
                  type="button"
                  onClick={() => setSelectedPerspective(persp)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[#0B1F3A] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {meta.shortLabel}
                </button>
              );
            })}
          </div>

          {/* Search + Status + Expand Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-64 sm:flex-none">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar OE, IE, indicador ou setor..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50/70 py-1.5 pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0B1F3A] focus:bg-white focus:outline-none"
              />
            </div>

            <select
              value={selectedStatus}
              onChange={(e) =>
                setSelectedStatus(e.target.value as EvaluationStatus | 'all')
              }
              aria-label="Filtrar por status"
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-[#0B1F3A] focus:outline-none"
            >
              <option value="all">Todos os status</option>
              <option value="achieved">Meta Atingida</option>
              <option value="on_track">Em Evolução</option>
              <option value="warning">Atenção</option>
              <option value="critical">Crítico</option>
              <option value="pending">Sem Medição</option>
            </select>

            <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={expandAll}
                className="rounded-lg px-2 py-1 font-medium text-slate-600 hover:bg-white hover:text-slate-900 cursor-pointer"
              >
                Expandir
              </button>
              <button
                type="button"
                onClick={collapseAll}
                className="rounded-lg px-2 py-1 font-medium text-slate-600 hover:bg-white hover:text-slate-900 cursor-pointer"
              >
                Recolher
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Strategic Objectives Matrix (OE 1 to OE 18) */}
      <section className="space-y-4">
        {filteredObjectives.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <Layers className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-bold text-slate-800">
              Nenhum objetivo ou indicador encontrado com os filtros atuais
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Ajuste o escopo piloto, verificação, eixo estratégico, status ou
              termo de busca.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedPerspective('all');
                setSelectedStatus('all');
                setPilotOnly(false);
                setVerifiedOnly(false);
                setSearchQuery('');
              }}
              className="mt-4 rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#102A4C] cursor-pointer"
            >
              Limpar filtros
            </button>
          </div>
        ) : (
          filteredObjectives.map((objEval) => {
            const { objective, visibleIndicators } = objEval;
            const persp = PERSPECTIVE_META[objective.perspective];
            const isCollapsed = collapsedIds.has(objective.id);

            return (
              <article
                key={objective.id}
                className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs transition hover:border-slate-300"
              >
                {/* OE Card Header */}
                <div
                  onClick={() => toggleObjectiveCollapse(objective.id)}
                  className="flex cursor-pointer flex-col justify-between gap-4 border-b border-slate-100 bg-slate-50/70 px-5 py-4 transition hover:bg-slate-50 md:flex-row md:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-[#0B1F3A] px-2.5 py-0.5 text-xs font-bold text-white">
                        {objective.code}
                      </span>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${persp.badgeBg} ${persp.badgeText}`}
                      >
                        {persp.shortLabel}
                      </span>
                      <StatusBadge status={objEval.overallStatus} compact />
                      <span className="text-[11px] font-medium text-slate-500">
                        {objEval.achievedCount}/{objEval.totalCount} meta(s) atingida(s)
                      </span>
                    </div>
                    <h3 className="mt-2 text-sm font-bold leading-snug text-slate-900 sm:text-base">
                      {objective.title}
                    </h3>
                  </div>

                  <div className="flex shrink-0 items-center gap-4">
                    <div className="w-36">
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-500">
                          Atingimento
                        </span>
                        <span className="tabular-nums font-extrabold text-slate-900">
                          {objEval.averageProgress}%
                        </span>
                      </div>
                      <ProgressBar
                        value={objEval.averageProgress}
                        status={objEval.overallStatus}
                        height="sm"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDrillDownObjectiveId(objective.id);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#0B1F3A] transition hover:border-[#0B1F3A] hover:bg-[#0B1F3A] hover:text-white cursor-pointer"
                      title="Abrir Drill-Down em 5 Níveis (4 Ciclos, Mensal, IEs e 5W2H)"
                    >
                      <Layers className="h-3.5 w-3.5" />
                      5 Níveis
                    </button>
                    <button
                      type="button"
                      aria-label={
                        isCollapsed ? 'Expandir objetivo' : 'Recolher objetivo'
                      }
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      {isCollapsed ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronUp className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Expanded Indicators & Strategic Initiatives */}
                {!isCollapsed ? (
                  <div>
                    {/* Indicators List */}
                    <div className="divide-y divide-slate-100">
                      {visibleIndicators.map((ev) => {
                        const isMulti = ev.indicator.inputHelper === 'multi_metric';
                        return (
                          <div
                            key={ev.indicator.id}
                            className="flex flex-col justify-between gap-4 px-5 py-4 transition hover:bg-slate-50/60 lg:flex-row lg:items-center"
                          >
                            {/* Left: Indicator Info */}
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold text-slate-700">
                                  {ev.indicator.code}
                                </span>
                                {ev.config.inPilotScope ? <PilotBadge /> : null}
                                {ev.latestMeasurement ? (
                                  <VerificationBadge
                                    status={ev.latestMeasurement.verificationStatus}
                                    compact
                                  />
                                ) : null}
                                <span className="text-[11px] font-medium text-slate-500">
                                  {ev.config.responsibleUnit}
                                </span>
                                {ev.latestMeasurement ? (
                                  <span className="text-[11px] text-slate-400">
                                    • Ref.{' '}
                                    {formatPeriodLabel(
                                      ev.latestMeasurement.period,
                                      true
                                    )}
                                  </span>
                                ) : null}
                              </div>
                              <p className="mt-1 text-sm font-semibold text-slate-900">
                                {ev.indicator.name}
                              </p>
                              <p className="mt-0.5 text-xs text-slate-500">
                                <span className="font-semibold text-slate-700">
                                  {ev.indicator.metaLabel}
                                </span>
                                {' · '}
                                {ev.statusReason}
                              </p>

                              {/* Inline mini breakdown for multi_metric (IND-05.1) */}
                              {isMulti && ev.subMetricEvaluations ? (
                                <div className="mt-2.5 flex flex-wrap gap-2">
                                  {ev.subMetricEvaluations.map((sm) => (
                                    <div
                                      key={sm.id}
                                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px]"
                                    >
                                      <span
                                        className="h-2 w-2 rounded-full"
                                        style={{
                                          backgroundColor:
                                            STATUS_META[sm.status].color,
                                        }}
                                      />
                                      <span className="font-semibold text-slate-700">
                                        {sm.label}:
                                      </span>
                                      <span className="tabular-nums font-bold text-slate-900">
                                        {sm.current !== undefined
                                          ? formatNumber(sm.current, 0)
                                          : '—'}
                                      </span>
                                      {sm.deltaPercent !== undefined ? (
                                        <span
                                          className={`tabular-nums font-semibold ${
                                            sm.deltaPercent >= 10
                                              ? 'text-emerald-700'
                                              : 'text-slate-600'
                                          }`}
                                        >
                                          (
                                          {sm.deltaPercent >= 0 ? '+' : ''}
                                          {formatNumber(sm.deltaPercent, 1)}%)
                                        </span>
                                      ) : null}
                                    </div>
                                  ))}
                                </div>
                              ) : null}
                            </div>

                            {/* Right: Metrics, Progress & Quick Actions */}
                            <div className="flex flex-wrap items-center gap-4 lg:shrink-0">
                              {!isMulti ? (
                                <div className="flex items-center gap-4 text-right">
                                  <div>
                                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                      Atual
                                    </p>
                                    <p className="tabular-nums text-sm font-extrabold text-[#0B1F3A]">
                                      {formatIndicatorValue(
                                        ev.indicator,
                                        ev.currentValue
                                      )}
                                    </p>
                                  </div>
                                  <div className="border-l border-slate-200 pl-4">
                                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                      Alvo {activeCycle.endYear}
                                    </p>
                                    <p className="tabular-nums text-xs font-bold text-slate-700">
                                      {ev.computedTarget !== undefined
                                        ? formatIndicatorValue(
                                            ev.indicator,
                                            ev.computedTarget
                                          )
                                        : 'Definir base'}
                                    </p>
                                  </div>
                                </div>
                              ) : null}

                              <div className="w-28">
                                <div className="mb-1 flex items-center justify-between text-[11px]">
                                  <TrendPill trend={ev.trend} />
                                  <span className="tabular-nums ml-auto font-bold text-slate-800">
                                    {ev.progress}%
                                  </span>
                                </div>
                                <ProgressBar
                                  value={ev.progress}
                                  status={ev.status}
                                  height="sm"
                                />
                              </div>

                              <div className="min-w-[112px] text-right">
                                <StatusBadge status={ev.status} compact />
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDetailIndicatorId(ev.indicator.id)
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
                                  title="Ver histórico e detalhes do indicador"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  Detalhar
                                </button>
                                <Link
                                  href={`/insercao?oe=${objective.id}&ind=${ev.indicator.id}`}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#0B1F3A]/5 px-2.5 py-1.5 text-xs font-semibold text-[#0B1F3A] transition hover:bg-[#0B1F3A] hover:text-white"
                                  title="Lançar medição manual"
                                >
                                  <ClipboardEdit className="h-3.5 w-3.5" />
                                  Lançar
                                </Link>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Linked Strategic Initiatives Footer */}
                    {(() => {
                      const ddeIes = objective.initiatives.filter(
                        (ie) => ie.inDde2026 !== false
                      );
                      const displayedIes = showAllPeiInitiatives
                        ? objective.initiatives
                        : ddeIes;
                      const hiddenCount =
                        objective.initiatives.length - ddeIes.length;
                      return (
                        <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-3">
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-600">
                            <span className="font-bold uppercase tracking-wide text-slate-500">
                              Iniciativas Estratégicas ({displayedIes.length}/
                              {objective.initiatives.length}):
                            </span>
                            {displayedIes.map((ie) => {
                              const isDde = ie.inDde2026 !== false;
                              return (
                                <span
                                  key={ie.code}
                                  className="inline-flex items-center gap-1"
                                >
                                  <span
                                    className={`rounded px-1.5 py-0.5 font-bold ring-1 ${
                                      isDde
                                        ? 'bg-white text-[#0B1F3A] ring-slate-200'
                                        : 'bg-sky-50 text-sky-800 ring-sky-200'
                                    }`}
                                    title={
                                      isDde
                                        ? 'Priorizada no DDE 2026–2027'
                                        : 'Iniciativa complementar do PEI Completo'
                                    }
                                  >
                                    {ie.code}
                                  </span>
                                  <span className="text-slate-600">
                                    {ie.description}
                                  </span>
                                </span>
                              );
                            })}
                            {!showAllPeiInitiatives && hiddenCount > 0 ? (
                              <button
                                type="button"
                                onClick={() => setShowAllPeiInitiatives(true)}
                                className="rounded-md bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-800 ring-1 ring-sky-200 transition hover:bg-sky-100 cursor-pointer"
                              >
                                +{hiddenCount} do PEI Completo
                              </button>
                            ) : null}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                ) : null}
              </article>
            );
          })
        )}
      </section>

      {/* Indicator Drill-down Drawer */}
      <IndicatorDetailModal
        evaluation={detailEvaluation}
        cycleEndYear={activeCycle.endYear}
        onClose={() => setDetailIndicatorId(null)}
      />

      {/* 5-Level Objective Drill-down Modal */}
      <ObjectiveDrillDownModal
        objectiveEvaluation={drillDownObjectiveEval}
        onClose={() => setDrillDownObjectiveId(null)}
      />
    </div>
  );
}
