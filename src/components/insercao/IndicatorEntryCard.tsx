'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  Check,
  Clock,
  Pencil,
  Save,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useStrategicData } from '@/components/providers/StrategicDataProvider';
import {
  computeTargetFromBaseline,
  formatCurrencyBRL,
  formatHoursFromDecimal,
  formatIndicatorValue,
  formatNumber,
  formatPeriodLabel,
  requiresBaseline,
} from '@/lib/domain/calculations';
import type { IndicatorEvaluation } from '@/lib/domain/types';
import {
  PilotBadge,
  ProgressBar,
  StatusBadge,
  VerificationBadge,
} from '@/components/ui/StatusBadge';

function parsePtNumber(raw: string): number | undefined {
  const cleaned = raw.trim().replace(/\s+/g, '');
  if (!cleaned) return undefined;
  // Handle Brazilian formatting (e.g. 1.250,50 -> 1250.50) or standard dot decimals
  const normalized =
    cleaned.includes(',') && cleaned.includes('.')
      ? cleaned.replace(/\./g, '').replace(',', '.')
      : cleaned.replace(',', '.');
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : undefined;
}

interface IndicatorEntryCardProps {
  evaluation: IndicatorEvaluation;
  isHighlighted?: boolean;
}

export function IndicatorEntryCard({
  evaluation,
  isHighlighted = false,
}: IndicatorEntryCardProps) {
  const {
    activeCycle,
    activePeriods,
    upsertMeasurement,
    deleteMeasurement,
    updateIndicatorConfig,
  } = useStrategicData();
  const { indicator, config, history } = evaluation;

  const isMulti = indicator.inputHelper === 'multi_metric';
  const needsBaseline = requiresBaseline(indicator);

  const defaultPeriodCode =
    evaluation.latestMeasurement?.period &&
    activePeriods.some((p) => p.code === evaluation.latestMeasurement?.period)
      ? evaluation.latestMeasurement.period
      : activePeriods[Math.min(3, Math.max(0, activePeriods.length - 1))]
          ?.code ?? `${activeCycle.startYear}-Q1`;

  // Baseline inputs state
  const [baselineInput, setBaselineInput] = useState(
    config.baselineValue !== undefined ? String(config.baselineValue) : ''
  );
  const [baselineSubInputs, setBaselineSubInputs] = useState<
    Record<string, string>
  >(() => {
    const map: Record<string, string> = {};
    for (const sm of indicator.subMetrics ?? []) {
      const val = config.baselineSubMetrics?.[sm.id];
      map[sm.id] = val !== undefined ? String(val) : '';
    }
    return map;
  });
  const [baselineSavedMsg, setBaselineSavedMsg] = useState(false);

  // Period selection state
  const [periodMode, setPeriodMode] = useState<'trimestral' | 'mensal'>(
    'trimestral'
  );
  const [selectedPeriod, setSelectedPeriod] = useState<string>(defaultPeriodCode);
  const [customMonth, setCustomMonth] = useState<string>(
    `${activeCycle.startYear}-01`
  );

  useEffect(() => {
    if (!activePeriods.some((p) => p.code === selectedPeriod)) {
      setSelectedPeriod(
        activePeriods[Math.min(3, Math.max(0, activePeriods.length - 1))]
          ?.code ?? `${activeCycle.startYear}-Q1`
      );
    }
    if (
      !customMonth.startsWith(String(activeCycle.startYear)) &&
      !customMonth.startsWith(String(activeCycle.endYear))
    ) {
      setCustomMonth(`${activeCycle.startYear}-01`);
    }
  }, [activeCycle.id, activeCycle.startYear, activeCycle.endYear, activePeriods, selectedPeriod, customMonth]);

  const activePeriod =
    periodMode === 'trimestral' ? selectedPeriod : customMonth;

  // Measurement form fields
  const [valueInput, setValueInput] = useState('');
  const [subInputs, setSubInputs] = useState<Record<string, string>>({});
  const [hoursPart, setHoursPart] = useState('');
  const [minutesPart, setMinutesPart] = useState('');
  const [numeratorInput, setNumeratorInput] = useState('');
  const [denominatorInput, setDenominatorInput] = useState('');
  const [showCalculator, setShowCalculator] = useState(false);
  const [scopeInput, setScopeInput] = useState('PMMS - Estado (Consolidado)');
  const [recordedByInput, setRecordedByInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Sync baseline inputs when config changes externally (e.g. demo load / reset)
  useEffect(() => {
    setBaselineInput(
      config.baselineValue !== undefined ? String(config.baselineValue) : ''
    );
    if (indicator.subMetrics) {
      const map: Record<string, string> = {};
      for (const sm of indicator.subMetrics) {
        const val = config.baselineSubMetrics?.[sm.id];
        map[sm.id] = val !== undefined ? String(val) : '';
      }
      setBaselineSubInputs(map);
    }
  }, [config.baselineValue, config.baselineSubMetrics, indicator.subMetrics]);

  // Load existing measurement into inputs when activePeriod changes
  const existingForPeriod = history.find((m) => m.period === activePeriod);

  useEffect(() => {
    if (existingForPeriod) {
      if (isMulti && indicator.subMetrics) {
        const map: Record<string, string> = {};
        for (const sm of indicator.subMetrics) {
          const val = existingForPeriod.subMetricValues?.[sm.id];
          map[sm.id] = val !== undefined ? String(val) : '';
        }
        setSubInputs(map);
      } else if (existingForPeriod.value !== null) {
        setValueInput(String(existingForPeriod.value));
        if (indicator.inputHelper === 'hours_minutes') {
          const totalMins = Math.round(existingForPeriod.value * 60);
          setHoursPart(String(Math.floor(totalMins / 60)));
          setMinutesPart(String(totalMins % 60));
        }
      } else {
        setValueInput('');
      }
      setNumeratorInput(
        existingForPeriod.numerator !== undefined
          ? String(existingForPeriod.numerator)
          : ''
      );
      setDenominatorInput(
        existingForPeriod.denominator !== undefined
          ? String(existingForPeriod.denominator)
          : ''
      );
      setScopeInput(existingForPeriod.scope || 'PMMS - Estado (Consolidado)');
      setRecordedByInput(existingForPeriod.recordedBy || '');
      setNotesInput(existingForPeriod.notes || '');
    } else {
      setValueInput('');
      setHoursPart('');
      setMinutesPart('');
      setNumeratorInput('');
      setDenominatorInput('');
      setNotesInput('');
      if (isMulti && indicator.subMetrics) {
        const empty: Record<string, string> = {};
        for (const sm of indicator.subMetrics) empty[sm.id] = '';
        setSubInputs(empty);
      }
    }
  }, [
    activePeriod,
    existingForPeriod,
    isMulti,
    indicator.inputHelper,
    indicator.subMetrics,
  ]);

  useEffect(() => {
    setFeedback(null);
  }, [activePeriod]);

  const handleSaveBaseline = () => {
    if (isMulti && indicator.subMetrics) {
      const nextSub: Record<string, number> = {};
      for (const sm of indicator.subMetrics) {
        const num = parsePtNumber(baselineSubInputs[sm.id] ?? '');
        if (num !== undefined && num > 0) {
          nextSub[sm.id] = num;
        }
      }
      updateIndicatorConfig(indicator.id, { baselineSubMetrics: nextSub });
    } else {
      const parsed = parsePtNumber(baselineInput);
      updateIndicatorConfig(indicator.id, {
        baselineValue: parsed !== undefined && parsed > 0 ? parsed : undefined,
      });
    }
    setBaselineSavedMsg(true);
    setTimeout(() => setBaselineSavedMsg(false), 2200);
  };

  const applyRatioCalculation = (numRaw: string, denRaw: string) => {
    setNumeratorInput(numRaw);
    setDenominatorInput(denRaw);
    const n = parsePtNumber(numRaw);
    const d = parsePtNumber(denRaw);
    if (n !== undefined && d !== undefined && d > 0) {
      if (indicator.inputHelper === 'ratio_percent') {
        const pct = (n / d) * 100;
        setValueInput(pct.toFixed(indicator.decimals));
      } else if (indicator.inputHelper === 'consumption_per_staff') {
        const idx = n / d;
        setValueInput(idx.toFixed(indicator.decimals));
      }
    }
  };

  const applyHoursMinutes = (hRaw: string, mRaw: string) => {
    setHoursPart(hRaw);
    setMinutesPart(mRaw);
    const h = parsePtNumber(hRaw) ?? 0;
    const m = parsePtNumber(mRaw) ?? 0;
    if (hRaw.trim() !== '' || mRaw.trim() !== '') {
      const decimalHours = h + m / 60;
      setValueInput(decimalHours.toFixed(2));
    }
  };

  const handleSubmitMeasurement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePeriod) {
      setFeedback({ type: 'error', text: 'Selecione um período válido.' });
      return;
    }

    if (isMulti && indicator.subMetrics) {
      const parsedSubs: Record<string, number> = {};
      for (const sm of indicator.subMetrics) {
        const val = parsePtNumber(subInputs[sm.id] ?? '');
        if (val === undefined || val < 0) {
          setFeedback({
            type: 'error',
            text: `Informe um valor numérico válido para "${sm.label}".`,
          });
          return;
        }
        parsedSubs[sm.id] = val;
      }

      upsertMeasurement({
        id: existingForPeriod?.id,
        indicatorId: indicator.id,
        period: activePeriod,
        value: null,
        subMetricValues: parsedSubs,
        scope: scopeInput,
        recordedBy: recordedByInput || 'Lançamento Manual',
        notes: notesInput,
      });

      setFeedback({
        type: 'success',
        text: `Medição de ${formatPeriodLabel(activePeriod)} salva com sucesso.`,
      });
      return;
    }

    const parsedVal = parsePtNumber(valueInput);
    if (parsedVal === undefined || parsedVal < 0) {
      setFeedback({
        type: 'error',
        text: 'Informe um valor numérico válido (maior ou igual a zero).',
      });
      return;
    }

    upsertMeasurement({
      id: existingForPeriod?.id,
      indicatorId: indicator.id,
      period: activePeriod,
      value: parsedVal,
      numerator: parsePtNumber(numeratorInput),
      denominator: parsePtNumber(denominatorInput),
      scope: scopeInput,
      recordedBy: recordedByInput || 'Lançamento Manual',
      notes: notesInput,
    });

    setFeedback({
      type: 'success',
      text: `Medição de ${formatPeriodLabel(activePeriod)} salva com sucesso.`,
    });
  };

  const handleLoadHistoryToEdit = (period: string) => {
    if (activePeriods.some((p) => p.code === period)) {
      setPeriodMode('trimestral');
      setSelectedPeriod(period);
    } else {
      setPeriodMode('mensal');
      setCustomMonth(period);
    }
  };

  const liveBaselinePreviewTarget =
    !isMulti && needsBaseline
      ? computeTargetFromBaseline(indicator, parsePtNumber(baselineInput))
      : evaluation.computedTarget;

  return (
    <div
      id={`entry-${indicator.id}`}
      className={`rounded-2xl border bg-white p-5 shadow-2xs transition ${
        isHighlighted
          ? 'border-[#C89B3C] ring-2 ring-[#C89B3C]/30'
          : 'border-slate-200/90'
      }`}
    >
      {/* Indicator Header */}
      <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-start">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-[#0B1F3A] px-2 py-0.5 text-[11px] font-bold text-[#D9B052]">
              {indicator.code}
            </span>
            <StatusBadge status={evaluation.status} compact />
            {config.inPilotScope ? <PilotBadge /> : null}
            <span className="text-[11px] font-medium text-slate-500">
              Responsável: {config.responsibleUnit}
            </span>
          </div>
          <h3 className="mt-2 text-sm font-bold text-slate-900 sm:text-base">
            {indicator.name}
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">
            <strong className="text-slate-800">{indicator.metaLabel}</strong>
            {' · '}
            {evaluation.statusReason}
          </p>
        </div>

        <div className="w-full shrink-0 sm:w-44">
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-500">Progresso</span>
            <span className="tabular-nums font-extrabold text-slate-900">
              {evaluation.progress}%
            </span>
          </div>
          <ProgressBar
            value={evaluation.progress}
            status={evaluation.status}
            height="sm"
          />
          {!isMulti && evaluation.currentValue !== undefined ? (
            <p className="tabular-nums mt-1.5 text-right text-[11px] text-slate-500">
              Atual:{' '}
              <strong className="text-slate-800">
                {formatIndicatorValue(indicator, evaluation.currentValue)}
              </strong>
            </p>
          ) : null}
        </div>
      </div>

      {/* Baseline Section (for % Increase / % Reduction rules) */}
      {needsBaseline ? (
        <div className="mt-4 rounded-xl border border-amber-200/80 bg-amber-50/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-amber-950">
                Linha de Base (Referência {config.baselineYear}) — Cálculo da
                Meta Relativa
              </p>
              <p className="text-[11px] text-amber-800/90">
                Esta meta exige um valor de referência inicial para calcular
                automaticamente o alvo {activeCycle.endYear} ({indicator.metaLabel}).
              </p>
            </div>
            <button
              type="button"
              onClick={handleSaveBaseline}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-800 cursor-pointer"
            >
              {baselineSavedMsg ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Base Salva
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  Salvar Base
                </>
              )}
            </button>
          </div>

          {isMulti && indicator.subMetrics ? (
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {indicator.subMetrics.map((sm) => {
                const baseNum = parsePtNumber(baselineSubInputs[sm.id] ?? '');
                const calcTarget =
                  baseNum && baseNum > 0
                    ? baseNum * (1 + (indicator.targetPercentChange ?? 10) / 100)
                    : undefined;
                return (
                  <div key={sm.id}>
                    <label className="block text-[11px] font-semibold text-slate-700">
                      Base {config.baselineYear} — {sm.label}
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={baselineSubInputs[sm.id] ?? ''}
                      onChange={(e) =>
                        setBaselineSubInputs((prev) => ({
                          ...prev,
                          [sm.id]: e.target.value,
                        }))
                      }
                      placeholder="Ex: 125000"
                      className="tabular-nums mt-1 w-full rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
                    />
                    <p className="tabular-nums mt-1 text-[11px] text-amber-900">
                      Alvo (+10%):{' '}
                      <strong>
                        {calcTarget !== undefined
                          ? formatNumber(calcTarget, 0)
                          : '—'}
                      </strong>
                    </p>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700">
                  Valor de Referência ({config.baselineYear}) — {indicator.unit}
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={baselineInput}
                  onChange={(e) => setBaselineInput(e.target.value)}
                  placeholder={
                    indicator.inputHelper === 'currency_brl'
                      ? 'Ex: 18500000'
                      : 'Informe a linha de base'
                  }
                  className="tabular-nums mt-1 w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>
              <div className="rounded-lg border border-amber-200 bg-white px-3 py-2">
                <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Meta {activeCycle.endYear} Calculada Automaticamente
                </span>
                <span className="tabular-nums text-sm font-extrabold text-emerald-700">
                  {liveBaselinePreviewTarget !== undefined
                    ? formatIndicatorValue(indicator, liveBaselinePreviewTarget)
                    : 'Preencha a linha de base'}
                </span>
              </div>
            </div>
          )}
        </div>
      ) : null}

      {/* Verification Status Callout for Existing Period */}
      {existingForPeriod?.verificationStatus === 'returned' ? (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <div>
            <p className="font-bold">
              Medição devolvida para correção por{' '}
              {existingForPeriod.verifiedBy || 'PM-2 / DPE'}
            </p>
            <p className="mt-0.5 text-[11px] text-rose-800">
              {existingForPeriod.verificationNotes ||
                'Revise o valor apurado ou as evidências e salve novamente para reencaminhar à fila de verificação.'}
            </p>
          </div>
        </div>
      ) : existingForPeriod?.verificationStatus === 'verified' ? (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-[11px] text-emerald-900">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <span>
            Período validado por{' '}
            <strong>{existingForPeriod.verifiedBy || 'PM-2 / DPE'}</strong>. Ao
            atualizar, o lançamento retornará ao status{' '}
            <strong>Aguardando Verificação</strong>.
          </span>
        </div>
      ) : null}

      {/* Measurement Entry Form */}
      <form onSubmit={handleSubmitMeasurement} className="mt-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
            {existingForPeriod
              ? `Editando Medição (${formatPeriodLabel(activePeriod)})`
              : 'Lançar Nova Medição'}
          </p>

          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setPeriodMode('trimestral')}
              className={`rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                periodMode === 'trimestral'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Trimestral
            </button>
            <button
              type="button"
              onClick={() => setPeriodMode('mensal')}
              className={`rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                periodMode === 'mensal'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Mensal
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          {/* Period Field */}
          <div className="md:col-span-4">
            <label className="block text-xs font-semibold text-slate-700">
              Período de Referência
            </label>
            {periodMode === 'trimestral' ? (
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
              >
                {activePeriods.map((p) => {
                  const hasEntry = history.some((m) => m.period === p.code);
                  return (
                    <option key={p.code} value={p.code}>
                      {p.label} {hasEntry ? '✓ (lançado)' : ''}
                    </option>
                  );
                })}
              </select>
            ) : (
              <input
                type="month"
                value={customMonth}
                onChange={(e) => setCustomMonth(e.target.value)}
                min={`${activeCycle.startYear}-01`}
                max={`${activeCycle.endYear}-12`}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
              />
            )}
          </div>

          {/* Primary Value Input(s) */}
          {isMulti && indicator.subMetrics ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:col-span-8">
              {indicator.subMetrics.map((sm) => (
                <div key={sm.id}>
                  <label className="block text-xs font-semibold text-slate-700">
                    {sm.label}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={subInputs[sm.id] ?? ''}
                    onChange={(e) =>
                      setSubInputs((prev) => ({
                        ...prev,
                        [sm.id]: e.target.value,
                      }))
                    }
                    placeholder="Quantidade apurada"
                    className="tabular-nums mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="md:col-span-8">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-slate-700">
                  Valor Apurado ({indicator.unit})
                </label>
                {indicator.inputHelper === 'ratio_percent' ||
                indicator.inputHelper === 'consumption_per_staff' ? (
                  <button
                    type="button"
                    onClick={() => setShowCalculator((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 hover:underline cursor-pointer"
                  >
                    <Calculator className="h-3.5 w-3.5" />
                    {showCalculator
                      ? 'Ocultar calculadora'
                      : 'Calcular automaticamente'}
                  </button>
                ) : null}
              </div>

              {indicator.inputHelper === 'hours_minutes' ? (
                <div className="mt-1 grid grid-cols-3 gap-2">
                  <div className="relative">
                    <input
                      type="number"
                      min={0}
                      value={hoursPart}
                      onChange={(e) =>
                        applyHoursMinutes(e.target.value, minutesPart)
                      }
                      placeholder="Horas"
                      className="tabular-nums w-full rounded-xl border border-slate-300 bg-white py-2 pr-8 pl-3 text-xs font-semibold text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
                    />
                    <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[11px] text-slate-400">
                      h
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      min={0}
                      max={59}
                      value={minutesPart}
                      onChange={(e) =>
                        applyHoursMinutes(hoursPart, e.target.value)
                      }
                      placeholder="Min"
                      className="tabular-nums w-full rounded-xl border border-slate-300 bg-white py-2 pr-10 pl-3 text-xs font-semibold text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
                    />
                    <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[11px] text-slate-400">
                      min
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-700">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    <span className="tabular-nums font-bold">
                      {parsePtNumber(valueInput) !== undefined
                        ? formatHoursFromDecimal(parsePtNumber(valueInput)!)
                        : '—'}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="relative mt-1">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={valueInput}
                    onChange={(e) => setValueInput(e.target.value)}
                    placeholder={`Informe o valor em ${indicator.unit}`}
                    className="tabular-nums w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
                  />
                  {indicator.inputHelper === 'currency_brl' &&
                  parsePtNumber(valueInput) !== undefined ? (
                    <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[11px] font-semibold text-emerald-700">
                      {formatCurrencyBRL(parsePtNumber(valueInput)!)}
                    </span>
                  ) : null}
                </div>
              )}

              {/* Contextual Ratio / Consumption Calculator */}
              {showCalculator &&
              (indicator.inputHelper === 'ratio_percent' ||
                indicator.inputHelper === 'consumption_per_staff') ? (
                <div className="mt-2.5 grid grid-cols-1 gap-2 rounded-xl border border-sky-200 bg-sky-50/70 p-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-sky-950">
                      {indicator.numeratorLabel || 'Numerador'}
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={numeratorInput}
                      onChange={(e) =>
                        applyRatioCalculation(e.target.value, denominatorInput)
                      }
                      placeholder="Ex: 15"
                      className="tabular-nums mt-1 w-full rounded-lg border border-sky-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-sky-950">
                      {indicator.denominatorLabel || 'Denominador'}
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={denominatorInput}
                      onChange={(e) =>
                        applyRatioCalculation(numeratorInput, e.target.value)
                      }
                      placeholder="Ex: 20"
                      className="tabular-nums mt-1 w-full rounded-lg border border-sky-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
                    />
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Metadata & Notes Row */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <label className="block text-[11px] font-semibold text-slate-600">
              Abrangência / OPM
            </label>
            <input
              type="text"
              value={scopeInput}
              onChange={(e) => setScopeInput(e.target.value)}
              placeholder="Ex: PMMS - Estado / 1º BPM"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-[11px] font-semibold text-slate-600">
              Responsável pelo Registro
            </label>
            <input
              type="text"
              value={recordedByInput}
              onChange={(e) => setRecordedByInput(e.target.value)}
              placeholder="Responsável ou Seção"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
            />
          </div>
          <div className="md:col-span-5">
            <label className="block text-[11px] font-semibold text-slate-600">
              Observações / Evidências (BCG, Relatório, NUP)
            </label>
            <input
              type="text"
              value={notesInput}
              onChange={(e) => setNotesInput(e.target.value)}
              placeholder="Opcional: fonte dos dados, justificativa ou ação corretiva"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
            />
          </div>
        </div>

        {/* Submit & Feedback */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div>
            {feedback ? (
              <p
                className={`text-xs font-semibold ${
                  feedback.type === 'success'
                    ? 'text-emerald-700'
                    : 'text-red-600'
                }`}
              >
                {feedback.text}
              </p>
            ) : null}
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#102A4C] cursor-pointer"
          >
            <Save className="h-3.5 w-3.5 text-[#D9B052]" />
            {existingForPeriod ? 'Atualizar Medição' : 'Salvar Medição'}
          </button>
        </div>
      </form>

      {/* Compact History for this Indicator */}
      {history.length > 0 ? (
        <div className="mt-5 border-t border-slate-100 pt-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Medições Registradas ({history.length})
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {[...history].reverse().map((m) => (
              <div
                key={m.id}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs"
              >
                <span className="font-bold text-slate-700">
                  {formatPeriodLabel(m.period, true)}:
                </span>
                <span className="tabular-nums font-semibold text-[#0B1F3A]">
                  {isMulti && m.subMetricValues
                    ? `${Object.values(m.subMetricValues)
                        .map((v) => formatNumber(v, 0))
                        .join(' / ')}`
                    : formatIndicatorValue(indicator, m.value)}
                </span>
                <VerificationBadge status={m.verificationStatus} compact />
                <button
                  type="button"
                  onClick={() => handleLoadHistoryToEdit(m.period)}
                  className="rounded p-1 text-slate-400 transition hover:bg-white hover:text-slate-800 cursor-pointer"
                  title="Editar este lançamento"
                >
                  <Pencil className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteMeasurement(m.id)}
                  className="rounded p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  title="Excluir este lançamento"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
