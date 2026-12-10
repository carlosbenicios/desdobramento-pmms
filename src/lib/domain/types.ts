export type BscPerspective =
  | 'sociedade'
  | 'processos'
  | 'pessoas'
  | 'orcamento';

export type TargetRuleType =
  | 'max_threshold'
  | 'percentage_target'
  | 'min_target'
  | 'percent_increase'
  | 'percent_reduction';

export type InputHelperType =
  | 'none'
  | 'ratio_percent'
  | 'hours_minutes'
  | 'consumption_per_staff'
  | 'currency_brl'
  | 'multi_metric';

export type DataSourceMode = 'manual' | 'database' | 'api' | 'spreadsheet';

export type MeasurementFrequency = 'Mensal' | 'Trimestral' | 'Semestral' | 'Anual';

export type EvaluationStatus =
  | 'achieved'
  | 'on_track'
  | 'warning'
  | 'critical'
  | 'pending';

export type VerificationStatus = 'pending_review' | 'verified' | 'returned';

export type CycleStatus = 'vigente' | 'planejamento' | 'encerrado';

export interface StrategicCycle {
  id: string;
  name: string;
  shortName: string;
  startYear: number;
  endYear: number;
  baselineYear: number;
  normativeRef: string;
  status: CycleStatus;
}

export interface SubMetricDefinition {
  id: string;
  label: string;
  unit: string;
}

export interface StrategicInitiative {
  code: string;
  description: string;
}

export interface IndicatorDefinition {
  id: string;
  objectiveId: string;
  code: string;
  name: string;
  metaLabel: string;
  ruleType: TargetRuleType;
  /** Used by max_threshold, percentage_target, min_target */
  targetValue?: number;
  /** Magnitude in % for percent_increase (+X%) or percent_reduction (-X%) */
  targetPercentChange?: number;
  unit: string;
  decimals: number;
  inputHelper: InputHelperType;
  numeratorLabel?: string;
  denominatorLabel?: string;
  subMetrics?: SubMetricDefinition[];
  defaultResponsible: string;
  defaultFrequency: MeasurementFrequency;
  suggestedFutureSource: string;
}

export interface StrategicObjective {
  id: string;
  number: number;
  code: string;
  title: string;
  perspective: BscPerspective;
  initiatives: StrategicInitiative[];
  indicators: IndicatorDefinition[];
}

export interface MeasurementRecord {
  id: string;
  /** Strategic cycle identifier (default 'DDE-2026-2027') */
  cycleId: string;
  indicatorId: string;
  /** Sortable reference period code, e.g. '2026-Q1', '2026-Q2', '2026-03' */
  period: string;
  /** Numeric value for standard indicators (null when multi_metric) */
  value: number | null;
  /** Values keyed by SubMetricDefinition.id for multi_metric indicators */
  subMetricValues?: Record<string, number>;
  /** Optional helper fields stored for transparency */
  numerator?: number;
  denominator?: number;
  notes?: string;
  scope?: string;
  recordedBy?: string;
  recordedAt: string;
  sourceMode: DataSourceMode;
  /** PM-2 / DPE verification workflow (Art. 3º, Inciso II) */
  verificationStatus: VerificationStatus;
  verifiedBy?: string;
  verifiedAt?: string;
  verificationNotes?: string;
}

export interface IndicatorConfig {
  indicatorId: string;
  baselineYear: number;
  baselineValue?: number;
  baselineSubMetrics?: Record<string, number>;
  responsibleUnit: string;
  frequency: MeasurementFrequency;
  sourceMode: DataSourceMode;
  futureSourceNotes: string;
  /** Whether indicator is part of the active PoC Pilot sample */
  inPilotScope: boolean;
}

export interface StrategicStoreState {
  schemaVersion: number;
  isDemoData: boolean;
  updatedAt: string;
  activeCycleId: string;
  cycles: StrategicCycle[];
  /** Cycle-scoped configs keyed by cycleId -> indicatorId */
  cycleConfigs: Record<string, Record<string, IndicatorConfig>>;
  /** Legacy alias kept synced with active cycle for backwards compatibility */
  configs: Record<string, IndicatorConfig>;
  measurements: MeasurementRecord[];
}

export interface SubMetricEvaluation {
  id: string;
  label: string;
  unit: string;
  baseline?: number;
  current?: number;
  computedTarget?: number;
  deltaPercent?: number;
  progress: number;
  status: EvaluationStatus;
}

export interface IndicatorEvaluation {
  indicator: IndicatorDefinition;
  config: IndicatorConfig;
  latestMeasurement?: MeasurementRecord;
  previousMeasurement?: MeasurementRecord;
  history: MeasurementRecord[];
  status: EvaluationStatus;
  /** 0 to 100 normalized progress toward the cycle goal */
  progress: number;
  currentValue?: number;
  baselineValue?: number;
  computedTarget?: number;
  /** Actual % change relative to baseline (for increase/reduction rules) */
  deltaPercent?: number;
  /** Trend compared to previous measurement ('improving' | 'declining' | 'stable' | 'none') */
  trend: 'improving' | 'declining' | 'stable' | 'none';
  statusReason: string;
  missingBaseline: boolean;
  subMetricEvaluations?: SubMetricEvaluation[];
}

export interface ObjectiveEvaluation {
  objective: StrategicObjective;
  indicators: IndicatorEvaluation[];
  averageProgress: number;
  measuredCount: number;
  totalCount: number;
  achievedCount: number;
  onTrackCount: number;
  warningCount: number;
  criticalCount: number;
  pendingCount: number;
  overallStatus: EvaluationStatus;
}

export interface ReferencePeriodOption {
  code: string;
  label: string;
  shortLabel: string;
  year: number;
  kind: 'trimestral' | 'mensal';
}
