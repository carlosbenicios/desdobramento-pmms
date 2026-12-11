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

export type OrgUnitLevel =
  | 'estrategico'
  | 'setorial'
  | 'operacional'
  | 'subunidade';

/** Classificação oficial do Organograma PMMS — Lei Complementar nº 190/2014 */
export type OrganogramGroup =
  | 'direcao'
  | 'direcao_setorial'
  | 'apoio'
  | 'execucao';

export interface OrgUnit {
  id: string;
  code: string;
  name: string;
  level: OrgUnitLevel;
  organogramGroup: OrganogramGroup;
  /** True para os 13 Grandes Comandos (CPM, CPA-1..7, CPE, CPFron, CPAmb, CPRv, CPRur) */
  isGrandeComando?: boolean;
  parentId?: string;
  headerTitle: string;
  commanderTitle: string;
}

export type UserRole =
  | 'dpe_admin'
  | 'pm2_auditor'
  | 'gestor_tatico'
  | 'executor';

export interface SimulatedUser {
  id: string;
  name: string;
  rankAndName: string;
  matricula: string;
  role: UserRole;
  unitId: string;
}

/** PDCL / Cadeia de Valor Público (Macrofase III das Diretrizes PEI/PMMS) */
export type PdclCategory = 'capacidade' | 'esforco' | 'resultado' | 'impacto';

export type MeasurementNature = 'cumulativa' | 'patamar';

/** Dupla Regra Simples do Motor de Cálculo (Seção 4.1 da Especificação PoC) */
export type CalculationMode = 'regra_a_fases' | 'regra_b_numerica';

export interface AnnualCycleTargets {
  ciclo1: number;
  ciclo2: number;
  ciclo3: number;
  ciclo4: number;
}

export interface InitiativeConfig {
  ieCode: string;
  objectiveId: string;
  /** Peso percentual (%) da IE na composição do OE (soma 100% no OE) */
  weightPercent: number;
  linkedIndicatorId?: string;
}

export interface ObjectiveGovernanceConfig {
  objectiveId: string;
  /** Unidade Gestora Titular ("Dona do OE") */
  ownerUnitId: string;
  /** Metas acumuladas previstas nos 4 Ciclos Anuais de Gestão (total 100%) */
  cycleTargets: AnnualCycleTargets;
}

export interface StrategicMapAsset {
  title: string;
  imageDataUrl?: string;
  uploadedAt?: string;
  uploadedBy?: string;
}

export type PlanKind = 'setorial' | 'operacional';

export type PlanStatus =
  | 'rascunho'
  | 'aguardando_homologacao'
  | 'homologado'
  | 'devolvido';

export type ExecutionMethod = '5w2h' | 'okr';

export interface PlanIndicator {
  id: string;
  code: string;
  name: string;
  unit: string;
  targetValue: number;
  currentValue?: number;
  baselineValue?: number;
  polarity: 'maior_melhor' | 'menor_melhor';
}

export interface OkrKeyResult {
  id: string;
  title: string;
  unit: string;
  startValue: number;
  targetValue: number;
  currentValue: number;
  weightPercent: number;
}

export interface PlanInitiativeAssignment {
  id: string;
  /** Código da Ação Setorial (AS-...) ou Ação Operacional (AO-...) */
  actionCode: string;
  /** Descrição da Ação Setorial (ligada à IE do PEI) ou Ação Operacional (ligada à Ação Setorial) */
  actionTitle: string;
  objectiveId: string;
  ieCode: string;
  indicatorId?: string;
  /** Para Planos Operacionais: elo direto com o Plano Setorial e Ação Setorial de origem */
  parentPlanId?: string;
  parentAssignmentId?: string;
  /** Execução pode ser feita pelo OKR ou 5W2H */
  executionMethod: ExecutionMethod;
  executorUnitId: string;
  executorName: string;
  assignedAt: string;
}

/** Documentos 4 (Plano Setorial) e 5 (Plano Operacional) */
export interface TacticalPlan {
  id: string;
  docCode: string;
  cycleId: string;
  kind: PlanKind;
  unitId: string;
  title: string;
  status: PlanStatus;
  /** Para Planos Operacionais: Plano Setorial principal vinculado */
  parentSectoralPlanId?: string;
  /** Indicadores próprios do Plano Setorial ou do Plano Operacional */
  planIndicators: PlanIndicator[];
  assignments: PlanInitiativeAssignment[];
  createdBy: string;
  createdAt: string;
  submittedAt?: string;
  homologatedBy?: string;
  homologatedAt?: string;
  homologationNotes?: string;
}

export type ActionPlanStatus =
  | 'rascunho'
  | 'aguardando_validacao_gestor'
  | 'em_execucao'
  | 'devolvido_gestor'
  | 'concluido';

export type ActionPhaseStatus =
  | 'pendente'
  | 'em_validacao_n1'
  | 'em_homologacao_n2'
  | 'homologada'
  | 'devolvida';

