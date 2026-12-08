'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Save, Search } from 'lucide-react';
import {
  useStrategicData,
  type UpsertMeasurementInput,
} from '@/components/providers/StrategicDataProvider';
import {
  formatPeriodLabel,
  requiresBaseline,
} from '@/lib/domain/calculations';
import {
  PERSPECTIVE_META,
  PERSPECTIVE_ORDER,
  REFERENCE_PERIODS,
} from '@/lib/domain/portaria-002-2025';
import type { BscPerspective } from '@/lib/domain/types';
import { StatusBadge } from '@/components/ui/StatusBadge';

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
    objectiveEvaluations,
    bulkUpsertMeasurements,
    updateIndicatorConfig,
  } = useStrategicData();

  const [selectedPeriod, setSelectedPeriod] = useState('2026-Q4');
  const [perspectiveFilter, setPerspectiveFilter] = useState<
    BscPerspective | 'all'
  >('all');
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
        if (!q) return true;
        return (
          objective.code.toLowerCase().includes(q) ||
          objective.title.toLowerCase().includes(q) ||
          ev.indicator.code.toLowerCase().includes(q) ||
          ev.indicator.name.toLowerCase().includes(q) ||
          ev.config.responsibleUnit.toLowerCase().includes(q)
        );
      });
  }, [objectiveEvaluations, perspectiveFilter, search]);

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
    setSavedBanner(null);
  }, [selectedPeriod, objectiveEvaluations]);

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
              {REFERENCE_PERIODS.map((p) => (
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
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar indicador ou setor..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-800 focus:border-[#0B1F3A] focus:bg-white focus:outline-none"
            />
          </div>
          {savedBanner ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {savedBanner}
            </span>
          ) : (
            <span className="text-[11px] text-slate-500">
              Preencha os campos desejados e clique em Salvar Lote. Campos em
              branco não sobrescrevem medições de outros períodos.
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
                <th className="px-3 py-3">Meta 2027</th>
                <th className="w-36 px-3 py-3">Base 2025</th>
                <th className="w-56 px-3 py-3">
                  Valor ({formatPeriodLabel(selectedPeriod, true)})
                </th>
                <th className="w-48 px-3 py-3">Observação</th>
                <th className="w-28 px-3 py-3 text-right">Status Atual</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {flatRows.map(({ objective, ev }) => {
                const { indicator } = ev;
                const isMulti = indicator.inputHelper === 'multi_metric';
                const needsBase = requiresBaseline(indicator);

                return (
                  <tr key={indicator.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 align-top">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-[#0B1F3A] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {objective.code}
                        </span>
                        <span className="font-bold text-slate-700">
                          {indicator.code}
                        </span>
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
                          placeholder="Base 2025"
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
                      <StatusBadge status={ev.status} compact />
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
