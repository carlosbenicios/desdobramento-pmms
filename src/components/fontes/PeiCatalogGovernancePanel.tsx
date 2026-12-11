'use client';

import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Network,
  Scale,
} from 'lucide-react';
import { useStrategicData } from '@/components/providers/StrategicDataProvider';
import {
  getOrgUnit,
  ORGANOGRAM_GROUP_META,
  PDCL_META,
  PMMS_ORG_UNITS,
} from '@/lib/domain/org-hierarchy';
import {
  STRATEGIC_OBJECTIVES,
  TOTAL_DDE_2026_INITIATIVES_COUNT,
  TOTAL_INITIATIVES_COUNT,
} from '@/lib/domain/portaria-002-2025';
import type {
  CalculationMode,
  MeasurementNature,
  PdclCategory,
} from '@/lib/domain/types';
import { downloadOfficialPdf } from '@/lib/pdf/download-pdf';

export function PeiCatalogGovernancePanel() {
  const {
    state,
    activeCycle,
    activeUser,
    activeUserUnit,
    activeConfigs,
    updateObjectiveGovernance,
    updateInitiativeConfig,
    updateIndicatorConfig,
  } = useStrategicData();

  const [selectedOeId, setSelectedOeId] = useState('OE-01');
  const [ieScope, setIeScope] = useState<'dde' | 'all'>('dde');
  const [showOrgTree, setShowOrgTree] = useState(false);
  const [pdfBusyId, setPdfBusyId] = useState<string | null>(null);

  const canEditStructure =
    activeUser.role === 'dpe_admin' || activeUser.role === 'pm2_auditor';

  const selectedOe =
    STRATEGIC_OBJECTIVES.find((o) => o.id === selectedOeId) ??
    STRATEGIC_OBJECTIVES[0];
  const oeGov = state.objectiveGovernance?.[selectedOe.id] ?? {
    objectiveId: selectedOe.id,
    ownerUnitId: 'DPE',
    cycleTargets: { ciclo1: 25, ciclo2: 50, ciclo3: 75, ciclo4: 100 },
  };

  const totalIeWeight = selectedOe.initiatives.reduce(
    (sum, ie) => sum + (state.initiativeConfigs?.[ie.code]?.weightPercent ?? 0),
    0
  );

  const handleExportFichaPdf = async (indicatorId: string) => {
    const ind = selectedOe.indicators.find((i) => i.id === indicatorId);
    const cfg = activeConfigs[indicatorId];
    if (!ind || !cfg) return;
    setPdfBusyId(indicatorId);
    try {
      const pdcl = PDCL_META[cfg.pdclCategory];
      const ownerUnit = getOrgUnit(oeGov.ownerUnitId);
      await downloadOfficialPdf({
        docKind: 'ficha_tecnica',
        docCode: `PMMS-FT-${activeCycle.id}-${ind.id}`,
        docTypeLabel: 'FICHA TÉCNICA DO INDICADOR (PDCL)',
        title: `${ind.code} — ${ind.name}`,
        unitHeader: activeUserUnit.headerTitle,
        cycleName: activeCycle.name,
        statusLabel: 'PARAMETRIZADO NO SISGEGOV/PMMS',
        metadata: [
          { label: 'Objetivo Estratégico (OE)', value: `${selectedOe.code} — ${selectedOe.title}` },
          { label: 'Unidade Gestora Titular', value: ownerUnit ? `${ownerUnit.code} — ${ownerUnit.name}` : oeGov.ownerUnitId },
          { label: 'Iniciativa Vinculada (IE)', value: cfg.linkedIeCode || selectedOe.initiatives[0]?.code || '-' },
          { label: 'Categoria PDCL / Princípio', value: `${pdcl.pdclStep} • ${pdcl.label} (${pdcl.principle})` },
          { label: 'Regra de Apuração', value: cfg.calculationMode === 'regra_a_fases' ? 'Regra A — Execução Faseada (Entregáveis 5W2H)' : 'Regra B — Variáveis Numéricas (Fórmula Automática)' },
          { label: 'Natureza / Periodicidade', value: `${cfg.nature === 'patamar' ? 'Manutenção / Patamar' : 'Cumulativa / Incremental'} • ${cfg.frequency}` },
          { label: 'Setor Responsável Coleta', value: cfg.responsibleUnit },
          { label: 'Base / Fonte Oficial', value: cfg.futureSourceNotes || 'Inserção Manual (A homologar na Fase 2)' },
        ],
        sections: [
          {
            heading: 'Fórmula de Cálculo, Meta e Linha de Base',
            paragraphs: [
              `Meta Oficial: ${ind.metaLabel}`,
              `Fórmula: ${cfg.formulaDescription || ind.metaLabel}`,
              `Unidade de Medida: ${ind.unit} | Ano-Base: ${cfg.baselineYear}${cfg.baselineValue !== undefined ? ` | Linha de Base: ${cfg.baselineValue}` : ''}`,
            ],
          },
          {
            heading: 'Distribuição de Metas nos 4 Ciclos Anuais de Gestão (Quadriênio = 100%)',
            table: {
              headers: ['Ciclo 1 (Ano 1)', 'Ciclo 2 (Ano 2)', 'Ciclo 3 (Ano 3)', 'Ciclo 4 (Ano 4)'],
              rows: [
                [
                  `${cfg.annualTargets.ciclo1}%`,
                  `${cfg.annualTargets.ciclo2}%`,
                  `${cfg.annualTargets.ciclo3}%`,
                  `${cfg.annualTargets.ciclo4}%`,
                ],
              ],
            },
          },
        ],
        filename: `PMMS_Doc3_Ficha_Tecnica_${ind.id}.pdf`,
      });
    } finally {
      setPdfBusyId(null);
    }
  };

  const direcaoUnits = PMMS_ORG_UNITS.filter(
    (u) => u.organogramGroup === 'direcao'
  );
  const diretoriaUnits = PMMS_ORG_UNITS.filter(
    (u) => u.organogramGroup === 'direcao_setorial'
  );
  const apoioUnits = PMMS_ORG_UNITS.filter(
    (u) => u.organogramGroup === 'apoio'
  );
  const grandesComandos = PMMS_ORG_UNITS.filter((u) => u.isGrandeComando);
  const ensinoUnits = PMMS_ORG_UNITS.filter(
    (u) => u.id === 'APM' || u.parentId === 'APM'
  );

  return (
    <div className="space-y-6">
      {/* Cadastro Estrutural do PEI: Titularidade OE, Pesos IEs e Fichas Técnicas PDCL */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-5 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Scale className="h-4 w-4 text-[#C89B3C]" />
              <h2 className="text-base font-bold text-slate-900">
                Titularidade do OE, Pesos das IEs (100%) e Fichas Técnicas PDCL
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Parametrize a <strong>Unidade Gestora Titular (&ldquo;Dona do OE&rdquo;)</strong>, metas dos{' '}
              <strong>4 Ciclos Anuais</strong>, <strong>peso (%) por IE</strong> e a{' '}
              <strong>Ficha Técnica PDCL</strong> (Regra A: Fases 5W2H ou Regra B: Variáveis Numéricas).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Selecionar Objetivo Estratégico"
              value={selectedOeId}
              onChange={(e) => setSelectedOeId(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#0B1F3A] focus:border-[#0B1F3A] focus:outline-none"
            >
              {STRATEGIC_OBJECTIVES.map((oe) => (
                <option key={oe.id} value={oe.id}>
                  {oe.code} — {oe.title.slice(0, 58)}...
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowOrgTree((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 cursor-pointer"
            >
              <Network className="h-3.5 w-3.5 text-[#0B1F3A]" />
              {showOrgTree
                ? 'Ocultar Organograma'
                : `Organograma PMMS (${PMMS_ORG_UNITS.length})`}
            </button>
          </div>
        </div>

        {/* Organograma Oficial PMMS — Lei Complementar nº 190/2014 */}
        {showOrgTree ? (
          <div className="border-b border-slate-200 bg-slate-50/70 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                <Building2 className="h-3.5 w-3.5 text-[#C89B3C]" />
                Organograma Oficial da PMMS — Lei Complementar nº 190/2014 ({PMMS_ORG_UNITS.length} unidades)
              </p>
              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                {(
                  ['direcao', 'direcao_setorial', 'apoio', 'execucao'] as const
                ).map((g) => (
                  <span
                    key={g}
                    className={`rounded-md px-2 py-0.5 ${ORGANOGRAM_GROUP_META[g].badgeClass}`}
                  >
                    {ORGANOGRAM_GROUP_META[g].label}
                  </span>
                ))}
              </div>
            </div>

            {/* 3-column Top Row: Direção, Direção Setorial (12 Diretorias), Apoio */}
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
              {/* Órgãos de Direção */}
              <div
                className={`rounded-xl border p-3.5 ${ORGANOGRAM_GROUP_META.direcao.panelClass}`}
              >
                <span
                  className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-extrabold ${ORGANOGRAM_GROUP_META.direcao.badgeClass}`}
                >
                  {ORGANOGRAM_GROUP_META.direcao.label} ({direcaoUnits.length})
                </span>
                <ul className="mt-2.5 space-y-1 text-[11px]">
                  {direcaoUnits.map((u) => {
                    const parent = u.parentId ? getOrgUnit(u.parentId) : null;
                    return (
                      <li
                        key={u.id}
                        className="flex items-start justify-between gap-1 rounded-md bg-white/80 px-2 py-1"
                      >
                        <span className="font-semibold text-slate-800">
                          {u.code}{' '}
                          <span className="font-normal text-slate-500">
                            — {u.name}
                          </span>
                        </span>
                        {parent ? (
                          <span className="shrink-0 rounded bg-sky-100 px-1.5 py-0.2 text-[9px] font-bold text-sky-900">
                            ↳ {parent.code}
                          </span>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Órgãos de Direção Setorial (12 Diretorias) */}
              <div
                className={`rounded-xl border p-3.5 ${ORGANOGRAM_GROUP_META.direcao_setorial.panelClass}`}
              >
                <span
                  className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-extrabold ${ORGANOGRAM_GROUP_META.direcao_setorial.badgeClass}`}
                >
                  {ORGANOGRAM_GROUP_META.direcao_setorial.label} ({diretoriaUnits.length})
                </span>
                <ul className="mt-2.5 space-y-1 text-[11px]">
                  {diretoriaUnits.map((u) => (
                    <li
                      key={u.id}
                      className="flex items-start justify-between gap-1 rounded-md bg-white/85 px-2 py-1"
                    >
                      <span className="font-semibold text-slate-800">
                        {u.code}{' '}
                        <span className="font-normal text-slate-500">
                          — {u.name}
                        </span>
                      </span>
                      <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.2 text-[9px] font-bold text-amber-900">
                        ↳ EMG
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Órgãos de Apoio + Ensino (DEIP -> APM) */}
              <div className="space-y-3">
                <div
                  className={`rounded-xl border p-3.5 ${ORGANOGRAM_GROUP_META.apoio.panelClass}`}
                >
                  <span
                    className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-extrabold ${ORGANOGRAM_GROUP_META.apoio.badgeClass}`}
                  >
                    {ORGANOGRAM_GROUP_META.apoio.label} ({apoioUnits.length})
                  </span>
                  <ul className="mt-2.5 space-y-1 text-[11px]">
                    {apoioUnits.map((u) => {
                      const parent = u.parentId ? getOrgUnit(u.parentId) : null;
                      return (
                        <li
                          key={u.id}
                          className="flex items-start justify-between gap-1 rounded-md bg-white/85 px-2 py-1"
                        >
                          <span className="font-semibold text-slate-800">
                            {u.code}{' '}
                            <span className="font-normal text-slate-500">
                              — {u.name}
                            </span>
                          </span>
                          {parent ? (
                            <span className="shrink-0 rounded bg-yellow-100 px-1.5 py-0.2 text-[9px] font-bold text-yellow-900">
                              ↳ {parent.code}
                            </span>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* Ensino (DEIP -> APM -> ISPM, CEFAP, CTPM) */}
                <div
                  className={`rounded-xl border p-3.5 ${ORGANOGRAM_GROUP_META.execucao.panelClass}`}
                >
                  <span
                    className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-extrabold ${ORGANOGRAM_GROUP_META.execucao.badgeClass}`}
                  >
                    Órgãos de Execução — Ensino ({ensinoUnits.length})
                  </span>
                  <ul className="mt-2.5 space-y-1 text-[11px]">
                    {ensinoUnits.map((u) => {
                      const parent = u.parentId ? getOrgUnit(u.parentId) : null;
                      return (
                        <li
                          key={u.id}
                          className="flex items-start justify-between gap-1 rounded-md bg-white/85 px-2 py-1"
                        >
                          <span className="font-semibold text-slate-800">
                            {u.code}{' '}
                            <span className="font-normal text-slate-500">
                              — {u.name}
                            </span>
                          </span>
                          {parent ? (
                            <span className="shrink-0 rounded bg-emerald-100 px-1.5 py-0.2 text-[9px] font-bold text-emerald-900">
                              ↳ {parent.code}
                            </span>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </div>

            {/* Full-width Órgãos de Execução: 13 Grandes Comandos + 38 OPMs */}
            <div
              className={`rounded-xl border p-4 ${ORGANOGRAM_GROUP_META.execucao.panelClass}`}
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-extrabold ${ORGANOGRAM_GROUP_META.execucao.badgeClass}`}
                >
                  Órgãos de Execução — Grandes Comandos ({grandesComandos.length}) e OPMs Subordinadas (38)
                </span>
                <span className="text-[10px] font-semibold text-emerald-900">
                  Subordinação: Sub Cmt Geral → Grandes Comandos → OPMs
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {grandesComandos.map((gc) => {
                  const opms = PMMS_ORG_UNITS.filter(
                    (u) => u.parentId === gc.id
                  );
                  return (
                    <div
                      key={gc.id}
                      className="rounded-lg border border-emerald-200 bg-white p-2.5"
                    >
                      <div className="flex items-center justify-between gap-1 border-b border-emerald-100 pb-1.5">
                        <span className="rounded bg-emerald-700 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                          {gc.code}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400">
                          {opms.length} OPM(s)
                        </span>
                      </div>
                      <p className="mt-1 text-[10px] font-medium text-slate-500">
                        {gc.name}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {opms.map((opm) => (
                          <span
                            key={opm.id}
                            title={opm.name}
                            className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-bold text-slate-800"
                          >
                            {opm.code}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}

        <div className="space-y-5 p-5">
          {/* OE Governance Row: Owner Unit + 4 Annual Management Cycles */}
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <span className="rounded bg-[#0B1F3A] px-2 py-0.5 text-[10px] font-bold text-[#D9B052]">
                {selectedOe.code}
              </span>
              <p className="mt-1.5 text-sm font-bold text-slate-900">
                {selectedOe.title}
              </p>
              <label className="mt-3 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                Unidade Gestora Titular (&ldquo;Dona do OE&rdquo;)
              </label>
              <select
                disabled={!canEditStructure}
                value={oeGov.ownerUnitId}
                onChange={(e) =>
                  updateObjectiveGovernance(selectedOe.id, {
                    ownerUnitId: e.target.value,
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 disabled:bg-slate-100 focus:border-[#0B1F3A] focus:outline-none"
              >
                <optgroup label="Órgãos de Direção">
                  {direcaoUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.code} — {u.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Órgãos de Direção Setorial (Diretorias)">
                  {diretoriaUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.code} — {u.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Grandes Comandos">
                  {grandesComandos.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.code} — {u.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Órgãos de Apoio">
                  {apoioUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.code} — {u.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div className="lg:col-span-7">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                Metas Acumuladas nos 4 Ciclos Anuais de Gestão (Quadriênio = 100%)
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {(['ciclo1', 'ciclo2', 'ciclo3', 'ciclo4'] as const).map(
                  (key, idx) => (
                    <div
                      key={key}
                      className="rounded-lg border border-slate-200 bg-white p-2.5"
                    >
                      <label className="block text-[10px] font-bold text-slate-500">
                        Ciclo {idx + 1} ({activeCycle.startYear + idx})
                      </label>
                      <div className="mt-1 flex items-center gap-1">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          disabled={!canEditStructure}
                          value={oeGov.cycleTargets[key]}
                          onChange={(e) =>
                            updateObjectiveGovernance(selectedOe.id, {
                              cycleTargets: {
                                ...oeGov.cycleTargets,
                                [key]: Number(e.target.value) || 0,
                              },
                            })
                          }
                          className="tabular-nums w-full rounded border border-slate-200 px-2 py-1 text-xs font-bold text-[#0B1F3A] disabled:bg-slate-50"
                        />
                        <span className="text-xs font-bold text-slate-500">%</span>
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>
          </div>

          {/* IEs with Weight % (must sum to 100%) */}
          <div>
            {(() => {
              const ddeIes = selectedOe.initiatives.filter(
                (ie) => ie.inDde2026 !== false
              );
              const visibleIes =
                ieScope === 'all' ? selectedOe.initiatives : ddeIes;
              return (
                <>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                        Iniciativas Estratégicas (IEs) — Peso Relativo no {selectedOe.code}
                      </h3>
                      <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setIeScope('dde')}
                          className={`rounded-md px-2 py-0.5 font-semibold transition cursor-pointer ${
                            ieScope === 'dde'
                              ? 'bg-white text-[#0B1F3A] shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          DDE 2026–2027 ({ddeIes.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setIeScope('all')}
                          className={`rounded-md px-2 py-0.5 font-semibold transition cursor-pointer ${
                            ieScope === 'all'
                              ? 'bg-[#0B1F3A] text-[#D9B052] shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          PEI Completo ({selectedOe.initiatives.length})
                        </button>
                      </div>
                      <span className="text-[10px] font-medium text-slate-400">
                        Catálogo total: {TOTAL_INITIATIVES_COUNT} IEs ({TOTAL_DDE_2026_INITIATIVES_COUNT} DDE)
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                        totalIeWeight === 100
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-amber-200 bg-amber-50 text-amber-800'
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      Soma dos pesos: {totalIeWeight}% {totalIeWeight === 100 ? '(OK)' : '(ajustar para 100%)'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                    {visibleIes.map((ie) => {
                      const ieCfg = state.initiativeConfigs?.[ie.code];
                      const isDde = ie.inDde2026 !== false;
                      return (
                        <div
                          key={ie.code}
                          className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="rounded bg-[#0B1F3A]/10 px-1.5 py-0.5 text-[10px] font-extrabold text-[#0B1F3A]">
                                  {ie.code}
                                </span>
                                <span
                                  className={`rounded-full border px-1.5 py-0.2 text-[9px] font-bold ${
                                    isDde
                                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                      : 'border-sky-200 bg-sky-50 text-sky-800'
                                  }`}
                                >
                                  {isDde ? 'DDE 2026–2027' : 'PEI Completo'}
                                </span>
                              </div>
                              <p className="mt-1 text-xs font-medium text-slate-800">
                                {ie.description}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                disabled={!canEditStructure}
                                aria-label={`Peso percentual de ${ie.code}`}
                                value={ieCfg?.weightPercent ?? 0}
                                onChange={(e) =>
                                  updateInitiativeConfig(ie.code, {
                                    weightPercent: Number(e.target.value) || 0,
                                  })
                                }
                                className="tabular-nums w-16 rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 text-right text-xs font-extrabold text-[#0B1F3A] disabled:opacity-70"
                              />
                              <span className="text-xs font-bold text-slate-500">%</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 border-t border-slate-100 pt-2 text-[11px]">
                            <span className="font-semibold text-slate-500">Indicador:</span>
                            <select
                              disabled={!canEditStructure}
                              value={ieCfg?.linkedIndicatorId ?? ''}
                              onChange={(e) =>
                                updateInitiativeConfig(ie.code, {
                                  linkedIndicatorId: e.target.value,
                                })
                              }
                              className="flex-1 truncate rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700"
                            >
                              {selectedOe.indicators.map((ind) => (
                                <option key={ind.id} value={ind.id}>
                                  {ind.code} — {ind.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              );
            })()}
          </div>

          {/* Doc 3 — Fichas Técnicas PDCL for this OE */}
          <div>
            <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#C89B3C]" />
              Fichas Técnicas dos Indicadores ({selectedOe.code})
            </h3>
            <div className="space-y-3">
              {selectedOe.indicators.map((ind) => {
                const cfg = activeConfigs[ind.id];
                if (!cfg) return null;
                const pdcl = PDCL_META[cfg.pdclCategory];
                return (
                  <div
                    key={ind.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                  >
                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-[#0B1F3A] px-2 py-0.5 text-[10px] font-bold text-[#D9B052]">
                            {ind.code}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${pdcl.badgeClass}`}
                          >
                            {pdcl.pdclStep} • {pdcl.label}
                          </span>
                          <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                            {cfg.calculationMode === 'regra_a_fases'
                              ? 'Regra A: Fases 5W2H'
                              : 'Regra B: Variáveis Numéricas'}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs font-bold text-slate-900">
                          {ind.name}
                        </p>
                        <p className="text-[11px] text-slate-600">
                          {ind.metaLabel} · Fórmula:{' '}
                          <span className="font-mono text-[10px] text-slate-700">
                            {cfg.formulaDescription}
                          </span>
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={pdfBusyId === ind.id}
                        onClick={() => handleExportFichaPdf(ind.id)}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0B1F3A] transition hover:bg-[#0B1F3A] hover:text-white cursor-pointer"
                      >
                        {pdfBusyId === ind.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Download className="h-3.5 w-3.5" />
                        )}
                        PDF Ficha Técnica
                      </button>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500">
                          Categoria PDCL (Cadeia de Valor)
                        </label>
                        <select
                          disabled={!canEditStructure}
                          value={cfg.pdclCategory}
                          onChange={(e) =>
                            updateIndicatorConfig(ind.id, {
                              pdclCategory: e.target.value as PdclCategory,
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800 disabled:bg-slate-100"
                        >
                          <option value="capacidade">P — Capacidade (Prontidão)</option>
                          <option value="esforco">D — Esforço (Eficiência)</option>
                          <option value="resultado">C — Resultado (Eficácia)</option>
                          <option value="impacto">L — Impacto (Efetividade)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500">
                          Modo de Apuração (Motor PoC)
                        </label>
                        <select
                          disabled={!canEditStructure}
                          value={cfg.calculationMode}
                          onChange={(e) =>
                            updateIndicatorConfig(ind.id, {
                              calculationMode: e.target.value as CalculationMode,
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800 disabled:bg-slate-100"
                        >
                          <option value="regra_a_fases">Regra A — Execução Faseada (5W2H)</option>
                          <option value="regra_b_numerica">Regra B — Variáveis Numéricas</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500">
                          Natureza no Ciclo
                        </label>
                        <select
                          disabled={!canEditStructure}
                          value={cfg.nature}
                          onChange={(e) =>
                            updateIndicatorConfig(ind.id, {
                              nature: e.target.value as MeasurementNature,
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800 disabled:bg-slate-100"
                        >
                          <option value="cumulativa">Cumulativa / Incremental</option>
                          <option value="patamar">Manutenção / Patamar</option>
                        </select>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
