import {
  DEFAULT_CYCLE_ID,
  PERSPECTIVE_META,
  PERSPECTIVE_ORDER,
  PILOT_PRESET_IDS,
  REFERENCE_PERIODS,
  STRATEGIC_OBJECTIVES,
} from './portaria-002-2025';
import type {
  BscPerspective,
  EvaluationStatus,
  IndicatorConfig,
  IndicatorDefinition,
  IndicatorEvaluation,
  MeasurementRecord,
  ObjectiveEvaluation,
  StrategicStoreState,
  SubMetricEvaluation,
  VerificationStatus,
} from './types';

export const VERIFICATION_META: Record<
  VerificationStatus,
  {
    label: string;
    shortLabel: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
  }
> = {
  verified: {
    label: 'Validado (PM-2/DPE)',
    shortLabel: 'Validado',
    bgClass: 'bg-emerald-50',
    textClass: 'text-emerald-800',
    borderClass: 'border-emerald-200',
  },
  pending_review: {
    label: 'Pendente de Verificação',
    shortLabel: 'Pendente Verif.',
    bgClass: 'bg-amber-50',
    textClass: 'text-amber-800',
    borderClass: 'border-amber-200',
  },
  returned: {
    label: 'Devolvido p/ Ajuste',
    shortLabel: 'Devolvido',
    bgClass: 'bg-red-50',
    textClass: 'text-red-800',
    borderClass: 'border-red-200',
  },
};

export const STATUS_META: Record<
  EvaluationStatus,
  {
    label: string;
    shortLabel: string;
    color: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
    dotClass: string;
  }
