'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Download,
  FileText,
  Loader2,
  Minus,
} from 'lucide-react';
import { useStrategicData } from '@/components/providers/StrategicDataProvider';
import {
  buildPeriodicReport,
  evaluateActionPlanProgress,
  type PeriodicCadence,
} from '@/lib/domain/calculations';
import { getOrgUnit, PDCL_META } from '@/lib/domain/org-hierarchy';
import {
  INDICATOR_MAP,
  OBJECTIVE_MAP,
  PEI_IDENTITY,
  PERSPECTIVE_META,
  STRATEGIC_OBJECTIVES,
  TOTAL_DDE_2026_INITIATIVES_COUNT,
  TOTAL_INITIATIVES_COUNT,
} from '@/lib/domain/portaria-002-2025';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { downloadOfficialPdf } from '@/lib/pdf/download-pdf';

export function RelatoriosView() {
  const {
    state,
    activeCycle,
    activePeriods,
    activeUser,
    activeUserUnit,
    activeConfigs,
    objectiveEvaluations,
    cycleTacticalPlans,
    cycleActionPlans,
    cycleEvidenceReports,
    isHydrated,
  } = useStrategicData();

  const [cadence, setCadence] = useState<PeriodicCadence>('quadrimestral');
  const [currentPeriod, setCurrentPeriod] = useState(
    activePeriods[2]?.code || activePeriods[0]?.code || '2026-Q3'
  );
  const [previousPeriod, setPreviousPeriod] = useState(
    activePeriods[1]?.code || activePeriods[0]?.code || '2026-Q2'
  );
  const [busyDoc, setBusyDoc] = useState<string | null>(null);

  const report = useMemo(
    () =>
      buildPeriodicReport(
        state,
        activeCycle.id,
        cadence,
        currentPeriod,
        previousPeriod
      ),
    [state, activeCycle.id, cadence, currentPeriod, previousPeriod]
  );

  const handleExportPeriodicPdf = async () => {
    setBusyDoc('periodic');
    try {
      await downloadOfficialPdf({
        docKind: 'relatorio_parcial',
        docCode: `PMMS-REL-${cadence.toUpperCase()}-${currentPeriod}`,
        docTypeLabel: `${report.cadenceLabel.toUpperCase()} — ${report.levelLabel.toUpperCase()}`,
        title: `${report.cadenceLabel} (${report.currentPeriodLabel} vs. ${report.previousPeriodLabel})`,
        unitHeader: activeUserUnit.headerTitle,
        cycleName: activeCycle.name,
        statusLabel: `Índice Consolidado: ${report.overallCurrent}% (Variação: ${
          report.overallDelta >= 0 ? '+' : ''
        }${report.overallDelta} p.p.)`,
        metadata: [
          { label: 'Cadência / Nível', value: `${report.cadenceLabel} — ${report.levelLabel}` },
          { label: 'Período Atual vs. Anterior', value: `${report.currentPeriodLabel} × ${report.previousPeriodLabel}` },
          { label: 'Índice Consolidado', value: `${report.overallCurrent}% (Anterior: ${report.overallPrevious}%)` },
          { label: 'Emitido por', value: `${activeUser.rankAndName} (${activeUserUnit.code})` },
        ],
        sections: [
          {
            heading: 'Quadro Comparativo por Objetivo Estratégico (OE 1 a OE 18)',
            table: {
              headers: ['OE', 'Objetivo Estratégico', 'Anterior', 'Atual', 'Var.', 'Metas', 'Evid. Homol.'],
              colWidths: [8, 44, 10, 10, 8, 10, 10],
              rows: report.rows.map((r) => [
                r.objectiveCode,
                r.objectiveTitle,
                `${r.previousProgress}%`,
                `${r.currentProgress}%`,
                `${r.deltaProgress >= 0 ? '+' : ''}${r.deltaProgress}`,
                `${r.achievedCount}/${r.totalCount}`,
                String(r.homologatedEvidencesCount),
              ]),
            },
          },
        ],
        filename: `PMMS_${report.cadence}_Relatorio_${currentPeriod}.pdf`,
      });
    } finally {
      setBusyDoc(null);
    }
  };

  const handleExportCatalogDoc = async (docNum: 1 | 2 | 3 | 4 | 5 | 6 | 7) => {
    setBusyDoc(`doc-${docNum}`);
    try {
      if (docNum === 1) {
        await downloadOfficialPdf({
          docKind: 'mapa_estrategico',
          docCode: `PMMS-DOC1-MAPA-${activeCycle.id}`,
          docTypeLabel: 'DOCUMENTO 1 — MAPA ESTRATÉGICO INSTITUCIONAL',
          title: `Mapa Estratégico Consolidado — ${activeCycle.name}`,
          unitHeader: activeUserUnit.headerTitle,
          cycleName: activeCycle.name,
          statusLabel: 'VIGENTE',
          metadata: [
            { label: 'Ciclo', value: activeCycle.name },
            { label: 'Referência Normativa', value: activeCycle.normativeRef },
          ],
          sections: [
            {
              heading: `Identidade Organizacional — ${PEI_IDENTITY.edition}`,
              paragraphs: [
                `Missão: ${PEI_IDENTITY.mission}`,
                `Propósito: ${PEI_IDENTITY.purpose}`,
                `Visão de Futuro: ${PEI_IDENTITY.vision}`,
              ],
            },
            {
              heading: 'Objetivos Estratégicos por Perspectiva BSC',
              table: {
                headers: ['OE', 'Perspectiva', 'Objetivo Estratégico', 'Titular', 'Progresso'],
                colWidths: [9, 18, 47, 14, 12],
                rows: objectiveEvaluations.map((o) => [
                  o.objective.code,
                  PERSPECTIVE_META[o.objective.perspective].shortLabel,
                  o.objective.title,
                  getOrgUnit(state.objectiveGovernance?.[o.objective.id]?.ownerUnitId)?.code || 'DPE',
                  `${o.averageProgress}%`,
                ]),
              },
            },
          ],
          filename: `PMMS_Doc1_Mapa_Estrategico_${activeCycle.id}.pdf`,
        });
      } else if (docNum === 2) {
        await downloadOfficialPdf({
          docKind: 'ficha_tecnica',
          docCode: `PMMS-DOC2-PEI-${activeCycle.id}`,
          docTypeLabel: 'DOCUMENTO 2 — CADASTRO ESTRUTURAL DO PEI (OEs, IEs E PESOS)',
          title: `Carteira Oficial de 18 OEs e ${TOTAL_INITIATIVES_COUNT} IEs (${TOTAL_DDE_2026_INITIATIVES_COUNT} no DDE 2026–2027) — ${activeCycle.name}`,
          unitHeader: activeUserUnit.headerTitle,
          cycleName: activeCycle.name,
          metadata: [
            { label: 'Total de OEs / IEs', value: `18 Objetivos Estratégicos / ${TOTAL_INITIATIVES_COUNT} IEs no PEI (${TOTAL_DDE_2026_INITIATIVES_COUNT} priorizadas no DDE)` },
            { label: 'Ciclos de Gestão', value: '4 Ciclos Anuais (100% no quadriênio)' },
          ],
          sections: [
            {
              heading: 'Desdobramento de OEs em Iniciativas Estratégicas (Pesos %)',
              table: {
                headers: ['OE / Titular', 'IE', 'Iniciativa Estratégica', 'Recorte', 'Peso %'],
                colWidths: [14, 12, 48, 16, 10],
                rows: STRATEGIC_OBJECTIVES.flatMap((oe) => {
                  const ownerCode =
                    getOrgUnit(state.objectiveGovernance?.[oe.id]?.ownerUnitId)
                      ?.code || 'DPE';
                  return oe.initiatives.map((ie) => {
                    const cfg = state.initiativeConfigs?.[ie.code];
                    return [
                      `${oe.code} (${ownerCode})`,
                      ie.code,
                      ie.description,
                      ie.inDde2026 !== false ? 'DDE 2026-2027' : 'PEI Completo',
                      `${cfg?.weightPercent ?? 0}%`,
                    ];
                  });
                }),
              },
            },
          ],
          filename: `PMMS_Doc2_Cadastro_PEI_${activeCycle.id}.pdf`,
        });
      } else if (docNum === 3) {
        await downloadOfficialPdf({
          docKind: 'ficha_tecnica',
          docCode: `PMMS-DOC3-FICHAS-${activeCycle.id}`,
          docTypeLabel: 'DOCUMENTO 3 — CADERNO DE FICHAS TÉCNICAS PDCL (35 INDICADORES)',
          title: `Fichas Técnicas Padronizadas dos 35 Indicadores — ${activeCycle.name}`,
          unitHeader: activeUserUnit.headerTitle,
          cycleName: activeCycle.name,
          metadata: [
            { label: 'Total de Indicadores', value: '35 Indicadores categorizados no ciclo PDCL' },
            { label: 'Regras de Apuração', value: 'Regra A (Fases 5W2H) e Regra B (Variáveis Numéricas)' },
          ],
          sections: [
            {
              heading: 'Catálogo de Fichas Técnicas PDCL',
              table: {
                headers: ['Código', 'Indicador', 'PDCL', 'Regra', 'Meta Oficial'],
                colWidths: [11, 37, 13, 14, 25],
                rows: STRATEGIC_OBJECTIVES.flatMap((oe) =>
                  oe.indicators.map((ind) => {
                    const cfg = activeConfigs[ind.id];
                    return [
                      ind.code,
                      ind.name,
                      cfg ? PDCL_META[cfg.pdclCategory].label : 'Resultado',
                      cfg?.calculationMode === 'regra_a_fases'
                        ? 'Regra A (Fases)'
                        : 'Regra B (Numérica)',
                      ind.metaLabel,
                    ];
                  })
                ),
              },
            },
          ],
          filename: `PMMS_Doc3_Fichas_Tecnicas_PDCL_${activeCycle.id}.pdf`,
        });
      } else if (docNum === 4 || docNum === 5) {
        const targetKind = docNum === 4 ? 'setorial' : 'operacional';
        const plans = cycleTacticalPlans.filter((p) => p.kind === targetKind);
        await downloadOfficialPdf({
          docKind: docNum === 4 ? 'plano_setorial' : 'plano_operacional',
          docCode: `PMMS-DOC${docNum}-CONSOLIDADO-${activeCycle.id}`,
          docTypeLabel:
            docNum === 4
              ? 'DOCUMENTO 4 — CONSOLIDADO DE PLANOS SETORIAIS'
              : 'DOCUMENTO 5 — CONSOLIDADO DE PLANOS OPERACIONAIS',
          title: `${
            docNum === 4 ? 'Planos Setoriais' : 'Planos Operacionais'
          } — ${activeCycle.name}`,
          unitHeader: activeUserUnit.headerTitle,
          cycleName: activeCycle.name,
          metadata: [
            { label: 'Total de Planos', value: String(plans.length) },
            { label: 'Homologados pela DPE', value: String(plans.filter((p) => p.status === 'homologado').length) },
          ],
          sections: [
            {
              heading: 'Relação de Planos Cadastrados (Rol Taxativo)',
              table: {
                headers: ['Código', 'Unidade', 'Título', 'IEs', 'Situação'],
                colWidths: [18, 14, 42, 8, 18],
                rows:
                  plans.length > 0
                    ? plans.map((p) => [
                        p.docCode,
                        getOrgUnit(p.unitId)?.code || p.unitId,
                        p.title,
                        String(p.assignments.length),
                        p.status.toUpperCase(),
                      ])
                    : [['-', '-', 'Nenhum plano cadastrado nesta categoria.', '0', '-']],
              },
            },
          ],
          filename: `PMMS_Doc${docNum}_Planos_${targetKind}_${activeCycle.id}.pdf`,
        });
      } else if (docNum === 6) {
        await downloadOfficialPdf({
          docKind: 'plano_acao_5w2h',
          docCode: `PMMS-DOC6-EXEC-${activeCycle.id}`,
          docTypeLabel: 'DOCUMENTO 6 — CONSOLIDADO DE EXECUÇÃO (5W2H FASEADO E OKR)',
          title: `Carteira de Planos de Ação 5W2H e OKRs — ${activeCycle.name}`,
          unitHeader: activeUserUnit.headerTitle,
          cycleName: activeCycle.name,
          metadata: [
            { label: 'Total de Execuções', value: String(cycleActionPlans.length) },
            {
              label: 'Metodologias',
              value: `${cycleActionPlans.filter((a) => (a.executionMethod || '5w2h') === '5w2h').length} em 5W2H • ${cycleActionPlans.filter((a) => a.executionMethod === 'okr').length} em OKR`,
            },
          ],
          sections: [
            {
              heading: 'Planos de Execução (5W2H Faseado e OKR)',
              table: {
                headers: ['Código', 'Método / IE', 'Ação / Objetivo (O)', 'Unidade', 'Avanço', 'Situação'],
                colWidths: [17, 15, 34, 11, 10, 13],
                rows:
                  cycleActionPlans.length > 0
                    ? cycleActionPlans.map((ap) => [
                        ap.docCode,
                        `${(ap.executionMethod || '5w2h').toUpperCase()}\n${ap.ieCode}`,
                        ap.executionMethod === 'okr'
                          ? ap.okrObjective || ap.what
                          : ap.what,
                        getOrgUnit(ap.unitId)?.code || ap.unitId,
                        `${evaluateActionPlanProgress(ap)}%`,
                        ap.status.replaceAll('_', ' ').toUpperCase(),
                      ])
                    : [['-', '-', 'Nenhum plano 5W2H ou OKR cadastrado.', '-', '0%', '-']],
              },
            },
          ],
          filename: `PMMS_Doc6_Planos_5W2H_OKR_${activeCycle.id}.pdf`,
        });
      } else {
        await downloadOfficialPdf({
          docKind: 'relatorio_evidencias',
          docCode: `PMMS-DOC7-EVIDENCIAS-${activeCycle.id}`,
          docTypeLabel: 'DOCUMENTO 7 — CONSOLIDADO DE RELATÓRIOS DE EVIDÊNCIAS',
          title: `Acervo de Evidências Materiais e Dupla Validação — ${activeCycle.name}`,
          unitHeader: activeUserUnit.headerTitle,
          cycleName: activeCycle.name,
          metadata: [
            { label: 'Total de Evidências', value: String(cycleEvidenceReports.length) },
            { label: 'Homologadas (Nível 2 DPE)', value: String(cycleEvidenceReports.filter((e) => e.status === 'homologado').length) },
          ],
          sections: [
            {
              heading: 'Relatórios de Evidências Materiais',
              table: {
                headers: ['Código', 'IE / Período', 'Entregável Material', 'Status N1/N2', 'Auditoria PM-2'],
                colWidths: [16, 15, 36, 17, 16],
                rows:
                  cycleEvidenceReports.length > 0
                    ? cycleEvidenceReports.map((ev) => [
                        ev.docCode,
                        `${ev.ieCode}\n${ev.period}`,
                        `${ev.materialType}: ${ev.materialReference}`,
                        ev.status.replaceAll('_', ' ').toUpperCase(),
                        ev.pm2AuditOpinion ? 'Auditado PM-2' : 'Pendente',
                      ])
                    : [['-', '-', 'Nenhuma evidência registrada.', '-', '-']],
              },
            },
          ],
          filename: `PMMS_Doc7_Relatorios_Evidencias_${activeCycle.id}.pdf`,
        });
      }
    } finally {
      setBusyDoc(null);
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

  const sevenDocs = [
    {
      num: 1 as const,
      title: 'Doc 1 — Mapa Estratégico',
      desc: 'Visão consolidada BSC dos 18 OEs e unidades titulares.',
      count: `${objectiveEvaluations.length} OEs`,
    },
    {
      num: 2 as const,
      title: 'Doc 2 — Cadastro PEI (OEs + IEs)',
      desc: `Carteira oficial com titularidade e pesos % das ${TOTAL_INITIATIVES_COUNT} IEs (${TOTAL_DDE_2026_INITIATIVES_COUNT} DDE).`,
      count: `18 OEs / ${TOTAL_INITIATIVES_COUNT} IEs`,
    },
    {
      num: 3 as const,
      title: 'Doc 3 — Fichas Técnicas PDCL',
      desc: '35 fichas com categoria PDCL, Regra A/B e metas.',
      count: '35 Fichas',
    },
    {
      num: 4 as const,
      title: 'Doc 4 — Planos Setoriais',
      desc: 'Planos das Diretorias e Comandos de Policiamento.',
      count: `${cycleTacticalPlans.filter((p) => p.kind === 'setorial').length} planos`,
    },
    {
      num: 5 as const,
      title: 'Doc 5 — Planos Operacionais',
      desc: 'Planos das Unidades Operacionais (OPMs).',
      count: `${cycleTacticalPlans.filter((p) => p.kind === 'operacional').length} planos`,
    },
    {
      num: 6 as const,
      title: 'Doc 6 — Execução 5W2H / OKR',
      desc: 'Planos faseados 5W2H (Regra A) e OKRs com Key Results.',
      count: `${cycleActionPlans.length} execuções`,
    },
    {
      num: 7 as const,
      title: 'Doc 7 — Relatórios de Evidências',
      desc: 'Lastro material BCG/DOE e trilha de dupla validação.',
      count: `${cycleEvidenceReports.length} relatórios`,
    },
  ];

  // Keep map references used
  void INDICATOR_MAP;
  void OBJECTIVE_MAP;

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:p-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-[#0B1F3A] px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-[#D9B052]">
              RELATÓRIOS &amp; DOCUMENTOS OFICIAIS
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-[#0B1F3A]">
              {activeCycle.name}
            </span>
          </div>
          <h1 className="mt-2 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Relatórios Parciais Automáticos e Exportação PDF Oficial
          </h1>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Emita relatórios comparativos por cadência organizacional e os 7
            documentos estruturados do SisGEGov/PMMS em PDF oficial diagramado.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <BarChart3 className="h-3.5 w-3.5 text-[#0B1F3A]" />
          Voltar ao Dashboard
        </Link>
      </header>

      {/* BLOCO A — 7 DOCUMENTOS ESTRUTURADOS EM PDF OFICIAL */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-4">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-[#C89B3C]" />
          <h2 className="text-base font-bold text-slate-900">
            Central de Exportação PDF Oficial — Os 7 Documentos Estruturados
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {sevenDocs.map((doc) => (
            <div
              key={doc.num}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded bg-[#0B1F3A] px-2 py-0.5 text-[10px] font-extrabold text-[#D9B052]">
                    DOC {doc.num}
                  </span>
                  <span className="tabular-nums text-[11px] font-bold text-slate-500">
                    {doc.count}
                  </span>
                </div>
                <p className="mt-2 text-xs font-bold text-slate-900">
                  {doc.title}
                </p>
                <p className="mt-1 text-[11px] text-slate-600">{doc.desc}</p>
              </div>
              <button
                type="button"
                disabled={busyDoc !== null}
                onClick={() => handleExportCatalogDoc(doc.num)}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#0B1F3A] transition hover:bg-[#0B1F3A] hover:text-white disabled:opacity-60 cursor-pointer"
              >
                {busyDoc === `doc-${doc.num}` ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                Emitir PDF Oficial
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* BLOCO B — RELATÓRIOS PARCIAIS PERIÓDICOS COMPARATIVOS */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="border-b border-slate-200 bg-slate-50/70 p-5 space-y-4">
          <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Relatórios Parciais Automáticos (Comparativo entre Períodos)
              </h2>
              <p className="text-xs text-slate-500">
                {report.levelLabel} — Comparando{' '}
                <strong>{report.currentPeriodLabel}</strong> frente a{' '}
                <strong>{report.previousPeriodLabel}</strong>.
              </p>
            </div>
            <button
              type="button"
              disabled={busyDoc !== null}
              onClick={handleExportPeriodicPdf}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#0B1F3A] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#102A4C] disabled:opacity-60 cursor-pointer"
            >
              {busyDoc === 'periodic' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4 text-[#D9B052]" />
              )}
              Exportar Relatório Parcial (PDF Oficial)
            </button>
          </div>

          {/* Controls */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500">
                Cadência / Nível Organizacional
              </label>
              <select
                value={cadence}
                onChange={(e) => setCadence(e.target.value as PeriodicCadence)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
              >
                <option value="quadrimestral">Estratégico — Quadrimestral (4 meses)</option>
                <option value="trimestral">Setorial — Trimestral (3 meses)</option>
                <option value="bimestral">Setorial — Bimestral (2 meses)</option>
                <option value="mensal">Operacional — Mensal (mês × mês anterior)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500">
                Período Atual de Fechamento
              </label>
              <select
                value={currentPeriod}
                onChange={(e) => setCurrentPeriod(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
              >
                {activePeriods.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500">
                Período Anterior (Referencial)
              </label>
              <select
                value={previousPeriod}
                onChange={(e) => setPreviousPeriod(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
              >
                {activePeriods.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Comparative KPI Strip */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <span className="text-[11px] font-semibold text-slate-500">
                Índice no Período Anterior
              </span>
              <p className="tabular-nums mt-1 text-2xl font-extrabold text-slate-700">
                {report.overallPrevious}%
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <span className="text-[11px] font-semibold text-slate-500">
                Índice no Período Atual
              </span>
              <p className="tabular-nums mt-1 text-2xl font-extrabold text-[#0B1F3A]">
                {report.overallCurrent}%
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <span className="text-[11px] font-semibold text-slate-500">
                Variação Comparativa (Δ)
              </span>
              <p
                className={`tabular-nums mt-1 flex items-center gap-1 text-2xl font-extrabold ${
                  report.overallDelta > 0
                    ? 'text-emerald-700'
                    : report.overallDelta < 0
                    ? 'text-rose-600'
                    : 'text-slate-600'
                }`}
              >
                {report.overallDelta > 0 ? (
                  <ArrowUpRight className="h-5 w-5" />
                ) : report.overallDelta < 0 ? (
                  <ArrowDownRight className="h-5 w-5" />
                ) : (
                  <Minus className="h-5 w-5" />
                )}
                {report.overallDelta >= 0 ? '+' : ''}
                {report.overallDelta} p.p.
              </p>
            </div>
          </div>
        </div>

        {/* Comparative Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3">OE / Objetivo</th>
                <th className="px-3 py-3">Eixo</th>
                <th className="px-3 py-3 text-right">Anterior</th>
                <th className="px-3 py-3 text-right">Atual</th>
                <th className="px-3 py-3 text-right">Variação</th>
                <th className="px-3 py-3 text-center">Evid. Homol.</th>
                <th className="px-3 py-3 text-right">Situação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.rows.map((r) => (
                <tr key={r.objectiveCode} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <span className="mr-1.5 rounded bg-[#0B1F3A] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {r.objectiveCode}
                    </span>
                    <span className="font-medium text-slate-800">
                      {r.objectiveTitle}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-slate-600">
                    {r.perspectiveLabel}
                  </td>
                  <td className="tabular-nums px-3 py-3 text-right font-semibold text-slate-500">
                    {r.previousProgress}%
                  </td>
                  <td className="tabular-nums px-3 py-3 text-right font-extrabold text-[#0B1F3A]">
                    {r.currentProgress}%
                  </td>
                  <td className="tabular-nums px-3 py-3 text-right font-bold">
                    <span
                      className={
                        r.deltaProgress > 0
                          ? 'text-emerald-700'
                          : r.deltaProgress < 0
                          ? 'text-rose-600'
                          : 'text-slate-400'
                      }
                    >
                      {r.deltaProgress >= 0 ? '+' : ''}
                      {r.deltaProgress} p.p.
                    </span>
                  </td>
                  <td className="tabular-nums px-3 py-3 text-center font-bold text-slate-700">
                    {r.homologatedEvidencesCount}
                  </td>
                  <td className="px-3 py-3 text-right">
                    <StatusBadge status={r.status} compact />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
