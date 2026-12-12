import {
  DEFAULT_CYCLE_ID,
  PERSPECTIVE_META,
  PERSPECTIVE_ORDER,
  PILOT_PRESET_IDS,
  REFERENCE_PERIODS,
  STRATEGIC_OBJECTIVES,
} from './portaria-002-2025';
import {
  getDefaultPdclForIndicator,
  getDescendantUnitIds,
  PMMS_ORG_UNITS,
} from './org-hierarchy';
import type {
  ActionPlan5W2H,
  BscPerspective,
  EvaluationStatus,
  EvidenceReport,
  IndicatorConfig,
  IndicatorDefinition,
  IndicatorEvaluation,
  MeasurementRecord,
  ObjectiveEvaluation,
  OkrKeyResult,
  OrgUnit,
  PlanIndicator,
  PlanStatus,
  StrategicStoreState,
  SubMetricEvaluation,
  TacticalPlan,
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
          pdclCategory: getDefaultPdclForIndicator(ind),
          nature: ind.ruleType === 'max_threshold' ? 'patamar' : 'cumulativa',
          calculationMode: 'regra_b_numerica',
          annualTargets: { ciclo1: 25, ciclo2: 50, ciclo3: 75, ciclo4: 100 },
        };
        return { ind, cfg };
      })
      .filter(({ cfg }) => (!opts.pilotOnly ? true : cfg.inPilotScope));

    if (candidateIndicators.length === 0) continue;

    const indicators = candidateIndicators.map(({ ind, cfg }) => {
      const numericEval = evaluateIndicator(
        ind,
        cfg,
        cycleMeasurements,
        opts.upToPeriod
      );
      // Regra A: se o indicador estiver em modo Fases/Entregáveis e houver 5W2H vinculado no ciclo
      if (cfg.calculationMode === 'regra_a_fases') {
        const linkedPlans = (state.actionPlans ?? []).filter(
          (p) =>
            p.cycleId === cycleId &&
            p.indicatorId === ind.id &&
            p.status !== 'rascunho' &&
            p.status !== 'devolvido_gestor'
        );
        if (linkedPlans.length > 0 && numericEval.status === 'pending') {
          const avgPhaseProgress = Math.round(
            linkedPlans.reduce((acc, p) => acc + evaluateActionPlanProgress(p), 0) /
              linkedPlans.length
          );
          const status: EvaluationStatus =
            avgPhaseProgress >= 100
              ? 'achieved'
              : avgPhaseProgress >= 70
              ? 'on_track'
              : avgPhaseProgress >= 35
              ? 'warning'
              : avgPhaseProgress > 0
              ? 'critical'
              : 'pending';
          return {
            ...numericEval,
            progress: avgPhaseProgress,
            status,
            statusReason: `Regra A (Fases 5W2H): ${avgPhaseProgress}% concluído e homologado em ${linkedPlans.length} plano(s) de ação.`,
          };
        }
      }
      return numericEval;
    });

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

/**
 * Calcula o atingimento (0–100%) de um Indicador próprio de Plano Setorial ou Operacional.
 */
export function evaluatePlanIndicatorProgress(ind: PlanIndicator): number {
  if (ind.currentValue === undefined || !Number.isFinite(ind.currentValue)) {
    return 0;
  }
  if (ind.polarity === 'menor_melhor') {
    if (ind.currentValue <= ind.targetValue) return 100;
    const base = ind.baselineValue ?? ind.targetValue * 1.4;
    if (base <= ind.targetValue) {
      return clamp(Math.round((ind.targetValue / Math.max(0.0001, ind.currentValue)) * 90), 5, 95);
    }
    const ratio = (base - ind.currentValue) / (base - ind.targetValue);
    return clamp(Math.round(ratio * 100), 0, 99);
  }
  if (ind.targetValue <= 0) return 0;
  const start = ind.baselineValue ?? 0;
  if (start > 0 && ind.targetValue > start) {
    const ratio = (ind.currentValue - start) / (ind.targetValue - start);
    return clamp(Math.round(ratio * 100), 0, 100);
  }
  return clamp(Math.round((ind.currentValue / ind.targetValue) * 100), 0, 100);
}

