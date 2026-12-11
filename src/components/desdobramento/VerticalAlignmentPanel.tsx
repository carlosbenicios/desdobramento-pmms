'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownUp,
  CheckCircle2,
  ClipboardList,
  CornerDownRight,
  Download,
  FileBadge2,
  Gauge,
  Loader2,
  Network,
  Target,
} from 'lucide-react';
import { useStrategicData } from '@/components/providers/StrategicDataProvider';
import {
  evaluateActionPlanProgress,
  evaluatePlanIndicatorProgress,
} from '@/lib/domain/calculations';
import { getOrgUnit } from '@/lib/domain/org-hierarchy';
import {
  STRATEGIC_OBJECTIVES,
  TOTAL_DDE_2026_INITIATIVES_COUNT,
  TOTAL_INITIATIVES_COUNT,
} from '@/lib/domain/portaria-002-2025';
import type {
  ActionPlan5W2H,
  PlanInitiativeAssignment,
  TacticalPlan,
} from '@/lib/domain/types';
import { downloadOfficialPdf } from '@/lib/pdf/download-pdf';

interface VerticalAlignmentPanelProps {
  onNavigateTab?: (tab: 'planos' | '5w2h' | 'evidencias') => void;
}

export function VerticalAlignmentPanel({
  onNavigateTab,
}: VerticalAlignmentPanelProps) {
  const {
    state,
    activeCycle,
    activeUserUnit,
    objectiveEvaluations,
    cycleTacticalPlans,
    cycleActionPlans,
    cycleEvidenceReports,
  } = useStrategicData();

  const [ieScope, setIeScope] = useState<'dde' | 'all'>('dde');
  const [selectedOeId, setSelectedOeId] = useState<string>('all');
  const [onlyActive, setOnlyActive] = useState<boolean>(true);
  const [exportingPdf, setExportingPdf] = useState(false);

  const sectoralPlans = useMemo(
    () => cycleTacticalPlans.filter((p) => p.kind === 'setorial'),
    [cycleTacticalPlans]
  );
  const operationalPlans = useMemo(
    () => cycleTacticalPlans.filter((p) => p.kind === 'operacional'),
    [cycleTacticalPlans]
  );

  const evalByOeId = useMemo(
    () => new Map(objectiveEvaluations.map((e) => [e.objective.id, e])),
    [objectiveEvaluations]
  );

  // Helper to locate Doc 6 (5W2H / OKR) plans tied to an assignment or plan+IE
  const getExecutionsForAssignment = (
    plan: TacticalPlan,
    asgn: PlanInitiativeAssignment
  ): ActionPlan5W2H[] => {
    const exact = cycleActionPlans.filter((ap) => ap.assignmentId === asgn.id);
    if (exact.length > 0) return exact;
    return cycleActionPlans.filter(
      (ap) => ap.planId === plan.id && ap.ieCode === asgn.ieCode && !ap.assignmentId
    );
  };

  // Global alignment KPIs
  const alignmentStats = useMemo(() => {
    const allScopedIes = STRATEGIC_OBJECTIVES.flatMap((oe) =>
      oe.initiatives.filter((ie) =>
        ieScope === 'all' ? true : ie.inDde2026 !== false
      )
    );
    const sectoralIeCodes = new Set(
      sectoralPlans.flatMap((p) => p.assignments.map((a) => a.ieCode))
    );
    const iesWithSectoral = allScopedIes.filter((ie) =>
      sectoralIeCodes.has(ie.code)
    ).length;

    const allSectoralAssignments = sectoralPlans.flatMap((p) => p.assignments);
    const parentAsgnIdsWithOp = new Set(
      operationalPlans.flatMap((p) =>
        p.assignments
          .map((a) => a.parentAssignmentId)
          .filter((id): id is string => Boolean(id))
      )
    );
    const sectoralWithOp = allSectoralAssignments.filter((a) =>
      parentAsgnIdsWithOp.has(a.id)
    ).length;

    const count5w2h = cycleActionPlans.filter(
      (a) => (a.executionMethod || '5w2h') === '5w2h'
    ).length;
    const countOkr = cycleActionPlans.filter(
      (a) => a.executionMethod === 'okr'
    ).length;

    const sectoralIndCount = sectoralPlans.reduce(
      (sum, p) => sum + (p.planIndicators?.length ?? 0),
      0
    );
    const operationalIndCount = operationalPlans.reduce(
      (sum, p) => sum + (p.planIndicators?.length ?? 0),
      0
    );

    return {
      scopedIesTotal: allScopedIes.length,
      iesWithSectoral,
      totalSectoralActions: allSectoralAssignments.length,
      sectoralWithOp,
      count5w2h,
      countOkr,
      sectoralIndCount,
      operationalIndCount,
    };
  }, [ieScope, sectoralPlans, operationalPlans, cycleActionPlans]);

  // Build structured 3-tier tree per Objective
  const alignmentTree = useMemo(() => {
    return STRATEGIC_OBJECTIVES.filter(
      (oe) => selectedOeId === 'all' || oe.id === selectedOeId
    )
      .map((oe) => {
        const oeEval = evalByOeId.get(oe.id);
        const scopedIes = oe.initiatives.filter((ie) =>
          ieScope === 'all' ? true : ie.inDde2026 !== false
        );

        const ieNodes = scopedIes
          .map((ie) => {
            const linkedSectoral = sectoralPlans.flatMap((sp) =>
              sp.assignments
                .filter((a) => a.ieCode === ie.code)
                .map((asgn) => {
                  const linkedOps = operationalPlans.flatMap((op) =>
                    op.assignments
                      .filter((oa) => oa.parentAssignmentId === asgn.id)
                      .map((opAsgn) => {
                        const opExecs = getExecutionsForAssignment(op, opAsgn);
                        const opEvidencesCount = cycleEvidenceReports.filter(
                          (ev) =>
                            opExecs.some((ex) => ex.id === ev.actionPlanId) &&
                            ev.status === 'homologado'
                        ).length;
                        return {
                          plan: op,
                          assignment: opAsgn,
                          executions: opExecs,
                          homologatedEvidences: opEvidencesCount,
                        };
                      })
                  );

                  const secExecs = getExecutionsForAssignment(sp, asgn);
                  return {
                    plan: sp,
                    assignment: asgn,
                    executions: secExecs,
                    operationalChildren: linkedOps,
                  };
                })
            );

            // Direct operational plans linked to this IE without a parent sectoral assignment
            const directOps = operationalPlans.flatMap((op) =>
              op.assignments
                .filter(
                  (oa) => oa.ieCode === ie.code && !oa.parentAssignmentId
                )
                .map((opAsgn) => {
                  const opExecs = getExecutionsForAssignment(op, opAsgn);
                  const opEvidencesCount = cycleEvidenceReports.filter(
                    (ev) =>
                      opExecs.some((ex) => ex.id === ev.actionPlanId) &&
                      ev.status === 'homologado'
                  ).length;
                  return {
                    plan: op,
                    assignment: opAsgn,
                    executions: opExecs,
                    homologatedEvidences: opEvidencesCount,
                  };
                })
            );

            const hasUnfolding =
              linkedSectoral.length > 0 || directOps.length > 0;

            return {
              ie,
              weightPercent:
                state.initiativeConfigs?.[ie.code]?.weightPercent ?? 0,
              linkedSectoral,
              directOps,
              hasUnfolding,
            };
          })
          .filter((node) => (!onlyActive ? true : node.hasUnfolding));

        return {
          oe,
          oeEval,
          ieNodes,
        };
      })
      .filter((group) => group.ieNodes.length > 0);
  }, [
    selectedOeId,
    ieScope,
    onlyActive,
    evalByOeId,
    sectoralPlans,
    operationalPlans,
    cycleActionPlans,
    cycleEvidenceReports,
    state.initiativeConfigs,
  ]);

  const handleExportAlignmentPdf = async () => {
    setExportingPdf(true);
    try {
      const rows: string[][] = [];
      for (const group of alignmentTree) {
        for (const ieNode of group.ieNodes) {
          if (ieNode.linkedSectoral.length === 0 && ieNode.directOps.length === 0) {
            rows.push([
              `${group.oe.code}\n${ieNode.ie.code}`,
              'Sem Ação Setorial',
              'Sem Ação Operacional',
              '-',
              'Lacuna',
            ]);
          }
          for (const sec of ieNode.linkedSectoral) {
            const secUnit = getOrgUnit(sec.plan.unitId)?.code || sec.plan.unitId;
            if (sec.operationalChildren.length === 0) {
              const secMethods = sec.executions
                .map(
                  (ex) =>
                    `${(ex.executionMethod || '5w2h').toUpperCase()} (${evaluateActionPlanProgress(ex)}%)`
                )
                .join('; ');
              rows.push([
                `${group.oe.code}\n${ieNode.ie.code}`,
                `${secUnit} • ${sec.assignment.actionCode}\n${sec.assignment.actionTitle}`,
                'Aguardando desdobramento operacional',
                secMethods || `[${(sec.assignment.executionMethod || '5w2h').toUpperCase()}]`,
                'Parcial',
              ]);
            } else {
              for (const op of sec.operationalChildren) {
                const opUnit =
                  getOrgUnit(op.plan.unitId)?.code || op.plan.unitId;
                const execList = [...sec.executions, ...op.executions]
                  .map(
                    (ex) =>
                      `${(ex.executionMethod || '5w2h').toUpperCase()} ${ex.docCode} (${evaluateActionPlanProgress(ex)}%)`
                  )
                  .join('\n');
                rows.push([
                  `${group.oe.code}\n${ieNode.ie.code}`,
                  `${secUnit} • ${sec.assignment.actionCode}\n${sec.assignment.actionTitle}`,
                  `${opUnit} • ${op.assignment.actionCode}\n${op.assignment.actionTitle}`,
                  execList || `[${(op.assignment.executionMethod || '5w2h').toUpperCase()}]`,
                  'Alinhado 3 Níveis',
                ]);
              }
            }
          }
        }
      }

      await downloadOfficialPdf({
        docKind: 'relatorio_parcial',
        docCode: `PMMS-ALINHAMENTO-${activeCycle.id}`,
        docTypeLabel:
          'MATRIZ DE ALINHAMENTO VERTICAL (PEI ↔ PLANO SETORIAL ↔ PLANO OPERACIONAL)',
        title: `Mapa de Alinhamento Estratégico-Setorial-Operacional — ${activeCycle.name}`,
        unitHeader: activeUserUnit.headerTitle,
        cycleName: activeCycle.name,
        statusLabel: `${alignmentStats.iesWithSectoral}/${alignmentStats.scopedIesTotal} IEs desdobradas • ${alignmentStats.count5w2h} 5W2H / ${alignmentStats.countOkr} OKR`,
        metadata: [
          {
            label: 'Recorte Analisado',
            value:
              ieScope === 'all'
                ? `PEI Completo (${TOTAL_INITIATIVES_COUNT} IEs)`
                : `DDE 2026–2027 (${TOTAL_DDE_2026_INITIATIVES_COUNT} IEs)`,
          },
          {
            label: 'Cobertura Setorial / Operacional',
            value: `${alignmentStats.totalSectoralActions} Ações Setoriais (${alignmentStats.sectoralWithOp} com Operacional vinculado)`,
          },
          {
            label: 'Indicadores Próprios',
            value: `${alignmentStats.sectoralIndCount} Setoriais + ${alignmentStats.operationalIndCount} Operacionais`,
          },
          {
            label: 'Metodologias de Execução',
            value: `${alignmentStats.count5w2h} Planos 5W2H + ${alignmentStats.countOkr} OKRs`,
          },
        ],
        sections: [
          {
            heading: 'Cadeia de Alinhamento Vertical (3 Níveis + Execução 5W2H/OKR)',
            table: {
              headers: [
                'PEI (OE / IE)',
                'Plano Setorial (Ação)',
                'Plano Operacional (Ação)',
                'Execução (5W2H / OKR)',
                'Status',
              ],
              colWidths: [14, 26, 26, 22, 12],
              rows:
                rows.length > 0
                  ? rows
                  : [['-', 'Sem registros no filtro atual', '-', '-', '-']],
            },
          },
        ],
        filename: `PMMS_Matriz_Alinhamento_Vertical_${activeCycle.id}.pdf`,
      });
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Architecture Banner (Mirroring the Vertical Alignment Flow) */}
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-r from-[#0B1F3A] via-[#122D54] to-[#173B6C] p-5 text-white shadow-xs">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-[#C89B3C] px-2 py-0.5 text-[10px] font-extrabold text-[#071426]">
                <ArrowDownUp className="h-3 w-3" />
                ALINHAMENTO VERTICAL
              </span>
              <span className="text-[11px] text-slate-300">
                Rastreabilidade ponta a ponta do PEI até a execução operacional
              </span>
            </div>
            <h2 className="mt-1.5 text-base font-bold tracking-tight">
              PEI (18 OEs • {TOTAL_INITIATIVES_COUNT} IEs) ⇄ Planos Setoriais ⇄ Planos Operacionais
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Visualize como cada Iniciativa Estratégica se desdobra em Ações e
              Indicadores Setoriais, interliga-se aos Planos Operacionais das OPMs e
              é executada por <strong>5W2H</strong> ou <strong>OKR</strong>.
            </p>
          </div>

          <button
            type="button"
            disabled={exportingPdf}
            onClick={handleExportAlignmentPdf}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#C89B3C] px-4 py-2.5 text-xs font-bold text-[#071426] shadow-xs transition hover:bg-[#D9B052] disabled:opacity-60 cursor-pointer"
          >
            {exportingPdf ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            Exportar Matriz de Alinhamento (PDF)
          </button>
        </div>

        {/* 3-Tier Visual Diagram Strip */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-3">
          <div className="rounded-xl border border-white/15 bg-white/10 p-3">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#D9B052]">
              Nível 1 • Plano Estratégico (PEI)
            </p>
            <p className="mt-1 text-xs font-semibold text-white">
              18 OEs • {TOTAL_INITIATIVES_COUNT} IEs ({TOTAL_DDE_2026_INITIATIVES_COUNT} DDE) • 35 Indicadores
            </p>
          </div>
          <div className="rounded-xl border border-sky-400/30 bg-sky-500/15 p-3">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-sky-200">
              Nível 2 • Planos Setoriais (Diretorias / Comandos de Área)
            </p>
            <p className="mt-1 text-xs font-semibold text-white">
              {sectoralPlans.length} Planos • {alignmentStats.sectoralIndCount} Indicadores •{' '}
              {alignmentStats.totalSectoralActions} Ações Setoriais
            </p>
          </div>
          <div className="rounded-xl border border-violet-400/30 bg-violet-500/15 p-3">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-violet-200">
              Nível 3 • Planos Operacionais &amp; Execução
            </p>
            <p className="mt-1 text-xs font-semibold text-white">
              {operationalPlans.length} Planos • {alignmentStats.operationalIndCount} Indicadores •{' '}
              {alignmentStats.count5w2h} 5W2H / {alignmentStats.countOkr} OKR
            </p>
          </div>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-500">
            IEs com Ação Setorial
          </p>
          <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#0B1F3A]">
            {alignmentStats.iesWithSectoral}
            <span className="text-sm font-semibold text-slate-400">
              /{alignmentStats.scopedIesTotal}
            </span>
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-500">
            Ações Setoriais c/ Operacional
          </p>
          <p className="tabular-nums mt-1 text-2xl font-extrabold text-indigo-700">
            {alignmentStats.sectoralWithOp}
            <span className="text-sm font-semibold text-slate-400">
              /{alignmentStats.totalSectoralActions}
            </span>
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-500">
            Execuções (5W2H × OKR)
          </p>
          <p className="tabular-nums mt-1 text-2xl font-extrabold text-violet-700">
            {alignmentStats.count5w2h}{' '}
            <span className="text-xs font-bold text-slate-500">5W2H</span>
            {' · '}
            {alignmentStats.countOkr}{' '}
            <span className="text-xs font-bold text-violet-600">OKR</span>
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-500">
            Indicadores Setoriais + Op.
          </p>
          <p className="tabular-nums mt-1 text-2xl font-extrabold text-emerald-700">
            {alignmentStats.sectoralIndCount + alignmentStats.operationalIndCount}
            <span className="ml-1.5 text-xs font-medium text-slate-500">
              ({alignmentStats.sectoralIndCount} Set. / {alignmentStats.operationalIndCount} Op.)
            </span>
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setIeScope('dde')}
              className={`rounded-lg px-2.5 py-1.5 font-semibold cursor-pointer ${
                ieScope === 'dde'
                  ? 'bg-white text-[#0B1F3A] shadow-2xs'
                  : 'text-slate-600'
              }`}
            >
              DDE 2026–2027 ({TOTAL_DDE_2026_INITIATIVES_COUNT} IEs)
            </button>
            <button
              type="button"
              onClick={() => setIeScope('all')}
              className={`rounded-lg px-2.5 py-1.5 font-semibold cursor-pointer ${
                ieScope === 'all'
                  ? 'bg-[#0B1F3A] text-[#D9B052] shadow-2xs'
                  : 'text-slate-600'
              }`}
            >
              PEI Completo ({TOTAL_INITIATIVES_COUNT} IEs)
            </button>
          </div>

          <select
            aria-label="Filtrar Objetivo Estratégico no Alinhamento"
            value={selectedOeId}
            onChange={(e) => setSelectedOeId(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
          >
            <option value="all">Todos os 18 OEs</option>
            {STRATEGIC_OBJECTIVES.map((oe) => (
              <option key={oe.id} value={oe.id}>
                {oe.code} — {oe.title.slice(0, 52)}
              </option>
            ))}
          </select>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={onlyActive}
            onChange={(e) => setOnlyActive(e.target.checked)}
            className="h-4 w-4 rounded accent-[#0B1F3A]"
          />
          Mostrar apenas IEs com desdobramento ativo (desmarque para auditar lacunas)
        </label>
      </div>

      {/* 3-Tier Alignment Tree */}
      {alignmentTree.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Network className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-bold text-slate-800">
            Nenhum desdobramento encontrado com os filtros atuais
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Desmarque &ldquo;Apenas com desdobramento ativo&rdquo; para visualizar todas
            as iniciativas e lacunas de alinhamento.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {alignmentTree.map(({ oe, oeEval, ieNodes }) => (
            <section
              key={oe.id}
              className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs"
            >
              {/* LEVEL 1: Strategic Objective Header */}
              <div className="flex flex-col justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3.5 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#0B1F3A] px-2 py-0.5 text-[10px] font-extrabold text-[#D9B052]">
                      NÍVEL 1 • {oe.code}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {ieNodes.length} IE(s) exibida(s)
                    </span>
                  </div>
                  <h3 className="mt-1 text-sm font-bold text-slate-900">
                    {oe.title}
                  </h3>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-extrabold text-[#0B1F3A]">
                    Estratégico: {oeEval?.averageProgress ?? 0}%
                  </span>
                </div>
              </div>

              {/* Initiatives & Cascading Branches */}
              <div className="divide-y divide-slate-100 p-4 sm:p-5 space-y-4">
                {ieNodes.map((node) => (
                  <div
                    key={node.ie.code}
                    className="pt-4 first:pt-0 space-y-3"
                  >
                    {/* IE Pill Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-[#0B1F3A]/10 px-2 py-0.5 text-[11px] font-extrabold text-[#0B1F3A]">
                          {node.ie.code}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.2 text-[9px] font-bold ${
                            node.ie.inDde2026 !== false
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-sky-200 bg-sky-50 text-sky-800'
                          }`}
                        >
                          {node.ie.inDde2026 !== false
                            ? 'DDE 2026–2027'
                            : 'PEI Completo'}
                        </span>
                        <span className="text-xs font-bold text-slate-900">
                          {node.ie.description}
                        </span>
                      </div>
                      <span className="tabular-nums text-[11px] font-semibold text-slate-500">
                        Peso no OE: {node.weightPercent}%
                      </span>
                    </div>

                    {/* Gap state if no plans linked */}
                    {!node.hasUnfolding ? (
                      <div className="ml-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-amber-300 bg-amber-50/50 px-3.5 py-2.5 text-xs text-amber-900">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
                          Lacuna de alinhamento: nenhuma Ação Setorial ou Operacional
                          vinculada a esta IE ainda.
                        </span>
                        {onNavigateTab ? (
                          <button
                            type="button"
                            onClick={() => onNavigateTab('planos')}
                            className="rounded-lg bg-[#0B1F3A] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#102A4C] cursor-pointer"
                          >
                            Criar Plano Setorial
                          </button>
                        ) : null}
                      </div>
                    ) : null}

                    {/* LEVEL 2: Sectoral Plans linked to this IE */}
                    {node.linkedSectoral.map((sec) => {
                      const secUnit = getOrgUnit(sec.plan.unitId);
                      const secInds = sec.plan.planIndicators ?? [];
                      return (
                        <div
                          key={`${sec.plan.id}-${sec.assignment.id}`}
                          className="ml-2 space-y-2.5 border-l-2 border-sky-400 pl-4 sm:ml-4"
                        >
                          <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-3.5 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="rounded bg-sky-700 px-2 py-0.5 text-[10px] font-extrabold text-white">
                                  NÍVEL 2 • SETORIAL ({secUnit?.code})
                                </span>
                                <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-extrabold text-[#0B1F3A] ring-1 ring-sky-200">
                                  {sec.assignment.actionCode}
                                </span>
                                <span className="font-mono text-[10px] font-semibold text-slate-500">
                                  {sec.plan.docCode}
                                </span>
                              </div>
                              <span
                                className={`rounded-full border px-2 py-0.2 text-[10px] font-extrabold uppercase ${
                                  sec.assignment.executionMethod === 'okr'
                                    ? 'border-violet-200 bg-violet-50 text-violet-800'
                                    : 'border-indigo-200 bg-indigo-50 text-indigo-800'
                                }`}
                              >
                                {sec.assignment.executionMethod || '5w2h'}
                              </span>
                            </div>

                            <p className="text-xs font-bold text-slate-900">
                              {sec.assignment.actionTitle}
                            </p>

                            {/* Sectoral Indicators Pills */}
                            {secInds.length > 0 ? (
                              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-sky-900">
                                  <Gauge className="h-3 w-3" />
                                  Indicadores Setoriais:
                                </span>
                                {secInds.map((ind) => (
                                  <span
                                    key={ind.id}
                                    className="rounded-md border border-sky-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700"
                                  >
                                    <strong>{ind.code}</strong>: {ind.name} (
                                    <span className="tabular-nums font-extrabold text-sky-800">
                                      {evaluatePlanIndicatorProgress(ind)}%
                                    </span>
                                    )
                                  </span>
                                ))}
                              </div>
                            ) : null}

                            {/* Sectoral 5W2H / OKR Execution Cards */}
                            {sec.executions.length > 0 ? (
                              <div className="flex flex-wrap gap-2 pt-1">
                                {sec.executions.map((ex) => {
                                  const pct = evaluateActionPlanProgress(ex);
                                  const isOkr = ex.executionMethod === 'okr';
                                  return (
                                    <div
                                      key={ex.id}
                                      className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                                        isOkr
                                          ? 'border-violet-200 bg-violet-50 text-violet-900'
                                          : 'border-indigo-200 bg-white text-indigo-950'
                                      }`}
                                    >
                                      {isOkr ? (
                                        <Target className="h-3 w-3 text-violet-700" />
                                      ) : (
                                        <ClipboardList className="h-3 w-3 text-indigo-700" />
                                      )}
                                      <span className="font-mono font-bold">
                                        {ex.docCode}
                                      </span>
                                      <span className="uppercase">
                                        [{isOkr ? 'OKR' : '5W2H'}]
                                      </span>
                                      <span className="tabular-nums rounded bg-white/80 px-1.5 py-0.2 font-extrabold">
                                        {pct}%
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : null}
                          </div>

                          {/* LEVEL 3: Operational Plans cascading from this Sectoral Action */}
                          {sec.operationalChildren.length === 0 ? (
                            <div className="ml-4 flex items-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-[11px] text-slate-500">
                              <CornerDownRight className="h-3.5 w-3.5 text-slate-400" />
                              Nenhum Plano Operacional (OPM) vinculado a esta Ação
                              Setorial ainda.
                            </div>
                          ) : (
                            <div className="ml-3 space-y-2 border-l-2 border-indigo-400 pl-4 sm:ml-5">
                              {sec.operationalChildren.map((op) => {
                                const opUnit = getOrgUnit(op.plan.unitId);
                                const opInds = op.plan.planIndicators ?? [];
                                return (
                                  <div
                                    key={`${op.plan.id}-${op.assignment.id}`}
                                    className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3.5 space-y-2"
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="rounded bg-indigo-700 px-2 py-0.5 text-[10px] font-extrabold text-white">
                                          NÍVEL 3 • OPERACIONAL ({opUnit?.code})
                                        </span>
                                        <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-extrabold text-[#0B1F3A] ring-1 ring-indigo-200">
                                          {op.assignment.actionCode}
                                        </span>
                                        <span className="font-mono text-[10px] font-semibold text-slate-500">
                                          {op.plan.docCode}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-1.5">
                                        <span
                                          className={`rounded-full border px-2 py-0.2 text-[10px] font-extrabold uppercase ${
                                            op.assignment.executionMethod === 'okr'
                                              ? 'border-violet-200 bg-violet-50 text-violet-800'
                                              : 'border-indigo-200 bg-white text-indigo-800'
                                          }`}
                                        >
                                          {op.assignment.executionMethod || '5w2h'}
                                        </span>
                                        {op.homologatedEvidences > 0 ? (
                                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.2 text-[10px] font-bold text-emerald-800">
                                            <FileBadge2 className="h-3 w-3" />
                                            {op.homologatedEvidences} evid. homolog.
                                          </span>
                                        ) : null}
                                      </div>
                                    </div>

                                    <p className="text-xs font-bold text-slate-900">
                                      {op.assignment.actionTitle}
                                    </p>

                                    {/* Operational Indicators Pills */}
                                    {opInds.length > 0 ? (
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-indigo-900">
                                          <Gauge className="h-3 w-3" />
                                          Indicadores Operacionais:
                                        </span>
                                        {opInds.map((ind) => (
                                          <span
                                            key={ind.id}
                                            className="rounded-md border border-indigo-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700"
                                          >
                                            <strong>{ind.code}</strong>: {ind.name} (
                                            <span className="tabular-nums font-extrabold text-indigo-800">
                                              {evaluatePlanIndicatorProgress(ind)}%
                                            </span>
                                            )
                                          </span>
                                        ))}
                                      </div>
                                    ) : null}

                                    {/* Operational 5W2H / OKR Executions */}
                                    {op.executions.length > 0 ? (
                                      <div className="flex flex-wrap gap-2 pt-1">
                                        {op.executions.map((ex) => {
                                          const pct =
                                            evaluateActionPlanProgress(ex);
                                          const isOkr =
                                            ex.executionMethod === 'okr';
                                          return (
                                            <div
                                              key={ex.id}
                                              className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                                                isOkr
                                                  ? 'border-violet-300 bg-violet-50 text-violet-900'
                                                  : 'border-emerald-200 bg-white text-emerald-950'
                                              }`}
                                            >
                                              {isOkr ? (
                                                <Target className="h-3 w-3 text-violet-700" />
                                              ) : (
                                                <ClipboardList className="h-3 w-3 text-emerald-700" />
                                              )}
                                              <span className="font-mono font-bold">
                                                {ex.docCode}
                                              </span>
                                              <span className="uppercase">
                                                [{isOkr ? 'OKR' : '5W2H'}]
                                              </span>
                                              <span className="tabular-nums rounded bg-slate-100 px-1.5 py-0.2 font-extrabold text-[#0B1F3A]">
                                                {pct}%
                                              </span>
                                              <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                                            </div>
                                          );
                                        })}
                                      </div>
                                    ) : (
                                      <p className="text-[11px] italic text-slate-500">
                                        Aguardando criação de 5W2H ou OKR na aba Execução 5W2H / OKR.
                                      </p>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Direct Operational Plans (if any without parent Sectoral Action) */}
                    {node.directOps.map((op) => {
                      const opUnit = getOrgUnit(op.plan.unitId);
                      return (
                        <div
                          key={`${op.plan.id}-${op.assignment.id}`}
                          className="ml-4 rounded-xl border border-indigo-200 bg-indigo-50/40 p-3 text-xs"
                        >
                          <span className="rounded bg-indigo-700 px-2 py-0.5 text-[10px] font-extrabold text-white">
                            OPERACIONAL DIRETO ({opUnit?.code})
                          </span>
                          <span className="ml-2 font-bold text-slate-900">
                            {op.assignment.actionCode} — {op.assignment.actionTitle}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