> = {
  achieved: {
    label: 'Meta Atingida',
    shortLabel: 'Atingida',
    color: '#059669',
    bgClass: 'bg-emerald-50',
    textClass: 'text-emerald-800',
    borderClass: 'border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  on_track: {
    label: 'Em Evolução',
    shortLabel: 'Em Evolução',
    color: '#2563EB',
    bgClass: 'bg-blue-50',
    textClass: 'text-blue-800',
    borderClass: 'border-blue-200',
    dotClass: 'bg-blue-500',
  },
  warning: {
    label: 'Atenção',
    shortLabel: 'Atenção',
    color: '#D97706',
    bgClass: 'bg-amber-50',
    textClass: 'text-amber-800',
    borderClass: 'border-amber-200',
    dotClass: 'bg-amber-500',
  },
  critical: {
    label: 'Crítico',
    shortLabel: 'Crítico',
    color: '#DC2626',
    bgClass: 'bg-red-50',
    textClass: 'text-red-800',
    borderClass: 'border-red-200',
    dotClass: 'bg-red-500',
  },
  pending: {
    label: 'Sem Medição',
    shortLabel: 'Pendente',
    color: '#64748B',
    bgClass: 'bg-slate-100',
    textClass: 'text-slate-600',
    borderClass: 'border-slate-200',
    dotClass: 'bg-slate-400',
  },
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function formatNumber(value: number, decimals = 2): string {
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatCurrencyBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatHoursFromDecimal(hours: number): string {
  const totalMinutes = Math.round(hours * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${h}h ${String(m).padStart(2, '0')}min`;
}

export function formatIndicatorValue(
  indicator: IndicatorDefinition,
  value: number | undefined | null
): string {
  if (value === undefined || value === null || Number.isNaN(value)) {
    return '—';
  }
  if (indicator.inputHelper === 'currency_brl') {
    return formatCurrencyBRL(value);
  }
  if (indicator.inputHelper === 'hours_minutes') {
    return formatHoursFromDecimal(value);
  }
  if (indicator.unit === '%') {
    return `${formatNumber(value, indicator.decimals)}%`;
  }
  if (indicator.unit === '% absenteísmo') {
    return `${formatNumber(value, indicator.decimals)}%`;
  }
  return `${formatNumber(value, indicator.decimals)} ${indicator.unit}`.trim();
}

export function formatPeriodLabel(periodCode: string, short = false): string {
  const found = REFERENCE_PERIODS.find((p) => p.code === periodCode);
  if (found) return short ? found.shortLabel : found.label;
  // Support any YYYY-Q[1-4] period for multi-cycle
  const quarterMatch = /^(\d{4})-Q([1-4])$/.exec(periodCode);
  if (quarterMatch) {
    const [, year, q] = quarterMatch;
    return short ? `${q}º Tri/${year.slice(2)}` : `${q}º Trimestre / ${year}`;
  }
  // Support custom YYYY-MM periods gracefully
  const monthMatch = /^(\d{4})-(\d{2})$/.exec(periodCode);
  if (monthMatch) {
    const months = [
      'Jan',
      'Fev',
      'Mar',
      'Abr',
      'Mai',
      'Jun',
      'Jul',
      'Ago',
      'Set',
      'Out',
      'Nov',
      'Dez',
    ];
    const mIdx = Number(monthMatch[2]) - 1;
    const mName = months[mIdx] ?? monthMatch[2];
    return short ? `${mName}/${monthMatch[1].slice(2)}` : `${mName}/${monthMatch[1]}`;
  }
  return periodCode;
}

export function requiresBaseline(indicator: IndicatorDefinition): boolean {
  return (
    indicator.ruleType === 'percent_increase' ||
    indicator.ruleType === 'percent_reduction'
  );
}

export function isLowerBetter(indicator: IndicatorDefinition): boolean {
  return (
    indicator.ruleType === 'max_threshold' ||
    indicator.ruleType === 'percent_reduction'
  );
}

export function computeTargetFromBaseline(
  indicator: IndicatorDefinition,
  baseline: number | undefined
): number | undefined {
  if (
    indicator.ruleType === 'max_threshold' ||
    indicator.ruleType === 'percentage_target' ||
    indicator.ruleType === 'min_target'
  ) {
    return indicator.targetValue;
  }
  if (baseline === undefined || baseline <= 0 || !indicator.targetPercentChange) {
    return undefined;
  }
  if (indicator.ruleType === 'percent_increase') {
    return baseline * (1 + indicator.targetPercentChange / 100);
  }
  if (indicator.ruleType === 'percent_reduction') {
    return baseline * (1 - indicator.targetPercentChange / 100);
  }
  return undefined;
}

function evaluateSinglePercentIncrease(
  baseline: number | undefined,
  current: number | undefined,
  pctChange: number
): {
  computedTarget?: number;
  deltaPercent?: number;
  progress: number;
  status: EvaluationStatus;
  reason: string;
  missingBaseline: boolean;
} {
  if (current === undefined) {
    return {
      progress: 0,
      status: 'pending',
      reason: 'Aguardando lançamento de medição.',
      missingBaseline: baseline === undefined || baseline <= 0,
    };
  }
  if (baseline === undefined || baseline <= 0) {
    return {
      progress: 0,
      status: 'pending',
      reason: `Informe a Linha de Base (2025) para calcular a meta (+${pctChange}%).`,
      missingBaseline: true,
    };
  }
  const computedTarget = baseline * (1 + pctChange / 100);
  const deltaPercent = ((current - baseline) / baseline) * 100;

  if (current >= computedTarget) {
    return {
      computedTarget,
      deltaPercent,
      progress: 100,
      status: 'achieved',
      reason: `Aumento de +${formatNumber(deltaPercent, 1)}% frente à base (meta: +${pctChange}%).`,
      missingBaseline: false,
    };
  }
  if (current <= baseline) {
    const status: EvaluationStatus = deltaPercent < -2 ? 'critical' : 'warning';
    return {
      computedTarget,
      deltaPercent,
      progress: 0,
      status,
      reason:
        deltaPercent < 0
          ? `Queda de ${formatNumber(deltaPercent, 1)}% em relação à linha de base.`
          : 'Sem avanço frente à linha de base até o momento.',
      missingBaseline: false,
    };
  }
  const ratio = (current - baseline) / (computedTarget - baseline);
  const progress = clamp(Math.round(ratio * 100), 1, 99);
  const status: EvaluationStatus =
    progress >= 60 ? 'on_track' : progress >= 25 ? 'warning' : 'critical';

  return {
    computedTarget,
    deltaPercent,
    progress,
    status,
    reason: `Crescimento atual de +${formatNumber(deltaPercent, 1)}% (meta: +${pctChange}%).`,
    missingBaseline: false,
  };
}

export function evaluateIndicator(
  indicator: IndicatorDefinition,
  config: IndicatorConfig,
  allMeasurements: MeasurementRecord[],
  upToPeriod?: string
): IndicatorEvaluation {
  const history = allMeasurements
    .filter(
      (m) =>
        m.indicatorId === indicator.id &&
        (!upToPeriod || m.period <= upToPeriod)
    )
    .toSorted((a, b) => a.period.localeCompare(b.period));

  const latestMeasurement = history[history.length - 1];
  const previousMeasurement =
    history.length >= 2 ? history[history.length - 2] : undefined;

  // Special handling for multi_metric (IND-05.1: Redes Sociais)
  if (indicator.inputHelper === 'multi_metric' && indicator.subMetrics) {
    const pct = indicator.targetPercentChange ?? 10;
    const subEvals: SubMetricEvaluation[] = indicator.subMetrics.map((sm) => {
      const base = config.baselineSubMetrics?.[sm.id];
      const curr = latestMeasurement?.subMetricValues?.[sm.id];
      const res = evaluateSinglePercentIncrease(base, curr, pct);
      return {
        id: sm.id,
        label: sm.label,
        unit: sm.unit,
        baseline: base,
        current: curr,
        computedTarget: res.computedTarget,
        deltaPercent: res.deltaPercent,
        progress: res.progress,
        status: res.status,
      };
    });

    const missingBaseline = subEvals.some(
      (s) => s.baseline === undefined || s.baseline <= 0
    );

    if (!latestMeasurement) {
      return {
        indicator,
        config,
        history,
        status: 'pending',
        progress: 0,
        trend: 'none',
        statusReason: 'Aguardando lançamento das métricas de redes sociais.',
        missingBaseline,
        subMetricEvaluations: subEvals,
      };
    }

    const avgProgress = Math.round(
      subEvals.reduce((sum, s) => sum + s.progress, 0) / subEvals.length
    );

    const allAchieved = subEvals.every((s) => s.status === 'achieved');
    const anyPending = subEvals.some((s) => s.status === 'pending');
    const anyCritical = subEvals.some((s) => s.status === 'critical');
    const anyWarning = subEvals.some((s) => s.status === 'warning');

    let status: EvaluationStatus;
    let statusReason: string;
    if (allAchieved) {
      status = 'achieved';
      statusReason = `Todas as 3 métricas atingiram aumento mínimo de +${pct}%.`;
    } else if (anyPending && subEvals.every((s) => s.status === 'pending')) {
      status = 'pending';
      statusReason =
        'Informe a Linha de Base (2025) de cada métrica para apurar a meta.';
    } else if (anyCritical) {
      status = 'critical';
      statusReason = 'Uma ou mais métricas estão em situação crítica frente à meta de +10%.';
    } else if (anyWarning || anyPending) {
      status = 'warning';
      statusReason = 'Evolução parcial entre as 3 métricas de engajamento.';
    } else {
      status = 'on_track';
      statusReason = 'As 3 métricas evoluem positivamente rumo à meta de +10%.';
    }

    // Trend comparing average progress with previous measurement
    let trend: IndicatorEvaluation['trend'] = 'none';
    if (previousMeasurement?.subMetricValues && latestMeasurement.subMetricValues) {
      let improved = 0;
      let declined = 0;
      for (const sm of indicator.subMetrics) {
        const cur = latestMeasurement.subMetricValues[sm.id];
        const prev = previousMeasurement.subMetricValues[sm.id];
        if (cur !== undefined && prev !== undefined) {
          if (cur > prev) improved++;
          else if (cur < prev) declined++;
        }
      }
      if (improved > declined) trend = 'improving';
      else if (declined > improved) trend = 'declining';
      else trend = 'stable';
    }

    const achievedSubCount = subEvals.filter((s) => s.status === 'achieved').length;
    if (!allAchieved && achievedSubCount > 0) {
      statusReason = `${achievedSubCount} de ${subEvals.length} métricas atingiram +${pct}%.`;
    }

    return {
      indicator,
      config,
      latestMeasurement,
      previousMeasurement,
      history,
      status,
      progress: avgProgress,
      trend,
      statusReason,
      missingBaseline,
      subMetricEvaluations: subEvals,
    };
  }

  // Standard single-value indicators
  const currentValue =
    latestMeasurement && latestMeasurement.value !== null
      ? latestMeasurement.value
      : undefined;
  const previousValue =
    previousMeasurement && previousMeasurement.value !== null
      ? previousMeasurement.value
      : undefined;
  const baselineValue = config.baselineValue;
  const computedTarget = computeTargetFromBaseline(indicator, baselineValue);

  let trend: IndicatorEvaluation['trend'] = 'none';
  if (currentValue !== undefined && previousValue !== undefined) {
    if (Math.abs(currentValue - previousValue) < 1e-6) {
      trend = 'stable';
    } else if (isLowerBetter(indicator)) {
      trend = currentValue < previousValue ? 'improving' : 'declining';
    } else {
      trend = currentValue > previousValue ? 'improving' : 'declining';
    }
  }

  if (currentValue === undefined) {
    return {
      indicator,
      config,
      history,
      status: 'pending',
      progress: 0,
      baselineValue,
      computedTarget,
      trend: 'none',
      statusReason: 'Aguardando lançamento de medição manual.',
      missingBaseline:
        requiresBaseline(indicator) &&
        (baselineValue === undefined || baselineValue <= 0),
    };
  }

  // Rule 1: max_threshold (lower than targetValue)
  if (indicator.ruleType === 'max_threshold') {
    const target = indicator.targetValue ?? 0;
    if (currentValue < target) {
      return {
        indicator,
        config,
        latestMeasurement,
        previousMeasurement,
        history,
        status: 'achieved',
        progress: 100,
        currentValue,
        baselineValue,
        computedTarget: target,
        trend,
        statusReason: `Abaixo do teto estabelecido (${formatIndicatorValue(indicator, target)}).`,
        missingBaseline: false,
      };
    }
    const excessRatio = target > 0 ? (currentValue - target) / target : 1;
    const progress = clamp(Math.round((target / currentValue) * 90), 5, 92);
    const status: EvaluationStatus = excessRatio <= 0.15 ? 'warning' : 'critical';
    return {
      indicator,
      config,
      latestMeasurement,
      previousMeasurement,
      history,
      status,
      progress,
      currentValue,
      baselineValue,
      computedTarget: target,
      trend,
      statusReason:
        status === 'warning'
          ? `Acima do teto em ${formatNumber(excessRatio * 100, 1)}% — requer ajuste.`
          : `Ultrapassou o limite em ${formatNumber(excessRatio * 100, 1)}% — nível crítico.`,
      missingBaseline: false,
    };
  }

  // Rule 2 & 3: percentage_target or min_target (higher or equal to targetValue)
  if (
    indicator.ruleType === 'percentage_target' ||
    indicator.ruleType === 'min_target'
  ) {
    const target = indicator.targetValue ?? 100;
    const progress =
      target > 0 ? clamp(Math.round((currentValue / target) * 100), 0, 100) : 0;

    let status: EvaluationStatus;
    let statusReason: string;
    if (currentValue >= target) {
      status = 'achieved';
      statusReason = `Meta atingida (${formatIndicatorValue(indicator, currentValue)} de ${formatIndicatorValue(indicator, target)}).`;
    } else if (progress >= 70) {
      status = 'on_track';
      statusReason = `${progress}% da meta concluída — evolução consistente.`;
    } else if (progress >= 40) {
      status = 'warning';
      statusReason = `${progress}% da meta concluída — atenção ao ritmo de entrega.`;
    } else {
      status = 'critical';
      statusReason = `${progress}% da meta concluída — abaixo do ritmo esperado.`;
    }

    return {
      indicator,
      config,
      latestMeasurement,
      previousMeasurement,
      history,
      status,
      progress,
      currentValue,
      baselineValue,
      computedTarget: target,
      trend,
      statusReason,
      missingBaseline: false,
    };
  }

  // Rule 4: percent_increase
  if (indicator.ruleType === 'percent_increase') {
    const pct = indicator.targetPercentChange ?? 5;
    const res = evaluateSinglePercentIncrease(baselineValue, currentValue, pct);
    return {
      indicator,
      config,
      latestMeasurement,
      previousMeasurement,
      history,
      status: res.status,
      progress: res.progress,
      currentValue,
      baselineValue,
      computedTarget: res.computedTarget,
      deltaPercent: res.deltaPercent,
      trend,
      statusReason: res.reason,
      missingBaseline: res.missingBaseline,
    };
  }

  // Rule 5: percent_reduction
  const pct = indicator.targetPercentChange ?? 5;
  if (baselineValue === undefined || baselineValue <= 0) {
    return {
      indicator,
      config,
      latestMeasurement,
      previousMeasurement,
      history,
      status: 'pending',
      progress: 0,
      currentValue,
      baselineValue,
      trend,
      statusReason: `Informe a Linha de Base (2025) para calcular a meta (-${pct}%).`,
      missingBaseline: true,
    };
  }

  const target = baselineValue * (1 - pct / 100);
  const deltaPercent = ((currentValue - baselineValue) / baselineValue) * 100;

  if (currentValue <= target) {
    return {
      indicator,
      config,
      latestMeasurement,
      previousMeasurement,
      history,
      status: 'achieved',
      progress: 100,
      currentValue,
      baselineValue,
      computedTarget: target,
      deltaPercent,
      trend,
      statusReason: `Redução de ${formatNumber(Math.abs(deltaPercent), 1)}% frente à base (meta: -${pct}%).`,
      missingBaseline: false,
    };
  }
  if (currentValue >= baselineValue) {
    const status: EvaluationStatus = deltaPercent > 2 ? 'critical' : 'warning';
    return {
      indicator,
      config,
      latestMeasurement,
      previousMeasurement,
      history,
      status,
      progress: 0,
      currentValue,
      baselineValue,
      computedTarget: target,
      deltaPercent,
      trend,
      statusReason:
        deltaPercent > 0
          ? `Aumento de +${formatNumber(deltaPercent, 1)}% frente à base (meta é reduzir ${pct}%).`
          : 'Sem redução registrada em relação à linha de base.',
      missingBaseline: false,
    };
  }
  const ratio = (baselineValue - currentValue) / (baselineValue - target);
  const progress = clamp(Math.round(ratio * 100), 1, 99);
  const status: EvaluationStatus =
    progress >= 60 ? 'on_track' : progress >= 25 ? 'warning' : 'critical';

  return {
    indicator,
    config,
    latestMeasurement,
    previousMeasurement,
    history,
    status,
    progress,
    currentValue,
    baselineValue,
    computedTarget: target,
    deltaPercent,
    trend,
    statusReason: `Redução parcial de ${formatNumber(Math.abs(deltaPercent), 1)}% (meta: -${pct}%).`,
    missingBaseline: false,
  };
}

export interface EvaluationFilterOptions {
  upToPeriod?: string;
  cycleId?: string;
  pilotOnly?: boolean;
  verifiedOnly?: boolean;
}

const DEFAULT_PILOT_SET = new Set(PILOT_PRESET_IDS.estratificado);

export function evaluateAllObjectives(
  state: StrategicStoreState,
  options?: string | EvaluationFilterOptions
): ObjectiveEvaluation[] {
  const opts: EvaluationFilterOptions =
    typeof options === 'string' ? { upToPeriod: options } : (options ?? {});
  const cycleId = opts.cycleId || state.activeCycleId || DEFAULT_CYCLE_ID;
  const activeCycle = state.cycles?.find((c) => c.id === cycleId);
  const configsForCycle = state.cycleConfigs?.[cycleId] ?? state.configs;

  const cycleMeasurements = state.measurements.filter((m) => {
    const mCycle = m.cycleId || DEFAULT_CYCLE_ID;
    if (mCycle !== cycleId) return false;
    if (opts.verifiedOnly && m.verificationStatus !== 'verified') return false;
    return true;
  });

  const results: ObjectiveEvaluation[] = [];

  for (const objective of STRATEGIC_OBJECTIVES) {
    const candidateIndicators = objective.indicators
      .map((ind) => {
        const cfg: IndicatorConfig = configsForCycle[ind.id] ?? {
          indicatorId: ind.id,
          baselineYear: activeCycle?.baselineYear ?? 2025,
          responsibleUnit: ind.defaultResponsible,
          frequency: ind.defaultFrequency,
          sourceMode: 'manual',
          futureSourceNotes: ind.suggestedFutureSource,
          inPilotScope: DEFAULT_PILOT_SET.has(ind.id),
        };
        return { ind, cfg };
      })
      .filter(({ cfg }) => (!opts.pilotOnly ? true : cfg.inPilotScope));

    if (candidateIndicators.length === 0) continue;

    const indicators = candidateIndicators.map(({ ind, cfg }) =>
      evaluateIndicator(ind, cfg, cycleMeasurements, opts.upToPeriod)
    );

    let achievedCount = 0;
    let onTrackCount = 0;
    let warningCount = 0;
    let criticalCount = 0;
    let pendingCount = 0;
    let measuredProgressSum = 0;

    for (const ev of indicators) {
      if (ev.status === 'achieved') achievedCount++;
      else if (ev.status === 'on_track') onTrackCount++;
      else if (ev.status === 'warning') warningCount++;
      else if (ev.status === 'critical') criticalCount++;
      else pendingCount++;

      if (ev.status !== 'pending') {
        measuredProgressSum += ev.progress;
      }
    }

    const totalCount = indicators.length;
    const measuredCount = totalCount - pendingCount;
    const averageProgress =
      measuredCount > 0 ? Math.round(measuredProgressSum / measuredCount) : 0;

    let overallStatus: EvaluationStatus = 'pending';
    if (measuredCount === 0) {
      overallStatus = 'pending';
    } else if (achievedCount === totalCount) {
      overallStatus = 'achieved';
    } else if (criticalCount > 0) {
      overallStatus = 'critical';
    } else if (warningCount > 0 || averageProgress < 70) {
      overallStatus = 'warning';
    } else {
      overallStatus = 'on_track';
    }

    results.push({
      objective,
      indicators,
      averageProgress,
      measuredCount,
      totalCount,
      achievedCount,
      onTrackCount,
      warningCount,
      criticalCount,
      pendingCount,
      overallStatus,
    });
  }

  return results;
}

export interface DashboardSummary {
  totalObjectives: number;
  totalIndicators: number;
  measuredIndicators: number;
  achievedCount: number;
  onTrackCount: number;
  warningCount: number;
  criticalCount: number;
  pendingCount: number;
  overallProgress: number;
  perspectiveBreakdown: Array<{
    perspective: BscPerspective;
    label: string;
    shortLabel: string;
    color: string;
    averageProgress: number;
    achievedCount: number;
    measuredCount: number;
    totalCount: number;
    objectivesCount: number;
  }>;
  periodEvolution: Array<{
    period: string;
    label: string;
    averageProgress: number;
    achievedCount: number;
    measuredCount: number;
  }>;
}

export function buildDashboardSummary(
  state: StrategicStoreState,
  objectiveEvaluations: ObjectiveEvaluation[],
  options?: Omit<EvaluationFilterOptions, 'upToPeriod'>
): DashboardSummary {
  const cycleId = options?.cycleId || state.activeCycleId || DEFAULT_CYCLE_ID;
  const allEvals = objectiveEvaluations.flatMap((o) => o.indicators);
  const totalIndicators = allEvals.length;

  let achievedCount = 0;
  let onTrackCount = 0;
  let warningCount = 0;
  let criticalCount = 0;
  let pendingCount = 0;
  let measuredSum = 0;

  for (const ev of allEvals) {
    if (ev.status === 'achieved') achievedCount++;
    else if (ev.status === 'on_track') onTrackCount++;
    else if (ev.status === 'warning') warningCount++;
    else if (ev.status === 'critical') criticalCount++;
    else pendingCount++;

    if (ev.status !== 'pending') {
      measuredSum += ev.progress;
    }
  }

  const measuredIndicators = totalIndicators - pendingCount;
  const overallProgress =
    measuredIndicators > 0 ? Math.round(measuredSum / measuredIndicators) : 0;

  const perspectiveBreakdown = PERSPECTIVE_ORDER.map((persp) => {
    const meta = PERSPECTIVE_META[persp];
    const objs = objectiveEvaluations.filter(
      (o) => o.objective.perspective === persp
    );
    const inds = objs.flatMap((o) => o.indicators);
    const measured = inds.filter((i) => i.status !== 'pending');
    const achieved = inds.filter((i) => i.status === 'achieved').length;
    const avg =
      measured.length > 0
        ? Math.round(
            measured.reduce((acc, i) => acc + i.progress, 0) / measured.length
          )
        : 0;

    return {
      perspective: persp,
      label: meta.label,
      shortLabel: meta.shortLabel,
      color: meta.accentColor,
      averageProgress: avg,
      achievedCount: achieved,
      measuredCount: measured.length,
      totalCount: inds.length,
      objectivesCount: objs.length,
    };
  });

  // Distinct periods in the active cycle & scope
  const visibleIndicatorIds = new Set(allEvals.map((e) => e.indicator.id));
  const distinctPeriods = Array.from(
    new Set(
      state.measurements
        .filter((m) => {
          if ((m.cycleId || DEFAULT_CYCLE_ID) !== cycleId) return false;
          if (!visibleIndicatorIds.has(m.indicatorId)) return false;
          if (options?.verifiedOnly && m.verificationStatus !== 'verified') {
            return false;
          }
          return true;
        })
        .map((m) => m.period)
    )
  ).toSorted((a, b) => a.localeCompare(b));

  const periodEvolution = distinctPeriods.map((period) => {
    const evalsAtPeriod = evaluateAllObjectives(state, {
      ...options,
      cycleId,
      upToPeriod: period,
    }).flatMap((o) => o.indicators);
    const measured = evalsAtPeriod.filter((i) => i.status !== 'pending');
    const achieved = evalsAtPeriod.filter((i) => i.status === 'achieved').length;
    const avg =
      measured.length > 0
        ? Math.round(
            measured.reduce((acc, i) => acc + i.progress, 0) / measured.length
          )
        : 0;
    return {
      period,
      label: formatPeriodLabel(period, true),
      averageProgress: avg,
      achievedCount: achieved,
      measuredCount: measured.length,
    };
  });

  return {
    totalObjectives: objectiveEvaluations.length,
    totalIndicators,
    measuredIndicators,
    achievedCount,
    onTrackCount,
    warningCount,
    criticalCount,
    pendingCount,
    overallProgress,
    perspectiveBreakdown,
    periodEvolution,
  };
}