/**
 * Calcula o atingimento (0–100%) de um Resultado-Chave (KR) individual.
 */
export function evaluateSingleKeyResultProgress(kr: OkrKeyResult): number {
  const deltaTarget = kr.targetValue - kr.startValue;
  if (Math.abs(deltaTarget) < 1e-6) {
    return kr.currentValue >= kr.targetValue ? 100 : 0;
  }
  const ratio = (kr.currentValue - kr.startValue) / deltaTarget;
  return clamp(Math.round(ratio * 100), 0, 100);
}

/**
 * Calcula o atingimento ponderado (0–100%) de um OKR a partir de seus Key Results.
 */
export function evaluateOkrProgress(keyResults: OkrKeyResult[]): number {
  if (!keyResults || keyResults.length === 0) return 0;
  const totalWeight = keyResults.reduce(
    (sum, kr) => sum + Math.max(0, kr.weightPercent),
    0
  );
  if (totalWeight <= 0) {
    const avg =
      keyResults.reduce((sum, kr) => sum + evaluateSingleKeyResultProgress(kr), 0) /
      keyResults.length;
    return clamp(Math.round(avg), 0, 100);
  }
  const weighted = keyResults.reduce(
    (sum, kr) =>
      sum +
      (evaluateSingleKeyResultProgress(kr) * Math.max(0, kr.weightPercent)) /
        totalWeight,
    0
  );
  return clamp(Math.round(weighted), 0, 100);
}

/**
 * Execução (Doc 6):
 * - Modo 5W2H (Regra A): soma dos pesos (%) das fases homologadas (Nível 2 — DPE).
 * - Modo OKR: média ponderada do atingimento dos Resultados-Chave (Key Results).
 */
export function evaluateActionPlanProgress(plan: ActionPlan5W2H): number {
  if (plan.executionMethod === 'okr' && plan.keyResults && plan.keyResults.length > 0) {
    return evaluateOkrProgress(plan.keyResults);
  }
  if (!plan.phases || plan.phases.length === 0) return 0;
  const sum = plan.phases
    .filter((ph) => ph.status === 'homologada')
    .reduce((acc, ph) => acc + ph.weightPercent, 0);
  return clamp(Math.round(sum), 0, 100);
}

export interface InitiativeDrillDownItem {
  ieCode: string;
  description: string;
  weightPercent: number;
  linkedIndicator?: IndicatorEvaluation;
  actionPlans: Array<{
    plan: ActionPlan5W2H;
    phaseProgress: number;
  }>;
  evidenceReports: EvidenceReport[];
  combinedProgress: number;
}

export interface ObjectiveDrillDownData {
  objectiveEvaluation: ObjectiveEvaluation;
  ownerUnitId: string;
  annualCycles: Array<{
    cycleNumber: 1 | 2 | 3 | 4;
    label: string;
    year: number;
    plannedPercent: number;
    actualPercent: number;
  }>;
  monthlySeries: Array<{
    monthIndex: number;
    monthLabel: string;
    periodCode: string;
    averageProgress: number;
    measuredCount: number;
  }>;
  initiatives: InitiativeDrillDownItem[];
  tacticalPlans: TacticalPlan[];
}

