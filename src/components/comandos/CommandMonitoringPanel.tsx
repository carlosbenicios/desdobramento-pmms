'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock,
  Download,
  FileBadge2,
  FileCheck2,
  Gauge,
  LayoutGrid,
  Loader2,
  Plus,
  Search,
  ShieldCheck,
  Table2,
  Target,
} from 'lucide-react';
import { useStrategicData } from '@/components/providers/StrategicDataProvider';
import {
  buildCommandMonitoringSummaries,
  COMMAND_HEALTH_META,
  evaluateActionPlanProgress,
  evaluatePlanIndicatorProgress,
  formatNumber,
  type CommandCategory,
  type CommandUnitSummary,
} from '@/lib/domain/calculations';
import {
  getOrgUnit,
  ORGANOGRAM_GROUP_META,
  ROLE_META,
} from '@/lib/domain/org-hierarchy';
import { OBJECTIVE_MAP } from '@/lib/domain/portaria-002-2025';
import type { PlanStatus } from '@/lib/domain/types';
import { downloadOfficialPdf } from '@/lib/pdf/download-pdf';

const PLAN_STATUS_LABELS: Record<
  PlanStatus | 'sem_plano',
  { label: string; className: string }
> = {
  homologado: {
    label: 'Homologado',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  aguardando_homologacao: {
    label: 'Aguardando DPE',
    className: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  rascunho: {
    label: 'Rascunho',
    className: 'border-slate-200 bg-slate-100 text-slate-700',
  },
  devolvido: {
    label: 'Devolvido',
    className: 'border-rose-200 bg-rose-50 text-rose-800',
  },
  sem_plano: {
    label: 'Sem Plano',
    className: 'border-slate-200 bg-slate-50 text-slate-500',
  },
};

const CATEGORY_LABELS: Record<CommandCategory, string> = {
  grandes_comandos: 'Grandes Comandos',
  diretorias: 'Diretorias Setoriais',
  apoio: 'Órgãos de Apoio',
};

interface CommandMonitoringPanelProps {
  /** Quando embutido como aba em /desdobramento, oculta o cabeçalho duplicado */
  embedded?: boolean;
}

export function CommandMonitoringPanel({
  embedded = false,
}: CommandMonitoringPanelProps) {
  const {
    state,
    activeCycle,
    activeUser,
    activeUserUnit,
    isHydrated,
  } = useStrategicData();

  const [categoryFilter, setCategoryFilter] = useState<'all' | CommandCategory>(
    'grandes_comandos'
  );
  const [onlyActive, setOnlyActive] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [selectedCommandId, setSelectedCommandId] = useState<string | null>(
    null
  );
  const [subFilter, setSubFilter] = useState<'all' | 'with_plan' | 'gaps'>(
    'all'
  );
  const [exportingPdf, setExportingPdf] = useState(false);

  const allSummaries = useMemo(
    () => buildCommandMonitoringSummaries(state, activeCycle.id),
    [state, activeCycle.id]
  );

  const summaryById = useMemo(
    () => new Map(allSummaries.map((s) => [s.unit.id, s])),
    [allSummaries]
  );

  // Check URL query (?unidade=CPM) on mount and auto-focus for Gestor / Executor profiles
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramUnit = params.get('unidade');
    if (paramUnit && summaryById.has(paramUnit)) {
      setSelectedCommandId(paramUnit);
      return;
    }
    if (activeUser.role === 'gestor_tatico') {
      if (summaryById.has(activeUserUnit.id)) {
        setSelectedCommandId(activeUserUnit.id);
      }
    } else if (activeUser.role === 'executor') {
      const parentId = activeUserUnit.parentId;
      if (parentId && summaryById.has(parentId)) {
        setSelectedCommandId(parentId);
      }
    } else {
      setSelectedCommandId(null);
    }
  }, [activeUser.id, activeUser.role, activeUserUnit.id, activeUserUnit.parentId, summaryById]);

  const countsByCategory = useMemo(() => {
    const gc = allSummaries.filter((s) => s.category === 'grandes_comandos');
    const dir = allSummaries.filter((s) => s.category === 'diretorias');
    const apo = allSummaries.filter((s) => s.category === 'apoio');
    return {
      all: allSummaries.length,
      grandes_comandos: gc.length,
      diretorias: dir.length,
      apoio: apo.length,
    };
  }, [allSummaries]);

  const globalStats = useMemo(() => {
    const scoped =
      categoryFilter === 'all'
        ? allSummaries
        : allSummaries.filter((s) => s.category === categoryFilter);
    const activeCmds = scoped.filter((s) => s.hasActivity).length;
    const totalSubs = scoped.reduce((acc, s) => acc + s.subordinatesTotal, 0);
    const subsWithPlan = scoped.reduce(
      (acc, s) => acc + s.subordinatesWithPlan,
      0
    );
    const execPlans = scoped.flatMap((s) => s.allActionPlans);
    const avgExec =
      execPlans.length > 0
        ? Math.round(
            execPlans.reduce(
              (acc, ap) => acc + evaluateActionPlanProgress(ap),
              0
            ) / execPlans.length
          )
        : 0;
    const totalPending = scoped.reduce((acc, s) => acc + s.totalPending, 0);
    const totalOverdue = scoped.reduce(
      (acc, s) => acc + s.overduePhasesCount,
      0
    );
    return {
      scopedTotal: scoped.length,
      activeCmds,
      totalSubs,
      subsWithPlan,
      avgExec,
      totalPending,
      totalOverdue,
    };
  }, [allSummaries, categoryFilter]);

  const filteredSummaries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allSummaries
      .filter((s) =>
        categoryFilter === 'all' ? true : s.category === categoryFilter
      )
      .filter((s) => (!onlyActive ? true : s.hasActivity))
      .filter((s) => {
        if (!q) return true;
        return (
          s.unit.code.toLowerCase().includes(q) ||
          s.unit.name.toLowerCase().includes(q) ||
          s.ownedObjectiveCodes.some((c) => c.toLowerCase().includes(q)) ||
          s.subordinates.some(
            (sub) =>
              sub.unit.code.toLowerCase().includes(q) ||
              sub.unit.name.toLowerCase().includes(q)
          )
        );
      })
      .sort((a, b) => {
        if (a.hasActivity !== b.hasActivity) return a.hasActivity ? -1 : 1;
        if (b.avgExecutionProgress !== a.avgExecutionProgress) {
          return b.avgExecutionProgress - a.avgExecutionProgress;
        }
        return b.subordinatesWithPlan - a.subordinatesWithPlan;
      });
  }, [allSummaries, categoryFilter, onlyActive, searchQuery]);

  const selectedCommand: CommandUnitSummary | null = selectedCommandId
    ? summaryById.get(selectedCommandId) ?? null
    : null;

  // Executor OPM own unit highlight (when logged in as Executor OPM)
  const myOwnOpmSummary = useMemo(() => {
    if (activeUser.role !== 'executor' || !selectedCommand) return null;
    return (
      selectedCommand.subordinates.find(
        (sub) => sub.unit.id === activeUserUnit.id
      ) ?? null
    );
  }, [activeUser.role, activeUserUnit.id, selectedCommand]);

  const handleExportCommandPdf = async (cmd: CommandUnitSummary) => {
    setExportingPdf(true);
    try {
      await downloadOfficialPdf({
        docKind: 'relatorio_parcial',
        docCode: `PMMS-CMD-${cmd.unit.id}-${activeCycle.id}`,
        docTypeLabel: `ACOMPANHAMENTO DE PLANOS POR COMANDO — ${cmd.unit.code}`,
        title: `Sala de Situação: ${cmd.unit.code} — ${cmd.unit.name}`,
        unitHeader: cmd.unit.headerTitle,
        cycleName: activeCycle.name,
        statusLabel: `${COMMAND_HEALTH_META[cmd.healthStatus].label} | Adesão OPMs: ${cmd.subordinatesWithPlan}/${cmd.subordinatesTotal} | Execução: ${cmd.avgExecutionProgress}%`,
        metadata: [
          {
            label: 'Comando / Órgão',
            value: `${cmd.unit.code} — ${cmd.unit.name} (${CATEGORY_LABELS[cmd.category]})`,
          },
          {
            label: 'OEs sob Titularidade',
            value:
              cmd.ownedObjectiveCodes.length > 0
                ? cmd.ownedObjectiveCodes.join(', ')
                : 'Atuação em desdobramento operacional/setorial',
          },
          {
            label: 'Plano Setorial / Subordinadas',
            value: `${PLAN_STATUS_LABELS[cmd.sectoralPlanStatus].label} • ${cmd.subordinatesWithPlan}/${cmd.subordinatesTotal} OPMs com Plano Operacional (${cmd.adhesionPercent}%)`,
          },
          {
            label: 'Execuções & Pendências',
            value: `${cmd.count5w2h} 5W2H / ${cmd.countOkr} OKR (${cmd.avgExecutionProgress}%) • ${cmd.evidencesHomologated}/${cmd.allEvidences.length} evid. homolog. • ${cmd.totalPending} pendência(s)`,
          },
        ],
        sections: [
          ...(cmd.sectoralIndicators.length > 0
            ? [
                {
                  heading: `Indicadores Setoriais — ${cmd.unit.code}`,
                  table: {
                    headers: ['Código', 'Indicador', 'Atual', 'Meta', 'Atingimento'],
                    colWidths: [16, 46, 13, 13, 12],
                    rows: cmd.sectoralIndicators.map((ind) => [
                      ind.code,
                      ind.name,
                      ind.currentValue !== undefined
                        ? `${ind.currentValue} ${ind.unit}`
                        : 'Sem medição',
                      `${ind.targetValue} ${ind.unit}`,
                      `${evaluatePlanIndicatorProgress(ind)}%`,
                    ]),
                  },
                },
              ]
            : []),
          ...(cmd.subordinates.length > 0
            ? [
                {
                  heading: `Raio-X das Unidades / OPMs Subordinadas (${cmd.subordinatesWithPlan}/${cmd.subordinatesTotal} com Plano)`,
                  table: {
                    headers: [
                      'OPM / Unidade',
                      'Plano Operacional',
                      'Indicadores',
                      '5W2H / OKR',
                      'Evidências',
                      'Situação',
                    ],
                    colWidths: [24, 18, 14, 16, 14, 14],
                    rows: cmd.subordinates.map((sub) => [
                      `${sub.unit.code}\n${sub.unit.name}`,
                      PLAN_STATUS_LABELS[sub.planStatus].label,
                      sub.indicators.length > 0
                        ? `${sub.indicatorsAvgProgress}% (${sub.indicators.length})`
                        : '-',
                      sub.actionPlans.length > 0
                        ? `${sub.avgExecutionProgress}% (${sub.count5w2h}/${sub.countOkr})`
                        : 'Sem execução',
                      `${sub.evidencesHomologated}/${sub.evidencesTotal}`,
                      COMMAND_HEALTH_META[sub.healthStatus].shortLabel,
                    ]),
                  },
                },
              ]
            : []),
          {
            heading: `Carteira de Execuções 5W2H e OKR (${cmd.allActionPlans.length})`,
            table: {
              headers: [
                'Código / Método',
                'Unidade / IE',
                'Ação / Objetivo (O)',
                'Avanço',
                'Situação',
              ],
              colWidths: [18, 15, 42, 10, 15],
              rows:
                cmd.allActionPlans.length > 0
                  ? cmd.allActionPlans.map((ap) => [
                      `${ap.docCode}\n[${(ap.executionMethod || '5w2h').toUpperCase()}]`,
                      `${getOrgUnit(ap.unitId)?.code || ap.unitId}\n${ap.ieCode}`,
                      ap.executionMethod === 'okr'
                        ? ap.okrObjective || ap.what
                        : ap.what,
                      `${evaluateActionPlanProgress(ap)}%`,
                      ap.status.replaceAll('_', ' ').toUpperCase(),
                    ])
                  : [['-', '-', 'Nenhuma execução 5W2H ou OKR vinculada a este Comando.', '0%', '-']],
            },
          },
        ],
        filename: `PMMS_Acompanhamento_${cmd.unit.id}_${activeCycle.id}.pdf`,
      });
    } finally {
      setExportingPdf(false);
    }
  };

  if (!isHydrated) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-28 rounded-2xl bg-slate-200/70" />
        <div className="h-96 rounded-2xl bg-slate-200/70" />
      </div>
    );
  }

  const roleMeta = ROLE_META[activeUser.role];

  return (
    <div className="space-y-5">
      {/* Page Header (hidden when embedded in /desdobramento tab) */}
      {!embedded ? (
        <header className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:p-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#0B1F3A] px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-[#D9B052]">
                ACOMPANHAMENTO POR COMANDO
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-[#0B1F3A]">
                {activeCycle.name}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${roleMeta.badgeClass}`}
              >
                {roleMeta.label} • {activeUserUnit.code}
              </span>
            </div>
            <h1 className="mt-2 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              Sala de Situação por Grande Comando, Diretoria e OPM
            </h1>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              Consolidação hierárquica pela LC nº 190/2014: acompanhe adesão das
              OPMs subordinadas, indicadores próprios, avanço 5W2H/OKR e pendências
              de cada Comando.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/desdobramento"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#102A4C]"
            >
              <Plus className="h-3.5 w-3.5 text-[#D9B052]" />
              Gerir Planos
            </Link>
          </div>
        </header>
      ) : null}

      {/* =================================================================== */}
      {/* DETAIL MODE: SALA DE SITUAÇÃO DO COMANDO SELECIONADO                */}
      {/* =================================================================== */}
      {selectedCommand ? (
        <div className="space-y-5">
          {/* Executor OPM Direct Spotlight Card (when logged as Executor OPM) */}
          {myOwnOpmSummary ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-emerald-700 px-2 py-0.5 text-[10px] font-extrabold text-white">
                    SUA OPM • {myOwnOpmSummary.unit.code}
                  </span>
                  <span className="text-xs font-bold text-emerald-950">
                    {myOwnOpmSummary.unit.name} (subordinada ao {selectedCommand.unit.code})
                  </span>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                    PLAN_STATUS_LABELS[myOwnOpmSummary.planStatus].className
                  }`}
                >
                  Plano Operacional: {PLAN_STATUS_LABELS[myOwnOpmSummary.planStatus].label}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 text-xs">
                <div className="rounded-xl border border-emerald-200/80 bg-white px-3 py-2">
                  <span className="text-[10px] font-semibold text-slate-500">
                    Indicadores Operacionais
                  </span>
                  <p className="tabular-nums text-base font-extrabold text-[#0B1F3A]">
                    {myOwnOpmSummary.indicatorsAvgProgress}%{' '}
                    <span className="text-[11px] font-normal text-slate-500">
                      ({myOwnOpmSummary.indicators.length})
                    </span>
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-200/80 bg-white px-3 py-2">
                  <span className="text-[10px] font-semibold text-slate-500">
                    Execução 5W2H / OKR
                  </span>
                  <p className="tabular-nums text-base font-extrabold text-indigo-700">
                    {myOwnOpmSummary.avgExecutionProgress}%
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-200/80 bg-white px-3 py-2">
                  <span className="text-[10px] font-semibold text-slate-500">
                    Evidências Homologadas
                  </span>
                  <p className="tabular-nums text-base font-extrabold text-emerald-700">
                    {myOwnOpmSummary.evidencesHomologated}/{myOwnOpmSummary.evidencesTotal}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-200/80 bg-white px-3 py-2">
                  <span className="text-[10px] font-semibold text-slate-500">
                    Pendências / Atrasos
                  </span>
                  <p className="tabular-nums text-base font-extrabold text-amber-700">
                    {myOwnOpmSummary.pendingCount} pend. / {myOwnOpmSummary.overduePhasesCount} atr.
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          {/* Executive Command Banner */}
          <section className="rounded-2xl border border-slate-200/90 bg-gradient-to-r from-[#0B1F3A] via-[#122D54] to-[#173B6C] p-5 text-white shadow-xs">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCommandId(null);
                      setSubFilter('all');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-200 ring-1 ring-white/20 transition hover:bg-white/20 hover:text-white cursor-pointer"
                  >
                    <ArrowLeft className="h-3 w-3" />
                    Comparativo Geral
                  </button>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
                      ORGANOGRAM_GROUP_META[selectedCommand.unit.organogramGroup]
                        .badgeClass
                    }`}
                  >
                    {CATEGORY_LABELS[selectedCommand.category]}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                      COMMAND_HEALTH_META[selectedCommand.healthStatus].badgeClass
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        COMMAND_HEALTH_META[selectedCommand.healthStatus].dotClass
                      }`}
                    />
                    {COMMAND_HEALTH_META[selectedCommand.healthStatus].label}
                  </span>
                </div>

                <h2 className="text-lg font-extrabold tracking-tight sm:text-xl">
                  {selectedCommand.unit.code} — {selectedCommand.unit.name}
                </h2>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-300">
                  <span>
                    Subordinação:{' '}
                    <strong className="text-white">
                      {getOrgUnit(selectedCommand.unit.parentId)?.code || 'CMT-G'}
                    </strong>
                  </span>
                  {selectedCommand.ownedObjectiveCodes.length > 0 ? (
                    <span>
                      Titular de OE:{' '}
                      <strong className="text-[#D9B052]">
                        {selectedCommand.ownedObjectiveCodes.join(', ')}
                      </strong>
                    </span>
                  ) : null}
                  <span>
                    Unidades subordinadas:{' '}
                    <strong className="text-white">
                      {selectedCommand.subordinatesTotal}
                    </strong>
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Trocar Comando na Sala de Situação"
                  value={selectedCommand.unit.id}
                  onChange={(e) => {
                    setSelectedCommandId(e.target.value);
                    setSubFilter('all');
                  }}
                  className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white focus:bg-[#0B1F3A] focus:outline-none"
                >
                  <optgroup
                    label="Grandes Comandos (13)"
                    className="bg-[#0B1F3A] text-white"
                  >
                    {allSummaries
                      .filter((s) => s.category === 'grandes_comandos')
                      .map((s) => (
                        <option
                          key={s.unit.id}
                          value={s.unit.id}
                          className="bg-[#0B1F3A] text-white"
                        >
                          {s.unit.code} — {s.unit.name}
                        </option>
                      ))}
                  </optgroup>
                  <optgroup
                    label="Diretorias Setoriais (12)"
                    className="bg-[#0B1F3A] text-white"
                  >
                    {allSummaries
                      .filter((s) => s.category === 'diretorias')
                      .map((s) => (
                        <option
                          key={s.unit.id}
                          value={s.unit.id}
                          className="bg-[#0B1F3A] text-white"
                        >
                          {s.unit.code} — {s.unit.name}
                        </option>
                      ))}
                  </optgroup>
                  <optgroup
                    label="Órgãos de Apoio (5)"
                    className="bg-[#0B1F3A] text-white"
                  >
                    {allSummaries
                      .filter((s) => s.category === 'apoio')
                      .map((s) => (
                        <option
                          key={s.unit.id}
                          value={s.unit.id}
                          className="bg-[#0B1F3A] text-white"
                        >
                          {s.unit.code} — {s.unit.name}
                        </option>
                      ))}
                  </optgroup>
                </select>

                <button
                  type="button"
                  disabled={exportingPdf}
                  onClick={() => handleExportCommandPdf(selectedCommand)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#C89B3C] px-3.5 py-2 text-xs font-bold text-[#071426] shadow-xs transition hover:bg-[#D9B052] disabled:opacity-60 cursor-pointer"
                >
                  {exportingPdf ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                  Versão PDF
                </button>
              </div>
            </div>
          </section>

          {/* 4 Command KPI Cards */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
              <p className="text-[11px] font-semibold text-slate-500">
                Plano Setorial do Comando
              </p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                    PLAN_STATUS_LABELS[selectedCommand.sectoralPlanStatus]
                      .className
                  }`}
                >
                  {PLAN_STATUS_LABELS[selectedCommand.sectoralPlanStatus].label}
                </span>
                <span className="tabular-nums text-xs font-bold text-slate-500">
                  {selectedCommand.sectoralPlans.length} plano(s)
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
              <p className="text-[11px] font-semibold text-slate-500">
                Adesão das OPMs Subordinadas
              </p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="tabular-nums text-2xl font-extrabold text-[#0B1F3A]">
                  {selectedCommand.subordinatesWithPlan}
                  <span className="text-sm font-semibold text-slate-400">
                    /{selectedCommand.subordinatesTotal}
                  </span>
                </span>
                <span className="tabular-nums text-xs font-bold text-emerald-700">
                  ({selectedCommand.adhesionPercent}%)
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
              <p className="text-[11px] font-semibold text-slate-500">
                Indicadores Próprios (Set. + Op.)
              </p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="tabular-nums text-2xl font-extrabold text-sky-700">
                  {selectedCommand.combinedIndicatorsAvg}%
                </span>
                <span className="text-[11px] text-slate-500">
                  Set. {selectedCommand.sectoralIndicatorsAvg}% · Op.{' '}
                  {selectedCommand.operationalIndicatorsAvg}%
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
              <p className="text-[11px] font-semibold text-slate-500">
                Execução 5W2H / OKR &amp; Pendências
              </p>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="tabular-nums text-2xl font-extrabold text-indigo-700">
                  {selectedCommand.avgExecutionProgress}%
                </span>
                <span className="text-[11px] font-semibold text-amber-700">
                  {selectedCommand.totalPending} pend. ·{' '}
                  {selectedCommand.overduePhasesCount} atr.
                </span>
              </div>
            </div>
          </div>

          {/* BLOCO 1 — PLANO SETORIAL E INDICADORES SETORIAIS */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-[#C89B3C]" />
                <h3 className="text-sm font-bold text-[#0B1F3A]">
                  1. Plano Setorial e Indicadores Próprios — {selectedCommand.unit.code}
                </h3>
              </div>
              <Link
                href="/desdobramento?tab=planos"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0B1F3A] hover:bg-slate-50"
              >
                Gerir Planos
                <ChevronRight className="h-3 w-3" />
              </Link>
            </div>

            {selectedCommand.sectoralPlans.length === 0 ? (
              <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-dashed border-amber-300 bg-amber-50/50 p-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-2 text-xs text-amber-950">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <p className="font-bold">
                      {selectedCommand.unit.code} ainda não possui Plano Setorial cadastrado neste ciclo
                    </p>
                    <p className="mt-0.5 text-[11px] text-amber-900">
                      Elabore o Plano Setorial vinculando as Iniciativas Estratégicas do PEI e seus indicadores setoriais.
                    </p>
                  </div>
                </div>
                <Link
                  href="/desdobramento?tab=planos"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#102A4C]"
                >
                  <Plus className="h-3.5 w-3.5 text-[#D9B052]" />
                  Criar Plano Setorial
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {selectedCommand.sectoralPlans.map((plan) => (
                  <div
                    key={plan.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#0B1F3A]">
                            {plan.docCode}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.2 text-[10px] font-bold ${
                              PLAN_STATUS_LABELS[plan.status].className
                            }`}
                          >
                            {PLAN_STATUS_LABELS[plan.status].label}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-bold text-slate-900">
                          {plan.title}
                        </p>
                      </div>
                      <span className="text-[11px] text-slate-500">
                        {plan.assignments.length} ação(ões) setorial(is)
                      </span>
                    </div>

                    {/* Sectoral Indicators */}
                    {(plan.planIndicators ?? []).length > 0 ? (
                      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                        {plan.planIndicators.map((ind) => {
                          const pct = evaluatePlanIndicatorProgress(ind);
                          return (
                            <div
                              key={ind.id}
                              className="rounded-lg border border-slate-200 bg-white p-3 space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold text-slate-900">
                                  <span className="mr-1.5 rounded bg-sky-100 px-1.5 py-0.5 text-[10px] text-sky-900">
                                    {ind.code}
                                  </span>
                                  {ind.name}
                                </span>
                                <span className="tabular-nums text-xs font-extrabold text-[#0B1F3A]">
                                  {pct}%
                                </span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                                <div
                                  className={`h-full rounded-full ${
                                    pct >= 85
                                      ? 'bg-emerald-500'
                                      : pct >= 50
                                      ? 'bg-sky-600'
                                      : 'bg-amber-500'
                                  }`}
                                  style={{ width: `${Math.min(100, pct)}%` }}
                                />
                              </div>
                              <p className="text-[10px] text-slate-500">
                                Atual:{' '}
                                <strong className="text-slate-800">
                                  {ind.currentValue !== undefined
                                    ? `${formatNumber(ind.currentValue)} ${ind.unit}`
                                    : 'Sem medição'}
                                </strong>{' '}
                                • Meta:{' '}
                                <strong className="text-[#0B1F3A]">
                                  {formatNumber(ind.targetValue)} {ind.unit}
                                </strong>
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    ) : null}

                    {/* Sectoral Actions */}
                    <div className="space-y-1.5">
                      {plan.assignments.map((a) => {
                        const oe = OBJECTIVE_MAP.get(a.objectiveId);
                        return (
                          <div
                            key={a.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-xs"
                          >
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded bg-[#0B1F3A] px-1.5 py-0.5 text-[10px] font-bold text-[#D9B052]">
                                {a.actionCode}
                              </span>
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                                {oe?.code} • {a.ieCode}
                              </span>
                              <span className="font-semibold text-slate-800">
                                {a.actionTitle}
                              </span>
                            </div>
                            <span
                              className={`rounded-full border px-2 py-0.2 text-[10px] font-extrabold uppercase ${
                                a.executionMethod === 'okr'
                                  ? 'border-violet-200 bg-violet-50 text-violet-800'
                                  : 'border-indigo-200 bg-indigo-50 text-indigo-800'
                              }`}
                            >
                              {a.executionMethod || '5w2h'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* BLOCO 2 — RAIO-X DAS OPMs / UNIDADES SUBORDINADAS */}
          {selectedCommand.subordinatesTotal > 0 ? (
            <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-4">
              <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-3 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-[#C89B3C]" />
                  <h3 className="text-sm font-bold text-[#0B1F3A]">
                    2. Raio-X das Unidades / OPMs Subordinadas ({selectedCommand.subordinatesWithPlan}/{selectedCommand.subordinatesTotal} com Plano Operacional)
                  </h3>
                </div>
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-[11px]">
                  {(
                    [
                      {
                        id: 'all' as const,
                        label: `Todas (${selectedCommand.subordinatesTotal})`,
                      },
                      {
                        id: 'with_plan' as const,
                        label: `Com Plano (${selectedCommand.subordinatesWithPlan})`,
                      },
                      {
                        id: 'gaps' as const,
                        label: `Sem Plano (${
                          selectedCommand.subordinatesTotal -
                          selectedCommand.subordinatesWithPlan
                        })`,
                      },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setSubFilter(f.id)}
                      className={`rounded-lg px-2.5 py-1 font-semibold transition cursor-pointer ${
                        subFilter === f.id
                          ? 'bg-white text-[#0B1F3A] shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {selectedCommand.subordinates
                  .filter((sub) =>
                    subFilter === 'all'
                      ? true
                      : subFilter === 'with_plan'
                      ? sub.operationalPlans.length > 0
                      : sub.operationalPlans.length === 0
                  )
                  .map((sub) => {
                    const hasOp = sub.operationalPlans.length > 0;
                    const hm = COMMAND_HEALTH_META[sub.healthStatus];
                    return (
                      <div
                        key={sub.unit.id}
                        className={`flex flex-col justify-between gap-3 rounded-xl border p-4 ${
                          hasOp
                            ? 'border-slate-200 bg-white shadow-2xs'
                            : 'border-dashed border-amber-300 bg-amber-50/30'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="rounded bg-[#0B1F3A] px-2 py-0.5 text-[10px] font-extrabold text-[#D9B052]">
                                  {sub.unit.code}
                                </span>
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.2 text-[10px] font-bold ${hm.badgeClass}`}
                                >
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full ${hm.dotClass}`}
                                  />
                                  {hm.shortLabel}
                                </span>
                              </div>
                              <p className="mt-1 text-xs font-bold text-slate-900">
                                {sub.unit.name}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 rounded-full border px-2 py-0.2 text-[10px] font-bold ${
                                PLAN_STATUS_LABELS[sub.planStatus].className
                              }`}
                            >
                              {PLAN_STATUS_LABELS[sub.planStatus].label}
                            </span>
                          </div>

                          {hasOp || sub.actionPlans.length > 0 ? (
                            <div className="mt-3 space-y-2 text-[11px]">
                              <div className="grid grid-cols-3 gap-1.5 text-center">
                                <div className="rounded-lg border border-slate-100 bg-slate-50 px-2 py-1.5">
                                  <span className="block text-[9px] font-semibold uppercase text-slate-400">
                                    Indicadores
                                  </span>
                                  <span className="tabular-nums font-extrabold text-sky-700">
                                    {sub.indicators.length > 0
                                      ? `${sub.indicatorsAvgProgress}%`
                                      : '—'}
                                  </span>
                                </div>
                                <div className="rounded-lg border border-slate-100 bg-slate-50 px-2 py-1.5">
                                  <span className="block text-[9px] font-semibold uppercase text-slate-400">
                                    5W2H / OKR
                                  </span>
                                  <span className="tabular-nums font-extrabold text-indigo-700">
                                    {sub.actionPlans.length > 0
                                      ? `${sub.avgExecutionProgress}%`
                                      : '—'}
                                  </span>
                                </div>
                                <div className="rounded-lg border border-slate-100 bg-slate-50 px-2 py-1.5">
                                  <span className="block text-[9px] font-semibold uppercase text-slate-400">
                                    Evidências
                                  </span>
                                  <span className="tabular-nums font-extrabold text-emerald-700">
                                    {sub.evidencesHomologated}/{sub.evidencesTotal}
                                  </span>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5">
                                {sub.count5w2h > 0 ? (
                                  <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800">
                                    {sub.count5w2h} 5W2H
                                  </span>
                                ) : null}
                                {sub.countOkr > 0 ? (
                                  <span className="rounded bg-violet-50 px-1.5 py-0.5 text-[10px] font-bold text-violet-800">
                                    {sub.countOkr} OKR
                                  </span>
                                ) : null}
                                {sub.pendingCount > 0 ? (
                                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                                    {sub.pendingCount} pendência(s)
                                  </span>
                                ) : null}
                                {sub.overduePhasesCount > 0 ? (
                                  <span className="inline-flex items-center gap-0.5 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-800">
                                    <Clock className="h-2.5 w-2.5" />
                                    {sub.overduePhasesCount} fase(s) atrasada(s)
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          ) : (
                            <p className="mt-2.5 text-[11px] text-amber-900">
                              Lacuna de desdobramento: nenhum Plano Operacional cadastrado para esta unidade.
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-end border-t border-slate-100 pt-2">
                          <Link
                            href="/desdobramento?tab=planos"
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0B1F3A] hover:underline"
                          >
                            {hasOp ? 'Ver Plano Operacional' : 'Desdobrar para esta OPM'}
                            <ChevronRight className="h-3 w-3" />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </section>
          ) : null}

          {/* BLOCO 3 — EXECUÇÕES (5W2H & OKR) E EVIDÊNCIAS DO COMANDO */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Execuções 5W2H / OKR */}
            <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <ClipboardList className="h-4 w-4 text-indigo-700" />
                  <h3 className="text-sm font-bold text-[#0B1F3A]">
                    Execuções 5W2H e OKR ({selectedCommand.allActionPlans.length})
                  </h3>
                </div>
                <Link
                  href="/desdobramento?tab=5w2h"
                  className="text-[11px] font-bold text-[#0B1F3A] hover:underline"
                >
                  Abrir Execução →
                </Link>
              </div>

              {selectedCommand.allActionPlans.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
                  Nenhuma execução 5W2H ou OKR vinculada a este Comando ainda.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {selectedCommand.allActionPlans.map((ap) => {
                    const pct = evaluateActionPlanProgress(ap);
                    const isOkr = ap.executionMethod === 'okr';
                    return (
                      <div
                        key={ap.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-extrabold uppercase ${
                                isOkr
                                  ? 'bg-violet-700 text-white'
                                  : 'bg-[#0B1F3A] text-[#D9B052]'
                              }`}
                            >
                              {isOkr ? (
                                <Target className="h-2.5 w-2.5" />
                              ) : (
                                <ClipboardList className="h-2.5 w-2.5" />
                              )}
                              {isOkr ? 'OKR' : '5W2H'}
                            </span>
                            <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-700 ring-1 ring-slate-200">
                              {getOrgUnit(ap.unitId)?.code || ap.unitId}
                            </span>
                            <span className="font-mono text-[10px] font-semibold text-slate-500">
                              {ap.docCode}
                            </span>
                          </div>
                          <span className="tabular-nums text-xs font-extrabold text-[#0B1F3A]">
                            {pct}%
                          </span>
                        </div>
                        <p className="text-xs font-bold text-slate-900">
                          {isOkr ? ap.okrObjective || ap.what : ap.what}
                        </p>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                          <div
                            className={`h-full rounded-full ${
                              isOkr ? 'bg-violet-600' : 'bg-emerald-600'
                            }`}
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                        <p className="text-[10px] text-slate-500">
                          {ap.ieCode} • Prazo: {ap.whenStart} a {ap.whenEnd} •{' '}
                          <strong className="uppercase text-slate-700">
                            {ap.status.replaceAll('_', ' ')}
                          </strong>
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Evidências & Validação N1/N2 */}
            <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <FileBadge2 className="h-4 w-4 text-emerald-700" />
                  <h3 className="text-sm font-bold text-[#0B1F3A]">
                    Evidências e Validação ({selectedCommand.evidencesHomologated}/{selectedCommand.allEvidences.length} homolog.)
                  </h3>
                </div>
                <Link
                  href="/desdobramento?tab=validacao"
                  className="text-[11px] font-bold text-[#0B1F3A] hover:underline"
                >
                  Fila de Validação →
                </Link>
              </div>

              {selectedCommand.allEvidences.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
                  Nenhuma evidência submetida por este Comando ou suas OPMs ainda.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {selectedCommand.allEvidences.map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 space-y-1 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-[#0B1F3A] ring-1 ring-slate-200">
                            {getOrgUnit(ev.unitId)?.code || ev.unitId}
                          </span>
                          <span className="font-mono text-[10px] font-semibold text-slate-500">
                            {ev.docCode} ({ev.period})
                          </span>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.2 text-[10px] font-bold ${
                            ev.status === 'homologado'
                              ? 'bg-emerald-100 text-emerald-800'
                              : ev.status === 'em_homologacao_n2'
                              ? 'bg-sky-100 text-sky-800'
                              : ev.status === 'em_validacao_n1'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {ev.status === 'homologado' ? (
                            <CheckCircle2 className="h-2.5 w-2.5" />
                          ) : (
                            <ShieldCheck className="h-2.5 w-2.5" />
                          )}
                          {ev.status.replaceAll('_', ' ')}
                        </span>
                      </div>
                      <p className="line-clamp-2 text-[11px] text-slate-700">
                        {ev.executionSummary}
                      </p>
                      <p className="text-[10px] font-semibold text-emerald-800">
                        {ev.materialType}: {ev.materialReference}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      ) : (
        /* ================================================================= */
        /* OVERVIEW MODE: RANKING E COMPARATIVO DE COMANDOS E DIRETORIAS     */
        /* ================================================================= */
        <div className="space-y-5">
          {/* Top Consolidated KPI Strip */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
              <p className="text-[11px] font-semibold text-slate-500">
                Comandos / Órgãos com Plano Ativo
              </p>
              <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#0B1F3A]">
                {globalStats.activeCmds}
                <span className="text-sm font-semibold text-slate-400">
                  /{globalStats.scopedTotal}
                </span>
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
              <p className="text-[11px] font-semibold text-slate-500">
                Adesão das OPMs Subordinadas
              </p>
              <p className="tabular-nums mt-1 text-2xl font-extrabold text-emerald-700">
                {globalStats.subsWithPlan}
                <span className="text-sm font-semibold text-slate-400">
                  /{globalStats.totalSubs}
                </span>
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
              <p className="text-[11px] font-semibold text-slate-500">
                Avanço Médio (5W2H / OKR)
              </p>
              <p className="tabular-nums mt-1 text-2xl font-extrabold text-indigo-700">
                {globalStats.avgExec}%
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
              <p className="text-[11px] font-semibold text-slate-500">
                Pendências &amp; Fases Atrasadas
              </p>
              <p className="tabular-nums mt-1 text-2xl font-extrabold text-amber-700">
                {globalStats.totalPending}{' '}
                <span className="text-xs font-semibold text-slate-500">pend.</span>
                {' · '}
                <span
                  className={
                    globalStats.totalOverdue > 0
                      ? 'text-rose-600'
                      : 'text-slate-600'
                  }
                >
                  {globalStats.totalOverdue}
                </span>{' '}
                <span className="text-xs font-semibold text-slate-500">atr.</span>
              </p>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs lg:flex-row lg:items-center">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-xs">
                {(
                  [
                    {
                      id: 'grandes_comandos' as const,
                      label: `Grandes Comandos (${countsByCategory.grandes_comandos})`,
                    },
                    {
                      id: 'diretorias' as const,
                      label: `Diretorias (${countsByCategory.diretorias})`,
                    },
                    {
                      id: 'apoio' as const,
                      label: `Apoio (${countsByCategory.apoio})`,
                    },
                    {
                      id: 'all' as const,
                      label: `Todos (${countsByCategory.all})`,
                    },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`rounded-lg px-2.5 py-1.5 font-semibold transition cursor-pointer ${
                      categoryFilter === cat.id
                        ? 'bg-[#0B1F3A] text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyActive}
                  onChange={(e) => setOnlyActive(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-[#0B1F3A]"
                />
                Apenas com plano ativo
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:w-56 sm:flex-none">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar Comando, Diretoria ou OPM..."
                  className="w-full rounded-xl border border-slate-300 bg-slate-50/70 py-1.5 pr-3 pl-8 text-xs text-slate-900 focus:border-[#0B1F3A] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold cursor-pointer ${
                    viewMode === 'cards'
                      ? 'bg-white text-[#0B1F3A] shadow-2xs'
                      : 'text-slate-600'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  Cartões
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold cursor-pointer ${
                    viewMode === 'table'
                      ? 'bg-white text-[#0B1F3A] shadow-2xs'
                      : 'text-slate-600'
                  }`}
                >
                  <Table2 className="h-3.5 w-3.5" />
                  Tabela
                </button>
              </div>
            </div>
          </div>

          {/* Cards or Table Overview */}
          {filteredSummaries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <Building2 className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-2 text-sm font-bold text-slate-800">
                Nenhum Comando ou Diretoria encontrado com os filtros atuais
              </p>
            </div>
          ) : viewMode === 'cards' ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredSummaries.map((cmd) => {
                const hm = COMMAND_HEALTH_META[cmd.healthStatus];
                const ps = PLAN_STATUS_LABELS[cmd.sectoralPlanStatus];
                return (
                  <article
                    key={cmd.unit.id}
                    className={`flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-2xs transition hover:border-[#0B1F3A] hover:shadow-sm ${
                      cmd.hasActivity ? 'border-slate-200/90' : 'border-slate-200/70 opacity-90'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-md bg-[#0B1F3A] px-2 py-0.5 text-[11px] font-extrabold text-[#D9B052]">
                              {cmd.unit.code}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.2 text-[10px] font-bold ${hm.badgeClass}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${hm.dotClass}`}
                              />
                              {hm.shortLabel}
                            </span>
                            {cmd.ownedObjectiveCodes.map((oeCode) => (
                              <span
                                key={oeCode}
                                className="rounded bg-amber-50 px-1.5 py-0.2 text-[10px] font-bold text-amber-900 ring-1 ring-amber-200"
                              >
                                {oeCode}
                              </span>
                            ))}
                          </div>
                          <h3 className="mt-1.5 text-sm font-bold text-slate-900">
                            {cmd.unit.name}
                          </h3>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.2 text-[10px] font-bold ${ps.className}`}
                        >
                          {ps.label}
                        </span>
                      </div>

                      {/* 3 Progress Bars */}
                      <div className="space-y-2 text-[11px]">
                        <div>
                          <div className="mb-0.5 flex items-center justify-between">
                            <span className="text-slate-500">
                              {cmd.subordinatesTotal > 0
                                ? `Adesão OPMs (${cmd.subordinatesWithPlan}/${cmd.subordinatesTotal})`
                                : 'Plano Setorial'}
                            </span>
                            <span className="tabular-nums font-bold text-[#0B1F3A]">
                              {cmd.adhesionPercent}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-[#0B1F3A]"
                              style={{ width: `${cmd.adhesionPercent}%` }}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <div className="mb-0.5 flex items-center justify-between">
                              <span className="inline-flex items-center gap-1 text-slate-500">
                                <Gauge className="h-3 w-3 text-sky-600" />
                                Indicadores
                              </span>
                              <span className="tabular-nums font-bold text-sky-700">
                                {cmd.combinedIndicatorsAvg}%
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-sky-600"
                                style={{
                                  width: `${cmd.combinedIndicatorsAvg}%`,
                                }}
                              />
                            </div>
                          </div>
                          <div>
                            <div className="mb-0.5 flex items-center justify-between">
                              <span className="inline-flex items-center gap-1 text-slate-500">
                                <Target className="h-3 w-3 text-indigo-600" />
                                5W2H / OKR
                              </span>
                              <span className="tabular-nums font-bold text-indigo-700">
                                {cmd.avgExecutionProgress}%
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-indigo-600"
                                style={{
                                  width: `${cmd.avgExecutionProgress}%`,
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Footer Badges */}
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                          {cmd.count5w2h} 5W2H · {cmd.countOkr} OKR
                        </span>
                        <span className="rounded bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800">
                          {cmd.evidencesHomologated}/{cmd.allEvidences.length} evid.
                        </span>
                        {cmd.totalPending > 0 ? (
                          <span className="rounded bg-amber-100 px-2 py-0.5 font-bold text-amber-900">
                            {cmd.totalPending} pend.
                          </span>
                        ) : null}
                        {cmd.overduePhasesCount > 0 ? (
                          <span className="inline-flex items-center gap-0.5 rounded bg-rose-100 px-2 py-0.5 font-bold text-rose-800">
                            <AlertTriangle className="h-2.5 w-2.5" />
                            {cmd.overduePhasesCount} atr.
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="mt-4 border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCommandId(cmd.unit.id);
                          setSubFilter('all');
                        }}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0B1F3A] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#102A4C] cursor-pointer"
                      >
                        Abrir Sala do Comando
                        <ChevronRight className="h-3.5 w-3.5 text-[#D9B052]" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            /* Comparative Ranking Table */
            <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[880px] text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Comando / Órgão</th>
                      <th className="px-3 py-3">Plano Setorial</th>
                      <th className="px-3 py-3 text-center">OPMs c/ Plano</th>
                      <th className="px-3 py-3 text-right">Indicadores</th>
                      <th className="px-3 py-3 text-right">5W2H / OKR</th>
                      <th className="px-3 py-3 text-center">Evidências</th>
                      <th className="px-3 py-3 text-center">Pend. / Atr.</th>
                      <th className="px-3 py-3 text-right">Situação</th>
                      <th className="px-4 py-3 text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSummaries.map((cmd) => {
                      const hm = COMMAND_HEALTH_META[cmd.healthStatus];
                      const ps = PLAN_STATUS_LABELS[cmd.sectoralPlanStatus];
                      return (
                        <tr
                          key={cmd.unit.id}
                          className="transition hover:bg-slate-50/70"
                        >
                          <td className="px-4 py-3">
                            <span className="mr-1.5 rounded bg-[#0B1F3A] px-1.5 py-0.5 text-[10px] font-bold text-[#D9B052]">
                              {cmd.unit.code}
                            </span>
                            <span className="font-semibold text-slate-800">
                              {cmd.unit.name}
                            </span>
                          </td>
                          <td className="px-3 py-3">
                            <span
                              className={`rounded-full border px-2 py-0.2 text-[10px] font-bold ${ps.className}`}
                            >
                              {ps.label}
                            </span>
                          </td>
                          <td className="tabular-nums px-3 py-3 text-center font-bold text-slate-700">
                            {cmd.subordinatesTotal > 0
                              ? `${cmd.subordinatesWithPlan}/${cmd.subordinatesTotal} (${cmd.adhesionPercent}%)`
                              : '—'}
                          </td>
                          <td className="tabular-nums px-3 py-3 text-right font-bold text-sky-700">
                            {cmd.combinedIndicatorsAvg}%
                          </td>
                          <td className="tabular-nums px-3 py-3 text-right font-extrabold text-indigo-700">
                            {cmd.avgExecutionProgress}%
                          </td>
                          <td className="tabular-nums px-3 py-3 text-center font-semibold text-emerald-700">
                            {cmd.evidencesHomologated}/{cmd.allEvidences.length}
                          </td>
                          <td className="tabular-nums px-3 py-3 text-center font-bold text-amber-700">
                            {cmd.totalPending} / {cmd.overduePhasesCount}
                          </td>
                          <td className="px-3 py-3 text-right">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.2 text-[10px] font-bold ${hm.badgeClass}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${hm.dotClass}`}
                              />
                              {hm.shortLabel}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedCommandId(cmd.unit.id);
                                setSubFilter('all');
                              }}
                              className="rounded-lg bg-[#0B1F3A] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#102A4C] cursor-pointer"
                            >
                              Abrir
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
