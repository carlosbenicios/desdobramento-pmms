'use client';

import React, { useRef, useState } from 'react';
import {
  CalendarRange,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Database,
  Download,
  ExternalLink,
  Eye,
  FileJson,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  Loader2,
  Plus,
  Search,
  Upload,
} from 'lucide-react';
import { useStrategicData } from '@/components/providers/StrategicDataProvider';
import {
  exportEvaluationCsv,
  exportStateAsJson,
} from '@/lib/data/repository';
import {
  DEFAULT_CYCLE_ID,
  PORTARIA_METADATA,
  STRATEGIC_OBJECTIVES,
  TOTAL_DDE_2026_INITIATIVES_COUNT,
  TOTAL_INITIATIVES_COUNT,
} from '@/lib/domain/portaria-002-2025';
import type { CycleStatus, MeasurementFrequency } from '@/lib/domain/types';
import { PeiCatalogGovernancePanel } from './PeiCatalogGovernancePanel';

const PORTARIA_PDF_URL = '/docs/portaria-002-gabcmtg-2025.pdf';

const CYCLE_STATUS_META: Record<
  CycleStatus,
  { label: string; className: string }
> = {
  vigente: {
    label: 'Vigente',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  planejamento: {
    label: 'Planejamento',
    className: 'border-sky-200 bg-sky-50 text-sky-800',
  },
  encerrado: {
    label: 'Encerrado',
    className: 'border-slate-200 bg-slate-100 text-slate-600',
  },
};

export function FontesView() {
  const {
    state,
    activeCycle,
    activePeriods,
    activeConfigs,
    pilotIndicatorCount,
    updateIndicatorConfig,
    applyPilotPreset,
    setActiveCycle,
    createCycle,
    importJsonBackup,
    isHydrated,
  } = useStrategicData();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [search, setSearch] = useState('');
  const [showPdfViewer, setShowPdfViewer] = useState(false);
  const [downloadingXlsx, setDownloadingXlsx] = useState(false);
  const [importMessage, setImportMessage] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  // Multi-cycle creation state
  const [showNewCycleForm, setShowNewCycleForm] = useState(false);
  const [newCycleName, setNewCycleName] = useState('PEI 2030–2031');
  const [newStartYear, setNewStartYear] = useState('2030');
  const [newEndYear, setNewEndYear] = useState('2031');
  const [newBaselineYear, setNewBaselineYear] = useState('2029');
  const [newNormativeRef, setNewNormativeRef] = useState(
    'Portaria Normativa do Ciclo 2030–2031 (Planejamento)'
  );
  const [newStatus, setNewStatus] = useState<CycleStatus>('planejamento');
  const [copyResponsible, setCopyResponsible] = useState(true);
  const [cycleFeedback, setCycleFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const handleDownloadCycleXlsx = async () => {
    setDownloadingXlsx(true);
    try {
      const baselines: Record<string, number | undefined> = {};
      const baselineSubMetrics: Record<
        string,
        Record<string, number> | undefined
      > = {};
      const responsibles: Record<string, string | undefined> = {};
      for (const [id, cfg] of Object.entries(activeConfigs)) {
        baselines[id] = cfg.baselineValue;
        baselineSubMetrics[id] = cfg.baselineSubMetrics;
        responsibles[id] = cfg.responsibleUnit;
      }
      const defaultPeriod = activePeriods[0]?.code ?? `${activeCycle.startYear}-Q1`;
      const response = await fetch('/api/planilha/modelo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          defaultPeriod,
          cycleName: activeCycle.name,
          baselineYear: activeCycle.baselineYear,
          endYear: activeCycle.endYear,
          periodCodes: activePeriods.map((p) => p.code),
          baselines,
          baselineSubMetrics,
          responsibles,
        }),
      });
      if (!response.ok) throw new Error('Falha ao gerar planilha .xlsx');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `PMMS_${activeCycle.id}_Insercao_Lote.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloadingXlsx(false);
    }
  };

  const handleCreateCycle = (e: React.FormEvent) => {
    e.preventDefault();
    const startYear = Number(newStartYear);
    const endYear = Number(newEndYear);
    const baselineYear = Number(newBaselineYear);
    if (
      !Number.isInteger(startYear) ||
      !Number.isInteger(endYear) ||
      !Number.isInteger(baselineYear)
    ) {
      setCycleFeedback({
        type: 'err',
        text: 'Informe anos válidos para início, fim e linha de base.',
      });
      return;
    }
    const res = createCycle({
      name: newCycleName,
      startYear,
      endYear,
      baselineYear,
      normativeRef: newNormativeRef,
      status: newStatus,
      copyResponsibleFromActive: copyResponsible,
    });
    if (!res.ok) {
      setCycleFeedback({
        type: 'err',
        text: res.error || 'Não foi possível criar o ciclo.',
      });
      return;
    }
    setCycleFeedback({
      type: 'ok',
      text: `Ciclo "${newCycleName}" criado e selecionado como ativo.`,
    });
    setShowNewCycleForm(false);
  };

  const handleExportJson = () => {
    const json = exportStateAsJson(state);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `PMMS_${activeCycle.id}_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const csv = exportEvaluationCsv(state);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `PMMS_${activeCycle.id}_Relatorio_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importJsonBackup(text);
    if (res.ok) {
      setImportMessage({
        type: 'ok',
        text: `Backup "${file.name}" importado com sucesso!`,
      });
    } else {
      setImportMessage({
        type: 'err',
        text: res.error || 'Falha ao importar o arquivo JSON.',
      });
    }
    e.target.value = '';
  };

  const q = search.trim().toLowerCase();
  const rows = STRATEGIC_OBJECTIVES.flatMap((oe) =>
    oe.indicators.map((ind) => ({
      oe,
      ind,
      cfg: activeConfigs[ind.id],
    }))
  ).filter(({ oe, ind, cfg }) => {
    if (!q) return true;
    return (
      oe.code.toLowerCase().includes(q) ||
      oe.title.toLowerCase().includes(q) ||
      ind.code.toLowerCase().includes(q) ||
      ind.name.toLowerCase().includes(q) ||
      (cfg?.responsibleUnit ?? '').toLowerCase().includes(q) ||
      (cfg?.futureSourceNotes ?? '').toLowerCase().includes(q)
    );
  });

  if (!isHydrated) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-32 rounded-2xl bg-slate-200/70" />
        <div className="h-96 rounded-2xl bg-slate-200/70" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Portaria Official Card */}
      <header className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#0B1F3A] via-[#102A4C] to-[#173A66] p-6 text-white shadow-sm">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-lg bg-[#C89B3C]/20 px-3 py-1 text-[11px] font-bold tracking-wide text-[#D9B052] ring-1 ring-[#C89B3C]/40">
              <FileText className="h-3.5 w-3.5" />
              DOCUMENTO NORMATIVO DE REFERÊNCIA
            </div>
            <h1 className="mt-3 text-xl font-extrabold tracking-tight sm:text-2xl">
              {PORTARIA_METADATA.title}
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-200 sm:text-sm">
              {PORTARIA_METADATA.instrument} — documento complementar ao Plano
              Estratégico Institucional (PEI) da {PORTARIA_METADATA.institution}
              . Publicado no {PORTARIA_METADATA.publication}.
            </p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-slate-300">
              <span>
                <strong className="text-white">Base Legal:</strong>{' '}
                {PORTARIA_METADATA.legalBasis}
              </span>
              <span>
                <strong className="text-white">Signatário:</strong>{' '}
                {PORTARIA_METADATA.authority}
              </span>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setShowPdfViewer(true);
                  setTimeout(() => {
                    document
                      .getElementById('portaria-pdf-viewer')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }, 50);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#C89B3C] px-3.5 py-2 text-xs font-bold text-[#071426] shadow-xs transition hover:bg-[#D9B052] cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" />
                Ver PDF na Íntegra
              </button>
              <a
                href={PORTARIA_PDF_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/20"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Abrir em Nova Aba
              </a>
              <a
                href={PORTARIA_PDF_URL}
                download="Portaria_Normativa_002_GABCMTG_2025_PMMS.pdf"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/20"
              >
                <Download className="h-3.5 w-3.5" />
                Baixar PDF
              </a>
            </div>
          </div>

          <div className="grid shrink-0 grid-cols-3 gap-2.5 text-center">
            <div className="rounded-xl bg-white/10 px-4 py-3 ring-1 ring-white/15">
              <p className="tabular-nums text-2xl font-extrabold text-[#D9B052]">
                18
              </p>
              <p className="text-[11px] text-slate-200">Objetivos</p>
            </div>
            <div className="rounded-xl bg-white/10 px-4 py-3 ring-1 ring-white/15">
              <p className="tabular-nums text-2xl font-extrabold text-white">
                {TOTAL_INITIATIVES_COUNT}
              </p>
              <p className="text-[11px] text-slate-200">
                Iniciativas ({TOTAL_DDE_2026_INITIATIVES_COUNT} DDE)
              </p>
            </div>
            <div className="rounded-xl bg-white/10 px-4 py-3 ring-1 ring-white/15">
              <p className="tabular-nums text-2xl font-extrabold text-emerald-300">
                35
              </p>
              <p className="text-[11px] text-slate-200">Indicadores</p>
            </div>
          </div>
        </div>
      </header>

      {/* Embedded Full PDF of Portaria 002/2025 */}
      <section
        id="portaria-pdf-viewer"
        className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs"
      >
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3A] text-[#D9B052]">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Portaria Normativa Nº 002/GABCMTG/2025 — Íntegra Oficial (PDF)
              </h2>
              <p className="text-[11px] text-slate-500">
                {PORTARIA_METADATA.publication} • Documento original assinado
                digitalmente (ICP-Brasil)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={PORTARIA_PDF_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Nova aba
            </a>
            <a
              href={PORTARIA_PDF_URL}
              download="Portaria_Normativa_002_GABCMTG_2025_PMMS.pdf"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#102A4C]"
            >
              <Download className="h-3.5 w-3.5 text-[#D9B052]" />
              Baixar PDF
            </a>
            <button
              type="button"
              onClick={() => setShowPdfViewer((v) => !v)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 cursor-pointer"
            >
              {showPdfViewer ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" />
                  Ocultar Portaria
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" />
                  Exibir Portaria
                </>
              )}
            </button>
          </div>
        </div>

        {showPdfViewer ? (
          <div className="bg-slate-100/80 p-3 sm:p-4">
            <div className="overflow-hidden rounded-xl border border-slate-300 bg-white shadow-inner">
              <iframe
                src={`${PORTARIA_PDF_URL}#view=FitH`}
                title="Portaria Normativa Nº 002/GABCMTG/2025 — Íntegra em PDF"
                className="h-[720px] w-full"
              />
            </div>
            <p className="mt-2 text-center text-[11px] text-slate-500">
              Caso seu navegador não exiba PDF incorporado, clique em{' '}
              <a
                href={PORTARIA_PDF_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#0B1F3A] underline"
              >
                Abrir em Nova Aba
              </a>{' '}
              ou{' '}
              <a
                href={PORTARIA_PDF_URL}
                download="Portaria_Normativa_002_GABCMTG_2025_PMMS.pdf"
                className="font-semibold text-[#0B1F3A] underline"
              >
                Baixar PDF
              </a>
              .
            </p>
          </div>
        ) : null}
      </section>

      {/* Docs 2 & 3 — Titularidade OE, Pesos das IEs, Árvore de Unidades e Fichas Técnicas PDCL */}
      <PeiCatalogGovernancePanel />

      {/* Multi-Cycle Strategic Management (Art. 1º, Parágrafo Único) */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <CalendarRange className="h-4 w-4 text-[#C89B3C]" />
              <h2 className="text-base font-bold text-slate-900">
                Ciclos Estratégicos (Suporte Multi-Ciclo — Art. 1º, Par. único)
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Alterne entre o ciclo vigente e ciclos subsequentes de
              planejamento. Cada ciclo mantém períodos, linhas de base,
              configurações e medições isolados.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowNewCycleForm((v) => !v);
              setCycleFeedback(null);
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#102A4C] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 text-[#D9B052]" />
            {showNewCycleForm ? 'Cancelar' : 'Novo Ciclo Estratégico'}
          </button>
        </div>

        <div className="space-y-4 p-5">
          {cycleFeedback ? (
            <div
              className={`rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                cycleFeedback.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-red-200 bg-red-50 text-red-700'
              }`}
            >
              {cycleFeedback.text}
            </div>
          ) : null}

          {showNewCycleForm ? (
            <form
              onSubmit={handleCreateCycle}
              className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-3"
            >
              <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Cadastrar Ciclo Subsequente
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="lg:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-600">
                    Nome do Ciclo
                  </label>
                  <input
                    type="text"
                    value={newCycleName}
                    onChange={(e) => setNewCycleName(e.target.value)}
                    placeholder="Ex: PEI 2030–2031"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">
                    Ano Inicial
                  </label>
                  <input
                    type="number"
                    value={newStartYear}
                    onChange={(e) => setNewStartYear(e.target.value)}
                    className="tabular-nums mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">
                    Ano Final
                  </label>
                  <input
                    type="number"
                    value={newEndYear}
                    onChange={(e) => setNewEndYear(e.target.value)}
                    className="tabular-nums mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">
                    Ano Linha de Base
                  </label>
                  <input
                    type="number"
                    value={newBaselineYear}
                    onChange={(e) => setNewBaselineYear(e.target.value)}
                    className="tabular-nums mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-600">
                    Referência Normativa
                  </label>
                  <input
                    type="text"
                    value={newNormativeRef}
                    onChange={(e) => setNewNormativeRef(e.target.value)}
                    placeholder="Ex: Portaria Normativa / PEI"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">
                    Situação
                  </label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as CycleStatus)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
                  >
                    <option value="planejamento">Planejamento</option>
                    <option value="vigente">Vigente</option>
                    <option value="encerrado">Encerrado</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={copyResponsible}
                    onChange={(e) => setCopyResponsible(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-[#0B1F3A]"
                  />
                  Copiar setores responsáveis, periodicidades, bases e recorte
                  piloto do ciclo atual
                </label>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Criar e Ativar Ciclo
                </button>
              </div>
            </form>
          ) : null}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {state.cycles.map((cycle) => {
              const isSelected = cycle.id === activeCycle.id;
              const statusMeta = CYCLE_STATUS_META[cycle.status];
              const mCount = state.measurements.filter(
                (m) => (m.cycleId || DEFAULT_CYCLE_ID) === cycle.id
              ).length;

              return (
                <div
                  key={cycle.id}
                  className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                    isSelected
                      ? 'border-[#0B1F3A] bg-[#0B1F3A]/[0.03] ring-1 ring-[#0B1F3A]/20'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-slate-900">
                        {cycle.name}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusMeta.className}`}
                      >
                        {statusMeta.label}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600">
                      {cycle.normativeRef}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
                      <span>
                        Vigência:{' '}
                        <strong className="text-slate-800">
                          {cycle.startYear}–{cycle.endYear}
                        </strong>
                      </span>
                      <span>
                        Base:{' '}
                        <strong className="text-slate-800">
                          {cycle.baselineYear}
                        </strong>
                      </span>
                      <span className="tabular-nums">
                        Medições:{' '}
                        <strong className="text-slate-800">{mCount}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-100">
                    {isSelected ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B1F3A]">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        Ciclo Ativo no Painel
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActiveCycle(cycle.id)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 transition hover:border-[#0B1F3A] hover:bg-[#0B1F3A] hover:text-white cursor-pointer"
                      >
                        Ativar Ciclo
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Export & Backup Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-5 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <FileSpreadsheet className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Modelo em Lote (.xlsx)
              </h2>
              <p className="text-[11px] text-slate-600">
                Planilha Excel do ciclo {activeCycle.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={downloadingXlsx}
            onClick={handleDownloadCycleXlsx}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
          >
            {downloadingXlsx ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            Baixar Planilha (.xlsx)
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <FileSpreadsheet className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Relatório Gerencial (CSV)
              </h2>
              <p className="text-[11px] text-slate-500">
                Pronto para abrir no Excel em Português
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Baixar Planilha (.csv)
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <FileJson className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Backup Completo (JSON)
              </h2>
              <p className="text-[11px] text-slate-500">
                Exporta medições, bases e configurações
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleExportJson}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#102A4C] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#D9B052]" />
            Exportar Backup (.json)
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <Upload className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Restaurar Backup (JSON)
              </h2>
              <p className="text-[11px] text-slate-500">
                Carrega lançamentos salvos anteriormente
              </p>
            </div>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            Importar Arquivo (.json)
          </button>
          {importMessage ? (
            <p
              className={`mt-2 text-xs font-semibold ${
                importMessage.type === 'ok'
                  ? 'text-emerald-700'
                  : 'text-red-600'
              }`}
            >
              {importMessage.text}
            </p>
          ) : null}
        </div>
      </section>

      {/* Governance & Future Data Sources Mapping Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-5 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Database className="h-4 w-4 text-[#C89B3C]" />
              <h2 className="text-base font-bold text-slate-900">
                Mapeamento de Responsáveis, Bases e Recorte Piloto PoC
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-[11px] font-bold text-violet-800">
                <FlaskConical className="h-3 w-3" />
                {pilotIndicatorCount}/35 no Piloto
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Ciclo ativo: <strong>{activeCycle.name}</strong>. Edite setor
              responsável, periodicidade, base e marque quais indicadores
              compõem o recorte piloto da PoC.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-xl border border-violet-200 bg-violet-50/60 p-1 text-[11px]">
              <span className="px-1.5 font-bold text-violet-900">Presets:</span>
              <button
                type="button"
                onClick={() => applyPilotPreset('enxuto')}
                className="rounded-lg bg-white px-2 py-1 font-semibold text-violet-800 shadow-2xs transition hover:bg-violet-700 hover:text-white cursor-pointer"
              >
                Enxuto (4)
              </button>
              <button
                type="button"
                onClick={() => applyPilotPreset('estratificado')}
                className="rounded-lg bg-white px-2 py-1 font-semibold text-violet-800 shadow-2xs transition hover:bg-violet-700 hover:text-white cursor-pointer"
              >
                Estratificado (11)
              </button>
              <button
                type="button"
                onClick={() => applyPilotPreset('todos')}
                className="rounded-lg bg-white px-2 py-1 font-semibold text-violet-800 shadow-2xs transition hover:bg-violet-700 hover:text-white cursor-pointer"
              >
                Todos (35)
              </button>
            </div>
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar OE, indicador ou base..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-900 focus:border-[#0B1F3A] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1040px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="w-24 px-3 py-3 text-center">Piloto PoC</th>
                <th className="px-4 py-3">OE / Indicador</th>
                <th className="px-3 py-3">Meta Oficial</th>
                <th className="w-48 px-3 py-3">Setor Responsável</th>
                <th className="w-32 px-3 py-3">Periodicidade</th>
                <th className="w-28 px-3 py-3">Modo Atual</th>
                <th className="w-60 px-3 py-3">Base</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map(({ oe, ind, cfg }) => (
                <tr key={ind.id} className="hover:bg-slate-50/60">
                  <td className="px-3 py-3 text-center align-top">
                    <input
                      type="checkbox"
                      aria-label={`Incluir ${ind.code} no Recorte Piloto PoC`}
                      checked={Boolean(cfg?.inPilotScope)}
                      onChange={(e) =>
                        updateIndicatorConfig(ind.id, {
                          inPilotScope: e.target.checked,
                        })
                      }
                      className="mt-1 h-4 w-4 cursor-pointer rounded border-slate-300 accent-violet-700"
                    />
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded bg-[#0B1F3A] px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {oe.code}
                      </span>
                      <span className="font-bold text-slate-700">
                        {ind.code}
                      </span>
                    </div>
                    <p className="mt-1 font-medium text-slate-900">
                      {ind.name}
                    </p>
                  </td>
                  <td className="px-3 py-3 align-top font-semibold text-slate-700">
                    {ind.metaLabel}
                  </td>
                  <td className="px-3 py-3 align-top">
                    <input
                      type="text"
                      value={cfg?.responsibleUnit ?? ind.defaultResponsible}
                      onChange={(e) =>
                        updateIndicatorConfig(ind.id, {
                          responsibleUnit: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-[#0B1F3A] focus:outline-none"
                    />
                  </td>
                  <td className="px-3 py-3 align-top">
                    <select
                      value={cfg?.frequency ?? ind.defaultFrequency}
                      onChange={(e) =>
                        updateIndicatorConfig(ind.id, {
                          frequency: e.target.value as MeasurementFrequency,
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 focus:border-[#0B1F3A] focus:outline-none"
                    >
                      <option value="Mensal">Mensal</option>
                      <option value="Trimestral">Trimestral</option>
                      <option value="Semestral">Semestral</option>
                      <option value="Anual">Anual</option>
                    </select>
                  </td>
                  <td className="px-3 py-3 align-top">
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                      <CheckCircle2 className="h-3 w-3" />
                      Manual
                    </span>
                  </td>
                  <td className="px-3 py-3 align-top">
                    <input
                      type="text"
                      aria-label={`Base de dados para ${ind.code}`}
                      value={cfg?.futureSourceNotes ?? ''}
                      onChange={(e) =>
                        updateIndicatorConfig(ind.id, {
                          futureSourceNotes: e.target.value,
                        })
                      }
                      placeholder="Informe a base..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 transition hover:border-slate-400 focus:border-[#0B1F3A] focus:outline-none"
                    />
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