const MONTH_SHORT_PT = [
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

/**
 * Constrói os dados estruturados dos 5 Níveis de Drill-Down (Seção 5.1 da Especificação PoC):
 * Nível 1 (Mapa) -> Nível 2 (OE 4 Ciclos) -> Nível 3 (OE Ciclo Atual) -> Nível 4 (Mensal) -> Nível 5 (IE/5W2H/Evidências)
 */
export function buildObjectiveDrillDown(
  state: StrategicStoreState,
  objectiveEval: ObjectiveEvaluation,
  cycleId: string
): ObjectiveDrillDownData {
  const { objective } = objectiveEval;
  const activeCycle =
    state.cycles.find((c) => c.id === cycleId) ?? state.cycles[0];
  const baseYear = activeCycle?.startYear ?? 2026;
  const gov = state.objectiveGovernance?.[objective.id];
  const targets = gov?.cycleTargets ?? {
    ciclo1: 25,
    ciclo2: 50,
    ciclo3: 75,
    ciclo4: 100,
  };

  // Nível 2: 4 Ciclos Anuais de Gestão (previsto vs realizado acumulado no quadriênio)
  const currentAvg = objectiveEval.averageProgress;
  const annualCycles: ObjectiveDrillDownData['annualCycles'] = [
    {
      cycleNumber: 1,
      label: `Ciclo 1 (${baseYear})`,
      year: baseYear,
      plannedPercent: targets.ciclo1,
      actualPercent: Math.min(100, Math.round((currentAvg * targets.ciclo1) / Math.max(1, targets.ciclo1) * 0.42 + (currentAvg > 0 ? Math.min(currentAvg, targets.ciclo1) : 0) * 0.58)),
    },
    {
      cycleNumber: 2,
      label: `Ciclo 2 (${baseYear + 1})`,
      year: baseYear + 1,
      plannedPercent: targets.ciclo2,
      actualPercent: currentAvg,
    },
    {
      cycleNumber: 3,
      label: `Ciclo 3 (${baseYear + 2})`,
      year: baseYear + 2,
      plannedPercent: targets.ciclo3,
      actualPercent: 0,
    },
    {
      cycleNumber: 4,
      label: `Ciclo 4 (${baseYear + 3})`,
      year: baseYear + 3,
      plannedPercent: targets.ciclo4,
      actualPercent: 0,
    },
  ];
  // Mais fiel: Ciclo 1 mostra o realizado efetivo do 1º ano (ou progresso atual ponderado)
  const q1ToQ4FirstYear = evaluateAllObjectives(state, {
    cycleId,
    upToPeriod: `${baseYear}-Q4`,
  }).find((o) => o.objective.id === objective.id);
  annualCycles[0].actualPercent = q1ToQ4FirstYear?.averageProgress ?? currentAvg;
  const secondYearEval = evaluateAllObjectives(state, {
    cycleId,
    upToPeriod: `${baseYear + 1}-Q4`,
  }).find((o) => o.objective.id === objective.id);
  const hasSecondYearData = state.measurements.some(
    (m) =>
      (m.cycleId || DEFAULT_CYCLE_ID) === cycleId &&
      m.period.startsWith(String(baseYear + 1)) &&
      objective.indicators.some((i) => i.id === m.indicatorId)
  );
  annualCycles[1].actualPercent = hasSecondYearData
    ? (secondYearEval?.averageProgress ?? 0)
    : 0;

  // Nível 4: Comportamento mensal do ano inicial do ciclo (Jan..Dez)
  const monthlySeries: ObjectiveDrillDownData['monthlySeries'] = MONTH_SHORT_PT.map(
    (monthLabel, idx) => {
      const mm = String(idx + 1).padStart(2, '0');
      const quarter = Math.floor(idx / 3) + 1;
      const monthPeriod = `${baseYear}-${mm}`;
      const quarterPeriod = `${baseYear}-Q${quarter}`;

      // Verifica se há medições até aquele mês ou trimestre correspondente
      const hasDirectOrQuarter = state.measurements.some((m) => {
        if ((m.cycleId || DEFAULT_CYCLE_ID) !== cycleId) return false;
        if (!objective.indicators.some((i) => i.id === m.indicatorId)) return false;
        return m.period === monthPeriod || (idx % 3 === 2 && m.period === quarterPeriod);
      });

      const evalAtPoint = evaluateAllObjectives(state, {
        cycleId,
        upToPeriod: idx % 3 === 2 ? quarterPeriod : monthPeriod,
      }).find((o) => o.objective.id === objective.id);

      return {
        monthIndex: idx + 1,
        monthLabel: `${monthLabel}/${String(baseYear).slice(-2)}`,
        periodCode: monthPeriod,
        averageProgress: hasDirectOrQuarter
          ? (evalAtPoint?.averageProgress ?? 0)
          : (evalAtPoint?.measuredCount ?? 0) > 0
          ? (evalAtPoint?.averageProgress ?? 0)
          : 0,
        measuredCount: evalAtPoint?.measuredCount ?? 0,
      };
    }
  );

  // Nível 5: Detalhamento por Iniciativa Estratégica (IE)
  const cycleActionPlans = (state.actionPlans ?? []).filter(
    (p) => p.cycleId === cycleId && p.objectiveId === objective.id
  );
  const cycleEvidences = (state.evidenceReports ?? []).filter(
    (e) => e.cycleId === cycleId && e.objectiveId === objective.id
  );
  const cycleTacticalPlans = (state.tacticalPlans ?? []).filter(
    (p) =>
      p.cycleId === cycleId &&
      p.assignments.some((a) => a.objectiveId === objective.id)
  );

  const initiatives: InitiativeDrillDownItem[] = objective.initiatives.map(
    (ie, idx) => {
      const ieCfg = state.initiativeConfigs?.[ie.code];
      const weightPercent =
        ieCfg?.weightPercent ?? Math.round(100 / Math.max(1, objective.initiatives.length));
      const linkedIndicator =
        objectiveEval.indicators.find(
          (i) => i.indicator.id === ieCfg?.linkedIndicatorId
        ) ??
        objectiveEval.indicators[idx] ??
        objectiveEval.indicators[0];

      const iePlans = cycleActionPlans
        .filter((p) => p.ieCode === ie.code)
        .map((plan) => ({
          plan,
          phaseProgress: evaluateActionPlanProgress(plan),
        }));
      const ieEvidences = cycleEvidences.filter((e) => e.ieCode === ie.code);

      const combinedProgress =
        iePlans.length > 0 &&
        linkedIndicator?.config.calculationMode === 'regra_a_fases'
          ? Math.round(
              iePlans.reduce((acc, p) => acc + p.phaseProgress, 0) /
                iePlans.length
            )
          : linkedIndicator?.progress ?? 0;

      return {
        ieCode: ie.code,
        description: ie.description,
        weightPercent,
        linkedIndicator,
        actionPlans: iePlans,
        evidenceReports: ieEvidences,
        combinedProgress,
      };
    }
  );

  return {
    objectiveEvaluation: objectiveEval,
    ownerUnitId: gov?.ownerUnitId ?? 'DPE',
    annualCycles,
    monthlySeries,
    initiatives,
    tacticalPlans: cycleTacticalPlans,
  };
}

export type PeriodicCadence =
  | 'mensal'
  | 'bimestral'
  | 'trimestral'
  | 'quadrimestral';

export interface PeriodicReportRow {
  objectiveCode: string;
  objectiveTitle: string;
  perspectiveLabel: string;
  previousProgress: number;
  currentProgress: number;
  deltaProgress: number;
  achievedCount: number;
  totalCount: number;
  status: EvaluationStatus;
  homologatedEvidencesCount: number;
}

export interface PeriodicReportSummary {
  cadence: PeriodicCadence;
  cadenceLabel: string;
  levelLabel: string;
  currentPeriodLabel: string;
  previousPeriodLabel: string;
  overallCurrent: number;
  overallPrevious: number;
  overallDelta: number;
  rows: PeriodicReportRow[];
}

export function buildPeriodicReport(
  state: StrategicStoreState,
  cycleId: string,
  cadence: PeriodicCadence,
  currentPeriodCode: string,
  previousPeriodCode?: string
): PeriodicReportSummary {
  const cadenceMeta: Record<
    PeriodicCadence,
    { label: string; levelLabel: string }
  > = {
    mensal: {
      label: 'Relatório Parcial Mensal',
      levelLabel: 'Nível Operacional (OPMs e Subunidades)',
    },
    bimestral: {
      label: 'Relatório Parcial Bimestral',
      levelLabel: 'Nível Setorial (Diretorias e Comandos)',
    },
    trimestral: {
      label: 'Relatório Parcial Trimestral',
      levelLabel: 'Nível Setorial (Diretorias e Comandos)',
    },
    quadrimestral: {
      label: 'Relatório Parcial Quadrimestral',
      levelLabel: 'Nível Estratégico (Comando-Geral / CGEGov)',
    },
  };

  const currentEvals = evaluateAllObjectives(state, {
    cycleId,
    upToPeriod: currentPeriodCode,
  });
  const previousEvals = previousPeriodCode
    ? evaluateAllObjectives(state, { cycleId, upToPeriod: previousPeriodCode })
    : [];
  const prevMap = new Map(previousEvals.map((o) => [o.objective.id, o]));

  const rows: PeriodicReportRow[] = currentEvals.map((cur) => {
    const prev = prevMap.get(cur.objective.id);
    const prevProg = prev?.averageProgress ?? 0;
    const homologatedEvidencesCount = (state.evidenceReports ?? []).filter(
      (e) =>
        e.cycleId === cycleId &&
        e.objectiveId === cur.objective.id &&
        e.status === 'homologado'
    ).length;

    return {
      objectiveCode: cur.objective.code,
      objectiveTitle: cur.objective.title,
      perspectiveLabel: PERSPECTIVE_META[cur.objective.perspective].shortLabel,
      previousProgress: prevProg,
      currentProgress: cur.averageProgress,
      deltaProgress: cur.averageProgress - prevProg,
      achievedCount: cur.achievedCount,
      totalCount: cur.totalCount,
      status: cur.overallStatus,
      homologatedEvidencesCount,
    };
  });

  const overallCurrent =
    rows.length > 0
      ? Math.round(
          rows.reduce((acc, r) => acc + r.currentProgress, 0) / rows.length
        )
      : 0;
  const overallPrevious =
    rows.length > 0
      ? Math.round(
          rows.reduce((acc, r) => acc + r.previousProgress, 0) / rows.length
        )
      : 0;

  return {
    cadence,
    cadenceLabel: cadenceMeta[cadence].label,
    levelLabel: cadenceMeta[cadence].levelLabel,
    currentPeriodLabel: formatPeriodLabel(currentPeriodCode),
    previousPeriodLabel: previousPeriodCode
      ? formatPeriodLabel(previousPeriodCode)
      : 'Sem período anterior',
    overallCurrent,
    overallPrevious,
    overallDelta: overallCurrent - overallPrevious,
    rows,
  };
}

// =============================================================================
// ACOMPANHAMENTO POR COMANDO / DIRETORIA / OPM (ORGANOGRAMA LC Nº 190/2014)
// =============================================================================

export type CommandCategory = 'grandes_comandos' | 'diretorias' | 'apoio';

export type CommandHealthStatus = 'em_dia' | 'atencao' | 'critico' | 'sem_plano';

export const COMMAND_HEALTH_META: Record<
  CommandHealthStatus,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
    dotClass: string;
  }