export interface ActionPhase {
  id: string;
  order: number;
  title: string;
  dueDate: string;
  weightPercent: number;
  expectedDeliverable: string;
  status: ActionPhaseStatus;
}

/** Documento 6 — Plano de Execução (5W2H Faseado OU OKR — Setorial ou Operacional) */
export interface ActionPlan5W2H {
  id: string;
  docCode: string;
  cycleId: string;
  planId: string;
  planKind?: PlanKind;
  assignmentId?: string;
  objectiveId: string;
  ieCode: string;
  indicatorId?: string;
  unitId: string;
  ownerUnitId: string;
  executionMethod: ExecutionMethod;
  /** Campos 5W2H */
  what: string;
  why: string;
  where: string;
  whenStart: string;
  whenEnd: string;
  who: string;
  how: string;
  howMuch: string;
  phases: ActionPhase[];
  /** Campos OKR (quando executionMethod === 'okr') */
  okrObjective?: string;
  keyResults?: OkrKeyResult[];
  status: ActionPlanStatus;
  createdBy: string;
  createdAt: string;
  approvedByGestor?: string;
  approvedAtGestor?: string;
  gestorNotes?: string;
}

export type EvidenceWorkflowStatus =
  | 'em_validacao_n1'
  | 'em_homologacao_n2'
  | 'homologado'
  | 'devolvido';

export type EvidenceMaterialType =
  | 'BCG'
  | 'DOE'
  | 'Termo de Recebimento'
  | 'Obra Concluída'
  | 'Certificado / Capacitação'
  | 'Sistema em Produção'
  | 'Relatório Estatístico';

export interface ValidationHistoryEntry {
  step:
    | 'submissao'
    | 'validacao_n1'
    | 'homologacao_n2'
    | 'devolucao'
    | 'parecer_pm2';
  actorName: string;
  actorRole: UserRole;
  unitName: string;
  timestamp: string;
  notes?: string;
}

/** Documento 7 — Relatório de Evidências */
export interface EvidenceReport {
  id: string;
  docCode: string;
  cycleId: string;
  actionPlanId: string;
  objectiveId: string;
  ieCode: string;
  indicatorId?: string;
  phaseId?: string;
  unitId: string;
  ownerUnitId: string;
  period: string;
  executionSummary: string;
  successFactors: string;
  difficultiesGargalos: string;
  institutionalLearning: string;
  materialType: EvidenceMaterialType;
  materialReference: string;
  materialUrl?: string;
  attachmentName?: string;
  numericValue?: number;
  numericNumerator?: number;
  numericDenominator?: number;
  status: EvidenceWorkflowStatus;
  submittedBy: string;
  submittedAt: string;
  validatedN1By?: string;
  validatedN1At?: string;
  validatedN1Notes?: string;
  homologatedN2By?: string;
  homologatedN2At?: string;
  homologatedN2Notes?: string;
  pm2AuditOpinion?: string;
  pm2AuditedBy?: string;
  pm2AuditedAt?: string;
  validationTrail: ValidationHistoryEntry[];
}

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
  /** True para as 41 IEs priorizadas na Portaria Normativa 002/2025 (DDE 2026–2027) */
  inDde2026?: boolean;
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
  /** Ficha Técnica obrigatória (Doc 3 / Macrofase III PEI) */
  pdclCategory: PdclCategory;
  nature: MeasurementNature;
  calculationMode: CalculationMode;
  annualTargets: AnnualCycleTargets;
  linkedIeCode?: string;
  formulaDescription?: string;
}

export interface StrategicStoreState {
  schemaVersion: number;
  isDemoData: boolean;
  updatedAt: string;
  activeCycleId: string;
  activeUserId: string;
  cycles: StrategicCycle[];
  /** Cycle-scoped configs keyed by cycleId -> indicatorId */
  cycleConfigs: Record<string, Record<string, IndicatorConfig>>;
  /** Legacy alias kept synced with active cycle for backwards compatibility */
  configs: Record<string, IndicatorConfig>;
  measurements: MeasurementRecord[];
  /** Doc 1 — Mapa Estratégico Institucional */
  strategicMap: StrategicMapAsset;
  /** Doc 2 — Titularidade ("Dono do OE") e metas dos 4 Ciclos Anuais */
  objectiveGovernance: Record<string, ObjectiveGovernanceConfig>;
  /** Doc 2 — Pesos percentuais (%) e vínculo de indicador por IE */
  initiativeConfigs: Record<string, InitiativeConfig>;
  /** Docs 4 & 5 — Planos Setoriais e Operacionais */
  tacticalPlans: TacticalPlan[];
  /** Doc 6 — Planos de Ação 5W2H Faseados */
  actionPlans: ActionPlan5W2H[];
  /** Doc 7 — Relatórios de Evidências (Fluxo de Dupla Validação) */
  evidenceReports: EvidenceReport[];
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
