'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FlaskConical,
  Loader2,
  Save,
  Search,
  Upload,
} from 'lucide-react';
import {
  useStrategicData,
  type UpsertMeasurementInput,
} from '@/components/providers/StrategicDataProvider';
import type { ParsedBatchWorkbookResult } from '@/lib/excel/dde-workbook';
import {
  formatPeriodLabel,
  requiresBaseline,
} from '@/lib/domain/calculations';
import {
  PERSPECTIVE_META,
  PERSPECTIVE_ORDER,
} from '@/lib/domain/portaria-002-2025';
import type { BscPerspective } from '@/lib/domain/types';
import {
  PilotBadge,
  StatusBadge,
  VerificationBadge,
} from '@/components/ui/StatusBadge';

function parseNum(raw: string): number | undefined {
  const cleaned = raw.trim().replace(/\s+/g, '');
  if (!cleaned) return undefined;
  const normalized =
    cleaned.includes(',') && cleaned.includes('.')
      ? cleaned.replace(/\./g, '').replace(',', '.')
      : cleaned.replace(',', '.');
  const n = Number(normalized);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

export function BatchEntryTable() {
  const {
    activeCycle,
    activePeriods,
    activeConfigs,
    cycleMeasurements,
    pilotIndicatorCount,
    objectiveEvaluations,
    bulkUpsertMeasurements,
    updateIndicatorConfig,
  } = useStrategicData();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState(
    activePeriods[Math.min(3, Math.max(0, activePeriods.length - 1))]?.code ??
      '2026-Q4'
  );
  const [perspectiveFilter, setPerspectiveFilter] = useState<
    BscPerspective | 'all'
  >('all');
  const [pilotOnly, setPilotOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [draftValues, setDraftValues] = useState<Record<string, string>>({});
  const [draftSubValues, setDraftSubValues] = useState<
    Record<string, Record<string, string>>
  >({});
  const [draftBaselines, setDraftBaselines] = useState<Record<string, string>>(
    {}
  );
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [recordedBy, setRecordedBy] = useState('');
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [xlsxBusy, setXlsxBusy] = useState<'download' | 'import' | null>(null);
  const [importFeedback, setImportFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
    warnings?: string[];
  } | null>(null);

  useEffect(() => {
    if (!activePeriods.some((p) => p.code === selectedPeriod)) {
      setSelectedPeriod(
        activePeriods[Math.min(3, Math.max(0, activePeriods.length - 1))]
          ?.code ?? `${activeCycle.startYear}-Q1`
      );
    }
  }, [activeCycle.id, activeCycle.startYear, activePeriods, selectedPeriod]);

  const flatRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return objectiveEvaluations
      .filter(
        (o) =>
          perspectiveFilter === 'all' ||
          o.objective.perspective === perspectiveFilter
      )
      .flatMap((o) =>
        o.indicators.map((ev) => ({
          objective: o.objective,
          ev,
        }))
      )
      .filter(({ objective, ev }) => {
        if (pilotOnly && !ev.config.inPilotScope) return false;
        if (!q) return true;
        return (
          objective.code.toLowerCase().includes(q) ||
          objective.title.toLowerCase().includes(q) ||
          ev.indicator.code.toLowerCase().includes(q) ||
          ev.indicator.name.toLowerCase().includes(q) ||
          ev.config.responsibleUnit.toLowerCase().includes(q)
        );
      });
  }, [objectiveEvaluations, perspectiveFilter, pilotOnly, search]);

  // Hydrate drafts whenever period changes
  useEffect(() => {
    const nextVals: Record<string, string> = {};
    const nextSubs: Record<string, Record<string, string>> = {};
    const nextBases: Record<string, string> = {};
    const nextNotes: Record<string, string> = {};

    for (const objEval of objectiveEvaluations) {
      for (const ev of objEval.indicators) {
        const rec = ev.history.find((m) => m.period === selectedPeriod);
        if (ev.indicator.inputHelper === 'multi_metric' && ev.indicator.subMetrics) {
          const map: Record<string, string> = {};
          for (const sm of ev.indicator.subMetrics) {
            const v = rec?.subMetricValues?.[sm.id];
            map[sm.id] = v !== undefined ? String(v) : '';
          }
          nextSubs[ev.indicator.id] = map;
        } else {
          nextVals[ev.indicator.id] =
            rec && rec.value !== null ? String(rec.value) : '';
        }
        nextBases[ev.indicator.id] =
          ev.config.baselineValue !== undefined
            ? String(ev.config.baselineValue)
            : '';
        nextNotes[ev.indicator.id] = rec?.notes ?? '';
      }
    }

    setDraftValues(nextVals);
    setDraftSubValues(nextSubs);
    setDraftBaselines(nextBases);
    setDraftNotes(nextNotes);
  }, [selectedPeriod, objectiveEvaluations]);

  useEffect(() => {
    setSavedBanner(null);
  }, [selectedPeriod]);

  const handleDownloadXlsx = async (includeCurrentPeriodValues: boolean) => {
    setXlsxBusy('download');
    setImportFeedback(null);
    try {
      const baselines: Record<string, number | undefined> = {};
      const baselineSubMetrics: Record<
        string,
        Record<string, number> | undefined
      > = {};
      const responsibles: Record<string, string | undefined> = {};
      const prefillValues: Record<string, number | undefined> = {};
      const prefillSubValues: Record<
        string,
        Record<string, number> | undefined
      > = {};
      const prefillNotes: Record<string, string | undefined> = {};

      for (const [id, cfg] of Object.entries(activeConfigs)) {
        baselines[id] = cfg.baselineValue;
        baselineSubMetrics[id] = cfg.baselineSubMetrics;
        responsibles[id] = cfg.responsibleUnit;
      }

      if (includeCurrentPeriodValues) {
        for (const m of cycleMeasurements) {
          if (m.period !== selectedPeriod) continue;
          if (m.value !== null) prefillValues[m.indicatorId] = m.value;
          if (m.subMetricValues) {
            prefillSubValues[m.indicatorId] = m.subMetricValues;
          }
          if (m.notes) prefillNotes[m.indicatorId] = m.notes;
        }
      }

      const response = await fetch('/api/planilha/modelo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          defaultPeriod: selectedPeriod,
          cycleName: activeCycle.name,
          baselineYear: activeCycle.baselineYear,
          endYear: activeCycle.endYear,
          periodCodes: activePeriods.map((p) => p.code),
          onlyIndicatorIds: pilotOnly
            ? flatRows.map((r) => r.ev.indicator.id)
            : undefined,
          baselines,
          baselineSubMetrics,
          responsibles,
          prefillValues: includeCurrentPeriodValues ? prefillValues : undefined,
          prefillSubValues: includeCurrentPeriodValues
            ? prefillSubValues
            : undefined,
          prefillNotes: includeCurrentPeriodValues ? prefillNotes : undefined,
        }),
      });

      if (!response.ok) {
        throw new Error('Falha ao gerar o arquivo Excel (.xlsx).');
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `PMMS_${activeCycle.id}_${pilotOnly ? 'PilotoPoC_' : ''}Insercao_Lote_${selectedPeriod}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setImportFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Erro ao baixar a planilha modelo (.xlsx).',
      });
    } finally {
      setXlsxBusy(null);
    }
  };

  const handleImportXlsx = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setXlsxBusy('import');
    setImportFeedback(null);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/planilha/importar', {
        method: 'POST',
        body: formData,
      });

      const payload = (await response.json()) as
        | { ok: true; result: ParsedBatchWorkbookResult }
        | { ok: false; error: string };

      if (!response.ok || !payload.ok) {
        throw new Error(
          !payload.ok ? payload.error : 'Falha ao importar planilha .xlsx.'
        );
      }

      const { measurements, baselineUpdates, responsibleUpdates, summary } =
        payload.result;

      for (const b of baselineUpdates) {
        updateIndicatorConfig(b.indicatorId, {
          ...(b.baselineValue !== undefined
            ? { baselineValue: b.baselineValue }
            : {}),
          ...(b.baselineSubMetrics
            ? { baselineSubMetrics: b.baselineSubMetrics }
            : {}),
        });
      }

      for (const r of responsibleUpdates) {
        updateIndicatorConfig(r.indicatorId, {
          responsibleUnit: r.responsibleUnit,
        });
      }

      if (measurements.length > 0) {
        bulkUpsertMeasurements(measurements);
        // Switch table view to the first imported period if different
        const firstPeriod = measurements[0].period;
        if (activePeriods.some((p) => p.code === firstPeriod)) {
          setSelectedPeriod(firstPeriod);
        }
      }

      setImportFeedback({
        type: 'success',
        message: `Planilha "${file.name}" importada: ${summary.measurementsCount} medição(ões) gravada(s), ${summary.baselinesCount} linha(s) de base atualizada(s) e ${summary.skippedBlankRows} linha(s) em branco ignorada(s).`,
        warnings: summary.warnings,
      });
    } catch (err) {
      setImportFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Erro ao ler o arquivo .xlsx selecionado.',
      });
    } finally {
      setXlsxBusy(null);
    }
  };

  const handleSaveAll = () => {
    const batchInputs: UpsertMeasurementInput[] = [];
    let baselinesUpdated = 0;

    for (const objEval of objectiveEvaluations) {
      for (const ev of objEval.indicators) {
        const id = ev.indicator.id;

        // Check baseline updates for single-value relative indicators
        if (
          requiresBaseline(ev.indicator) &&
          ev.indicator.inputHelper !== 'multi_metric'
        ) {
          const parsedBase = parseNum(draftBaselines[id] ?? '');
          if (
            parsedBase !== undefined &&
            parsedBase > 0 &&
            parsedBase !== ev.config.baselineValue
          ) {
            updateIndicatorConfig(id, { baselineValue: parsedBase });
            baselinesUpdated++;
          }
        }

        // Check measurement updates
        if (
          ev.indicator.inputHelper === 'multi_metric' &&
          ev.indicator.subMetrics
        ) {
          const subMap = draftSubValues[id] ?? {};
          const parsedSub: Record<string, number> = {};
          let allFilled = true;
          for (const sm of ev.indicator.subMetrics) {
            const v = parseNum(subMap[sm.id] ?? '');
            if (v === undefined) {
              allFilled = false;
              break;
            }
            parsedSub[sm.id] = v;
          }
          if (allFilled) {
            batchInputs.push({
              indicatorId: id,
              period: selectedPeriod,
              value: null,
              subMetricValues: parsedSub,
              notes: draftNotes[id],
              recordedBy: recordedBy || 'Lançamento em Lote',
            });
          }
        } else {
          const parsedVal = parseNum(draftValues[id] ?? '');
          if (parsedVal !== undefined) {
            batchInputs.push({
              indicatorId: id,
              period: selectedPeriod,
              value: parsedVal,
              notes: draftNotes[id],
              recordedBy: recordedBy || 'Lançamento em Lote',
            });
          }
        }
      }
    }

    if (batchInputs.length > 0) {
      bulkUpsertMeasurements(batchInputs);
    }

    setSavedBanner(
      `Salvo para ${formatPeriodLabel(selectedPeriod)}: ${batchInputs.length} medição(ões) gravada(s)${
        baselinesUpdated > 0 ? ` e ${baselinesUpdated} linha(s) de base atualizada(s)` : ''
      }.`
    );
  };

  return (
    <div className="space-y-4">
      {/* Excel (.xlsx) Template Download & Import Card */}
      <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-r from-emerald-50/90 via-white to-sky-50/70 p-4 shadow-2xs">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Planilha Excel (.xlsx) para Inserção em Lote — {activeCycle.name}
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Baixe o modelo oficial já formatado com fórmulas de Meta{' '}
                {activeCycle.endYear}, validação de períodos e 3 linhas separadas
                para redes sociais (IND 5.1)
                {pilotOnly ? ' — filtrado para o Recorte Piloto PoC.' : '.'}{' '}
                Depois de preencher no Excel, importe o arquivo aqui.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={xlsxBusy !== null}
              onClick={() => handleDownloadXlsx(false)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-900 shadow-2xs transition hover:bg-emerald-50 disabled:opacity-60 cursor-pointer"
            >
              {xlsxBusy === 'download' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5 text-emerald-700" />
              )}
              Baixar Modelo (.xlsx)
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={handleImportXlsx}
              className="hidden"
            />
            <button
              type="button"
              disabled={xlsxBusy !== null}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
            >
              {xlsxBusy === 'import' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              Importar Planilha (.xlsx)
            </button>
          </div>
        </div>

        {importFeedback ? (
          <div
            className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs ${
              importFeedback.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            <div className="flex items-start gap-2">
              {importFeedback.type === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              )}
              <div>
                <p className="font-semibold">{importFeedback.message}</p>
                {importFeedback.warnings &&
                importFeedback.warnings.length > 0 ? (
                  <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[11px] text-amber-900">
                    {importFeedback.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Toolbar */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
          <div className="md:col-span-3">
            <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Período da Planilha
            </label>
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
            >
              {activePeriods.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Eixo Estratégico
            </label>
            <select
              value={perspectiveFilter}
              onChange={(e) =>
                setPerspectiveFilter(e.target.value as BscPerspective | 'all')
              }
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-[#0B1F3A] focus:outline-none"
            >
              <option value="all">Todas as Perspectivas (35 indicadores)</option>
              {PERSPECTIVE_ORDER.map((p) => (
                <option key={p} value={p}>
                  {PERSPECTIVE_META[p].label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Responsável pelo Lote
            </label>
            <input
              type="text"
              value={recordedBy}
              onChange={(e) => setRecordedBy(e.target.value)}
              placeholder="Ex: EMG / Seção de Planejamento"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <button
              type="button"
              onClick={handleSaveAll}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#102A4C] cursor-pointer"
            >
              <Save className="h-4 w-4 text-[#D9B052]" />
              Salvar Lote ({formatPeriodLabel(selectedPeriod, true)})
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filtrar indicador ou setor..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-800 focus:border-[#0B1F3A] focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setPilotOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                pilotOnly
                  ? 'border-violet-300 bg-violet-50 text-violet-900'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <FlaskConical className="h-3.5 w-3.5" />
              Apenas Piloto PoC ({pilotIndicatorCount})
            </button>
          </div>
          {savedBanner ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {savedBanner}
            </span>
          ) : (
            <span className="text-[11px] text-slate-500">
              Preencha os campos desejados e clique em Salvar Lote. Novos
              lançamentos entram na fila de verificação PM-2/DPE.
            </span>
          )}
        </div>
      </div>

      {/* Spreadsheet Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3">OE / Indicador</th>
                <th className="px-3 py-3">Meta {activeCycle.endYear}</th>
                <th className="w-36 px-3 py-3">
                  Base {activeCycle.baselineYear}
                </th>
                <th className="w-56 px-3 py-3">
                  Valor ({formatPeriodLabel(selectedPeriod, true)})
                </th>
                <th className="w-48 px-3 py-3">Observação</th>
                <th className="w-32 px-3 py-3 text-right">Status Atual</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {flatRows.map(({ objective, ev }) => {
                const { indicator } = ev;
                const isMulti = indicator.inputHelper === 'multi_metric';
                const needsBase = requiresBaseline(indicator);
                const recForPeriod = ev.history.find(
                  (m) => m.period === selectedPeriod
                );

                return (
                  <tr key={indicator.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 align-top">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-[#0B1F3A] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {objective.code}
                        </span>
                        <span className="font-bold text-slate-700">
                          {indicator.code}
                        </span>
                        {ev.config.inPilotScope ? <PilotBadge /> : null}
                      </div>
                      <p className="mt-1 font-medium text-slate-900">
                        {indicator.name}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Unidade: {indicator.unit} · {ev.config.responsibleUnit}
                      </p>
                    </td>
                    <td className="px-3 py-3 align-top text-slate-700">
                      <span className="font-semibold">
                        {indicator.metaLabel}
                      </span>
                    </td>
                    <td className="px-3 py-3 align-top">
                      {needsBase && !isMulti ? (
                        <input
                          type="text"
                          inputMode="decimal"
                          value={draftBaselines[indicator.id] ?? ''}
                          onChange={(e) =>
                            setDraftBaselines((prev) => ({
                              ...prev,
                              [indicator.id]: e.target.value,
                            }))
                          }
                          placeholder={`Base ${activeCycle.baselineYear}`}
                          className="tabular-nums w-full rounded-lg border border-amber-300 bg-amber-50/40 px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-[#0B1F3A] focus:bg-white focus:outline-none"
                        />
                      ) : isMulti ? (
                        <span className="text-[11px] text-slate-400">
                          Edite no modo Guiado (3 métricas)
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          Meta fixa
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 align-top">
                      {isMulti && indicator.subMetrics ? (
                        <div className="space-y-1.5">
                          {indicator.subMetrics.map((sm) => (
                            <div
                              key={sm.id}
                              className="flex items-center gap-1.5"
                            >
                              <span className="w-24 truncate text-[10px] font-semibold text-slate-500">
                                {sm.label}
                              </span>
                              <input
                                type="text"
                                inputMode="decimal"
                                value={
                                  draftSubValues[indicator.id]?.[sm.id] ?? ''
                                }
                                onChange={(e) =>
                                  setDraftSubValues((prev) => ({
                                    ...prev,
                                    [indicator.id]: {
                                      ...(prev[indicator.id] ?? {}),
                                      [sm.id]: e.target.value,
                                    },
                                  }))
                                }
                                placeholder="0"
                                className="tabular-nums flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
                              />
                            </div>
                          ))}
                        </div>
                      ) : (
                        <input
                          type="text"
                          inputMode="decimal"
                          value={draftValues[indicator.id] ?? ''}
                          onChange={(e) =>
                            setDraftValues((prev) => ({
                              ...prev,
                              [indicator.id]: e.target.value,
                            }))
                          }
                          placeholder={indicator.unit}
                          className="tabular-nums w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
                        />
                      )}
                    </td>
                    <td className="px-3 py-3 align-top">
                      <input
                        type="text"
                        value={draftNotes[indicator.id] ?? ''}
                        onChange={(e) =>
                          setDraftNotes((prev) => ({
                            ...prev,
                            [indicator.id]: e.target.value,
                          }))
                        }
                        placeholder="Nota opcional..."
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-[#0B1F3A] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-3 text-right align-top">
                      <div className="flex flex-col items-end gap-1">
                        <StatusBadge status={ev.status} compact />
                        {recForPeriod ? (
                          <VerificationBadge
                            status={recForPeriod.verificationStatus}
                            compact
                          />
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