> = {
  em_dia: {
    label: 'Em Dia',
    shortLabel: 'Em Dia',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    dotClass: 'bg-emerald-500',
  },
  atencao: {
    label: 'Em Evolução / Atenção',
    shortLabel: 'Atenção',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
    dotClass: 'bg-amber-500',
  },
  critico: {
    label: 'Crítico / Atraso',
    shortLabel: 'Crítico',
    badgeClass: 'border-rose-200 bg-rose-50 text-rose-800',
    dotClass: 'bg-rose-500',
  },
  sem_plano: {
    label: 'Sem Plano',
    shortLabel: 'Sem Plano',
    badgeClass: 'border-slate-200 bg-slate-100 text-slate-600',
    dotClass: 'bg-slate-400',
  },
};

export interface SubordinateOpmSummary {
  unit: OrgUnit;
  operationalPlans: TacticalPlan[];
  planStatus: PlanStatus | 'sem_plano';
  indicators: PlanIndicator[];
  indicatorsAvgProgress: number;
  actionPlans: ActionPlan5W2H[];
  count5w2h: number;
  countOkr: number;
  avgExecutionProgress: number;
  evidencesTotal: number;
  evidencesHomologated: number;
  pendingCount: number;
  overduePhasesCount: number;
  healthStatus: CommandHealthStatus;
}

export interface CommandUnitSummary {
  unit: OrgUnit;
  category: CommandCategory;
  ownedObjectiveCodes: string[];
  sectoralPlans: TacticalPlan[];
  sectoralPlanStatus: PlanStatus | 'sem_plano';
  sectoralIndicators: PlanIndicator[];
  sectoralIndicatorsAvg: number;
  subordinates: SubordinateOpmSummary[];
  subordinatesTotal: number;
  subordinatesWithPlan: number;
  subordinatesHomologated: number;
  adhesionPercent: number;
  operationalIndicatorsAvg: number;
  combinedIndicatorsAvg: number;
  allActionPlans: ActionPlan5W2H[];
  count5w2h: number;
  countOkr: number;
  avgExecutionProgress: number;
  allEvidences: EvidenceReport[];
  evidencesHomologated: number;
  pendingApprovalsIda: number;
  pendingValidationsN1: number;
  pendingValidationsN2: number;
  totalPending: number;
  overduePhasesCount: number;
  hasActivity: boolean;
  healthStatus: CommandHealthStatus;
}

function resolveBestPlanStatus(plans: TacticalPlan[]): PlanStatus | 'sem_plano' {
  if (plans.length === 0) return 'sem_plano';
  if (plans.some((p) => p.status === 'homologado')) return 'homologado';
  if (plans.some((p) => p.status === 'aguardando_homologacao')) {
    return 'aguardando_homologacao';
  }
  if (plans.some((p) => p.status === 'devolvido')) return 'devolvido';
  return 'rascunho';
}

function countOverduePhases(plans: ActionPlan5W2H[], refDateIso: string): number {
  let overdue = 0;
  for (const ap of plans) {
    if (ap.executionMethod === 'okr') continue;
    for (const ph of ap.phases ?? []) {
      if (ph.status !== 'homologada' && ph.dueDate && ph.dueDate < refDateIso) {
        overdue++;
      }
    }
  }
  return overdue;
}

export function buildCommandMonitoringSummaries(
  state: StrategicStoreState,
  cycleId: string
): CommandUnitSummary[] {
  const refDateIso = new Date().toISOString().slice(0, 10);
  const cyclePlans = (state.tacticalPlans ?? []).filter(
    (p) => p.cycleId === cycleId
  );
  const cycleActions = (state.actionPlans ?? []).filter(
    (a) => a.cycleId === cycleId
  );
  const cycleEvidences = (state.evidenceReports ?? []).filter(
    (e) => e.cycleId === cycleId
  );

  const unitById = new Map(PMMS_ORG_UNITS.map((u) => [u.id, u]));

  // Precompute owned OE codes per unitId
  const ownedOesByUnit = new Map<string, string[]>();
  for (const oe of STRATEGIC_OBJECTIVES) {
    const ownerId = state.objectiveGovernance?.[oe.id]?.ownerUnitId;
    if (!ownerId) continue;
    const list = ownedOesByUnit.get(ownerId) ?? [];
    list.push(oe.code);
    ownedOesByUnit.set(ownerId, list);
  }

  const commandRoots: Array<{ unit: OrgUnit; category: CommandCategory }> = [
    ...PMMS_ORG_UNITS.filter((u) => u.isGrandeComando).map((unit) => ({
      unit,
      category: 'grandes_comandos' as const,
    })),
    ...PMMS_ORG_UNITS.filter((u) => u.organogramGroup === 'direcao_setorial').map(
      (unit) => ({
        unit,
        category: 'diretorias' as const,
      })
    ),
    ...PMMS_ORG_UNITS.filter((u) => u.organogramGroup === 'apoio').map((unit) => ({
      unit,
      category: 'apoio' as const,
    })),
  ];

  return commandRoots.map(({ unit, category }) => {
    const descendantIds = getDescendantUnitIds(unit.id);
    const subtreeSet = new Set(descendantIds);
    const subUnits = descendantIds
      .filter((id) => id !== unit.id)
      .map((id) => unitById.get(id))
      .filter((u): u is OrgUnit => Boolean(u));

    const sectoralPlans = cyclePlans.filter(
      (p) => p.kind === 'setorial' && p.unitId === unit.id
    );
    const sectoralPlanStatus = resolveBestPlanStatus(sectoralPlans);
    const sectoralIndicators = sectoralPlans.flatMap(
      (p) => p.planIndicators ?? []
    );
    const sectoralIndicatorsAvg =
      sectoralIndicators.length > 0
        ? Math.round(
            sectoralIndicators.reduce(
              (acc, ind) => acc + evaluatePlanIndicatorProgress(ind),
              0
            ) / sectoralIndicators.length
          )
        : 0;

    // Build subordinate OPM / Ensino breakdown
    const subordinates: SubordinateOpmSummary[] = subUnits.map((sub) => {
      const opPlans = cyclePlans.filter(
        (p) => p.kind === 'operacional' && p.unitId === sub.id
      );
      const opIndicators = opPlans.flatMap((p) => p.planIndicators ?? []);
      const opIndAvg =
        opIndicators.length > 0
          ? Math.round(
              opIndicators.reduce(
                (acc, ind) => acc + evaluatePlanIndicatorProgress(ind),
                0
              ) / opIndicators.length
            )
          : 0;

      const subActions = cycleActions.filter((a) => a.unitId === sub.id);
      const subExecAvg =
        subActions.length > 0
          ? Math.round(
              subActions.reduce(
                (acc, ap) => acc + evaluateActionPlanProgress(ap),
                0
              ) / subActions.length
            )
          : 0;

      const subEvidences = cycleEvidences.filter((e) => e.unitId === sub.id);
      const subHomolEv = subEvidences.filter(
        (e) => e.status === 'homologado'
      ).length;
      const subPending =
        opPlans.filter((p) => p.status === 'aguardando_homologacao').length +
        subActions.filter((a) => a.status === 'aguardando_validacao_gestor')
          .length +
        subEvidences.filter(
          (e) =>
            e.status === 'em_validacao_n1' || e.status === 'em_homologacao_n2'
        ).length;
      const subOverdue = countOverduePhases(subActions, refDateIso);
      const planStatus = resolveBestPlanStatus(opPlans);

      let healthStatus: CommandHealthStatus = 'sem_plano';
      if (opPlans.length > 0 || subActions.length > 0) {
        if (subOverdue > 0) healthStatus = 'critico';
        else if (
          planStatus !== 'homologado' ||
          subPending > 0 ||
          (subActions.length > 0 && subExecAvg < 70)
        ) {
          healthStatus = 'atencao';
        } else {
          healthStatus = 'em_dia';
        }
      }

      return {
        unit: sub,
        operationalPlans: opPlans,
        planStatus,
        indicators: opIndicators,
        indicatorsAvgProgress: opIndAvg,
        actionPlans: subActions,
        count5w2h: subActions.filter(
          (a) => (a.executionMethod || '5w2h') === '5w2h'
        ).length,
        countOkr: subActions.filter((a) => a.executionMethod === 'okr').length,
        avgExecutionProgress: subExecAvg,
        evidencesTotal: subEvidences.length,
        evidencesHomologated: subHomolEv,
        pendingCount: subPending,
        overduePhasesCount: subOverdue,
        healthStatus,
      };
    });

    const subordinatesTotal = subordinates.length;
    const subordinatesWithPlan = subordinates.filter(
      (s) => s.operationalPlans.length > 0
    ).length;
    const subordinatesHomologated = subordinates.filter(
      (s) => s.planStatus === 'homologado'
    ).length;

    const adhesionPercent =
      subordinatesTotal > 0
        ? Math.round((subordinatesWithPlan / subordinatesTotal) * 100)
        : sectoralPlans.length > 0
        ? 100
        : 0;

    const allOpIndicators = subordinates.flatMap((s) => s.indicators);
    const operationalIndicatorsAvg =
      allOpIndicators.length > 0
        ? Math.round(
            allOpIndicators.reduce(
              (acc, ind) => acc + evaluatePlanIndicatorProgress(ind),
              0
            ) / allOpIndicators.length
          )
        : 0;

    const allIndicators = [...sectoralIndicators, ...allOpIndicators];
    const combinedIndicatorsAvg =
      allIndicators.length > 0
        ? Math.round(
            allIndicators.reduce(
              (acc, ind) => acc + evaluatePlanIndicatorProgress(ind),
              0
            ) / allIndicators.length
          )
        : 0;

    // Collect all Action Plans & Evidences in this Command's subtree (avoiding duplicates)
    const sectoralPlanIds = new Set(sectoralPlans.map((p) => p.id));
    const allActionPlans = cycleActions.filter(
      (a) => subtreeSet.has(a.unitId) || sectoralPlanIds.has(a.planId)
    );
    const actionPlanIdSet = new Set(allActionPlans.map((a) => a.id));
    const allEvidences = cycleEvidences.filter(
      (e) => subtreeSet.has(e.unitId) || actionPlanIdSet.has(e.actionPlanId)
    );

    const avgExecutionProgress =
      allActionPlans.length > 0
        ? Math.round(
            allActionPlans.reduce(
              (acc, ap) => acc + evaluateActionPlanProgress(ap),
              0
            ) / allActionPlans.length
          )
        : 0;

    const evidencesHomologated = allEvidences.filter(
      (e) => e.status === 'homologado'
    ).length;

    const allSubtreePlans = [
      ...sectoralPlans,
      ...subordinates.flatMap((s) => s.operationalPlans),
    ];
    const pendingApprovalsIda =
      allSubtreePlans.filter((p) => p.status === 'aguardando_homologacao')
        .length +
      allActionPlans.filter((a) => a.status === 'aguardando_validacao_gestor')
        .length;
    const pendingValidationsN1 = allEvidences.filter(
      (e) => e.status === 'em_validacao_n1'
    ).length;
    const pendingValidationsN2 = allEvidences.filter(
      (e) => e.status === 'em_homologacao_n2'
    ).length;
    const totalPending =
      pendingApprovalsIda + pendingValidationsN1 + pendingValidationsN2;
    const overduePhasesCount = countOverduePhases(allActionPlans, refDateIso);

    const hasActivity =
      sectoralPlans.length > 0 ||
      subordinatesWithPlan > 0 ||
      allActionPlans.length > 0;

    let healthStatus: CommandHealthStatus = 'sem_plano';
    if (hasActivity) {
      if (overduePhasesCount > 0) {
        healthStatus = 'critico';
      } else if (
        totalPending > 0 ||
        (subordinatesTotal > 0 && adhesionPercent < 50) ||
        (allActionPlans.length > 0 && avgExecutionProgress < 70)
      ) {
        healthStatus = 'atencao';
      } else {
        healthStatus = 'em_dia';
      }
    }

    return {
      unit,
      category,
      ownedObjectiveCodes: ownedOesByUnit.get(unit.id) ?? [],
      sectoralPlans,
      sectoralPlanStatus,
      sectoralIndicators,
      sectoralIndicatorsAvg,
      subordinates,
      subordinatesTotal,
      subordinatesWithPlan,
      subordinatesHomologated,
      adhesionPercent,
      operationalIndicatorsAvg,
      combinedIndicatorsAvg,
      allActionPlans,
      count5w2h: allActionPlans.filter(
        (a) => (a.executionMethod || '5w2h') === '5w2h'
      ).length,
      countOkr: allActionPlans.filter((a) => a.executionMethod === 'okr').length,
      avgExecutionProgress,
      allEvidences,
      evidencesHomologated,
      pendingApprovalsIda,
      pendingValidationsN1,
      pendingValidationsN2,
      totalPending,
      overduePhasesCount,
      hasActivity,
      healthStatus,
    };
  });
}
