'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  buildDashboardSummary,
  evaluateAllObjectives,
  type DashboardSummary,
} from '@/lib/domain/calculations';
import {
  buildReferencePeriodsForCycle,
  DEFAULT_CYCLE_ID,
  DEFAULT_CYCLES,
  PILOT_PRESET_IDS,
} from '@/lib/domain/portaria-002-2025';
import {
  DEFAULT_USER_ID,
  getOrgUnit,
  ORG_UNIT_MAP,
  SIMULATED_USERS,
} from '@/lib/domain/org-hierarchy';
import type {
  ActionPhase,
  ActionPlan5W2H,
  CycleStatus,
  EvidenceMaterialType,
  EvidenceReport,
  ExecutionMethod,
  IndicatorConfig,
  InitiativeConfig,
  MeasurementRecord,
  ObjectiveEvaluation,
  ObjectiveGovernanceConfig,
  OkrKeyResult,
  OrgUnit,
  PlanIndicator,
  PlanInitiativeAssignment,
  PlanKind,
  ReferencePeriodOption,
  SimulatedUser,
  StrategicCycle,
  StrategicMapAsset,
  StrategicStoreState,
  TacticalPlan,
  VerificationStatus,
} from '@/lib/domain/types';
import {
  parseImportedJson,
  strategicRepository,
} from '@/lib/data/repository';
import {
  createDefaultConfigs,
  createEmptyStoreState,
} from '@/lib/data/seed-demo';

export interface UpsertMeasurementInput {
  id?: string;
  indicatorId: string;
  period: string;
  value: number | null;
  subMetricValues?: Record<string, number>;
  numerator?: number;
  denominator?: number;
  notes?: string;
  scope?: string;
  recordedBy?: string;
}

export interface CreateCycleInput {
  name: string;
  startYear: number;
  endYear: number;
  baselineYear: number;
  normativeRef: string;
  status: CycleStatus;
  copyResponsibleFromActive?: boolean;
}

export interface CreateTacticalPlanInput {
  kind: PlanKind;
  unitId: string;
  title: string;
  parentSectoralPlanId?: string;
  planIndicators?: Array<Omit<PlanIndicator, 'id'>>;
  assignments: Array<{
    actionCode?: string;
    actionTitle: string;
    objectiveId: string;
    ieCode: string;
    indicatorId?: string;
    parentPlanId?: string;
    parentAssignmentId?: string;
    executionMethod: ExecutionMethod;
    executorUnitId: string;
    executorName: string;
  }>;
  submitImmediately?: boolean;
}

export interface CreateActionPlanInput {
  planId: string;
  planKind?: PlanKind;
  assignmentId?: string;
  objectiveId: string;
  ieCode: string;
  indicatorId?: string;
  unitId: string;
  ownerUnitId: string;
  executionMethod: ExecutionMethod;
  what: string;
  why: string;
  where: string;
  whenStart: string;
  whenEnd: string;
  who: string;
  how: string;
  howMuch: string;
  phases: Array<{
    title: string;
    dueDate: string;
    weightPercent: number;
    expectedDeliverable: string;
  }>;
  okrObjective?: string;
  keyResults?: Array<Omit<OkrKeyResult, 'id'>>;
}

export interface SubmitEvidenceInput {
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
}

export interface VerificationStats {
  pendingCount: number;
  verifiedCount: number;
  returnedCount: number;
  totalCount: number;
}

export interface WorkflowPendingStats {
  plansAwaitingHomologation: number;
  actionPlansAwaitingGestor: number;
  evidencesAwaitingN1: number;
  evidencesAwaitingN2: number;
  evidencesHomologated: number;
  totalPendingActions: number;
}

interface StrategicDataContextValue {
  state: StrategicStoreState;
  isHydrated: boolean;
  activeCycle: StrategicCycle;
  activeUser: SimulatedUser;
  activeUserUnit: OrgUnit;
  activePeriods: ReferencePeriodOption[];
  activeConfigs: Record<string, IndicatorConfig>;
  cycleMeasurements: MeasurementRecord[];
  cycleTacticalPlans: TacticalPlan[];
  cycleActionPlans: ActionPlan5W2H[];
  cycleEvidenceReports: EvidenceReport[];
  objectiveEvaluations: ObjectiveEvaluation[];
  summary: DashboardSummary;
  verificationStats: VerificationStats;
  workflowStats: WorkflowPendingStats;
  pilotIndicatorCount: number;
  setActiveUser: (userId: string) => void;
  updateStrategicMap: (patch: Partial<StrategicMapAsset>) => void;
  updateObjectiveGovernance: (
    objectiveId: string,
    patch: Partial<Omit<ObjectiveGovernanceConfig, 'objectiveId'>>
  ) => void;
  updateInitiativeConfig: (
    ieCode: string,
    patch: Partial<Omit<InitiativeConfig, 'ieCode'>>
  ) => void;
  createTacticalPlan: (input: CreateTacticalPlanInput) => TacticalPlan;
  addPlanIndicator: (
    planId: string,
    indicator: Omit<PlanIndicator, 'id'>
  ) => void;
  updatePlanIndicatorValue: (
    planId: string,
    indicatorId: string,
    currentValue: number | undefined
  ) => void;
  submitTacticalPlanForHomologation: (planId: string) => void;
  homologateTacticalPlan: (
    planId: string,
    decision: 'homologado' | 'devolvido',
    notes?: string
  ) => void;
  createActionPlan: (input: CreateActionPlanInput) => ActionPlan5W2H;
  updateOkrKeyResultValue: (
    actionPlanId: string,
    krId: string,
    currentValue: number
  ) => void;
  reviewActionPlan: (
    actionPlanId: string,
    decision: 'em_execucao' | 'devolvido_gestor',
    notes?: string
  ) => void;
  submitEvidenceReport: (input: SubmitEvidenceInput) => EvidenceReport;
  validateEvidenceLevel1: (
    reportId: string,
    decision: 'aprovar' | 'devolver',
    notes?: string
  ) => void;
  homologateEvidenceLevel2: (
    reportId: string,
    decision: 'homologar' | 'devolver',
    notes?: string
  ) => void;
  addPm2AuditOpinion: (reportId: string, opinion: string) => void;
  upsertMeasurement: (input: UpsertMeasurementInput) => void;
  bulkUpsertMeasurements: (inputs: UpsertMeasurementInput[]) => void;
  deleteMeasurement: (measurementId: string) => void;
  verifyMeasurement: (
    measurementId: string,
    status: Exclude<VerificationStatus, 'pending_review'>,
    verifiedBy: string,
    verificationNotes?: string
  ) => void;
  bulkVerifyMeasurements: (measurementIds: string[], verifiedBy: string) => void;
  updateIndicatorConfig: (
    indicatorId: string,
    patch: Partial<Omit<IndicatorConfig, 'indicatorId'>>
  ) => void;
  applyPilotPreset: (preset: 'enxuto' | 'estratificado' | 'todos') => void;
  setActiveCycle: (cycleId: string) => void;
  createCycle: (
    input: CreateCycleInput
  ) => { ok: boolean; cycleId?: string; error?: string };
  resetToEmpty: () => void;
  loadDemoData: () => void;
  importJsonBackup: (rawJson: string) => { ok: boolean; error?: string };
}

const StrategicDataContext = createContext<StrategicDataContextValue | null>(
  null
);

function generateMeasurementId(indicatorId: string, period: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `m-${indicatorId}-${period}-${Date.now().toString(36)}-${rand}`;
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

export function StrategicDataProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [state, setState] = useState<StrategicStoreState>(() =>
    createEmptyStoreState()
  );
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    const loaded = strategicRepository.loadState();
    setState(loaded);
    setIsHydrated(true);
  }, []);

  const persistUpdate = useCallback(
    (updater: (prev: StrategicStoreState) => StrategicStoreState) => {
      setState((prev) => {
        const next = updater(prev);
        strategicRepository.saveState(next);
        return next;
      });
    },
    []
  );

  const activeUser = useMemo(
    () =>
      SIMULATED_USERS.find((u) => u.id === state.activeUserId) ??
      SIMULATED_USERS.find((u) => u.id === DEFAULT_USER_ID) ??
      SIMULATED_USERS[0],
    [state.activeUserId]
  );

  const activeUserUnit = useMemo<OrgUnit>(
    () =>
      getOrgUnit(activeUser.unitId) ??
      ORG_UNIT_MAP.get('DPE') ?? {
        id: 'DPE',
        code: 'DPE',
        name: 'Diretoria de Planejamento Estratégico',
        level: 'setorial' as const,
        organogramGroup: 'direcao_setorial' as const,
        headerTitle: 'PMMS — DIRETORIA DE PLANEJAMENTO ESTRATÉGICO (DPE)',
        commanderTitle: 'Diretor da DPE',
      },
    [activeUser.unitId]
  );

  const setActiveUser = useCallback(
    (userId: string) => {
      if (!SIMULATED_USERS.some((u) => u.id === userId)) return;
      persistUpdate((prev) => ({
        ...prev,
        activeUserId: userId,
        updatedAt: new Date().toISOString(),
      }));
    },
    [persistUpdate]
  );

  const updateStrategicMap = useCallback(
    (patch: Partial<StrategicMapAsset>) => {
      persistUpdate((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        strategicMap: {
          ...prev.strategicMap,
          ...patch,
        },
      }));
    },
    [persistUpdate]
  );

  const updateObjectiveGovernance = useCallback(
    (
      objectiveId: string,
      patch: Partial<Omit<ObjectiveGovernanceConfig, 'objectiveId'>>
    ) => {
      persistUpdate((prev) => {
        const cur = prev.objectiveGovernance[objectiveId] ?? {
          objectiveId,
          ownerUnitId: 'DPE',
          cycleTargets: { ciclo1: 25, ciclo2: 50, ciclo3: 75, ciclo4: 100 },
        };
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          objectiveGovernance: {
            ...prev.objectiveGovernance,
            [objectiveId]: {
              ...cur,
              ...patch,
              objectiveId,
            },
          },
        };
      });
    },
    [persistUpdate]
  );

  const updateInitiativeConfig = useCallback(
    (ieCode: string, patch: Partial<Omit<InitiativeConfig, 'ieCode'>>) => {
      persistUpdate((prev) => {
        const cur = prev.initiativeConfigs[ieCode];
        if (!cur) return prev;
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          initiativeConfigs: {
            ...prev.initiativeConfigs,
            [ieCode]: {
              ...cur,
              ...patch,
              ieCode,
            },
          },
        };
      });
    },
    [persistUpdate]
  );

  // =========================================================================
  // DOCS 4 & 5 — PLANOS SETORIAIS E OPERACIONAIS (COM INDICADORES PRÓPRIOS)
  // =========================================================================
  const createTacticalPlan = useCallback(
    (input: CreateTacticalPlanInput): TacticalPlan => {
      const now = new Date().toISOString();
      const unitCode = getOrgUnit(input.unitId)?.code.replace(/\s+/g, '') || input.unitId;
      const prefix = input.kind === 'setorial' ? 'PS' : 'PO';
      const actionPrefix = input.kind === 'setorial' ? 'AS' : 'AO';
      const seq = String((state.tacticalPlans?.length ?? 0) + 1).padStart(3, '0');
      const year =
        state.cycles.find((c) => c.id === state.activeCycleId)?.startYear ??
        2026;

      const assignments: PlanInitiativeAssignment[] = input.assignments.map(
        (a, idx) => ({
          id: generateId('asg'),
          actionCode:
            a.actionCode?.trim() ||
            `${actionPrefix}-${unitCode}-${String(idx + 1).padStart(2, '0')}`,
          actionTitle: a.actionTitle.trim() || `Ação vinculada à ${a.ieCode}`,
          objectiveId: a.objectiveId,
          ieCode: a.ieCode,
          indicatorId: a.indicatorId,
          parentPlanId: a.parentPlanId,
          parentAssignmentId: a.parentAssignmentId,
          executionMethod: a.executionMethod || '5w2h',
          executorUnitId: a.executorUnitId,
          executorName: a.executorName.trim() || 'Responsável Designado',
          assignedAt: now,
        })
      );

      const planIndicators: PlanIndicator[] = (input.planIndicators ?? []).map(
        (pi, idx) => ({
          ...pi,
          id: generateId('pind'),
          code:
            pi.code.trim() ||
            `IND-${input.kind === 'setorial' ? 'SET' : 'OP'}-${unitCode}-${String(idx + 1).padStart(2, '0')}`,
        })
      );

      const newPlan: TacticalPlan = {
        id: generateId('plan'),
        docCode: `PMMS-${prefix}-${year}-${unitCode}-${seq}`,
        cycleId: state.activeCycleId || DEFAULT_CYCLE_ID,
        kind: input.kind,
        unitId: input.unitId,
        parentSectoralPlanId: input.parentSectoralPlanId,
        title: input.title.trim(),
        status: input.submitImmediately ? 'aguardando_homologacao' : 'rascunho',
        planIndicators,
        assignments,
        createdBy: activeUser.rankAndName,
        createdAt: now,
        submittedAt: input.submitImmediately ? now : undefined,
      };

      persistUpdate((prev) => ({
        ...prev,
        isDemoData: false,
        updatedAt: now,
        tacticalPlans: [newPlan, ...(prev.tacticalPlans ?? [])],
      }));

      return newPlan;
    },
    [state.tacticalPlans, state.cycles, state.activeCycleId, activeUser.rankAndName, persistUpdate]
  );

  const addPlanIndicator = useCallback(
    (planId: string, indicator: Omit<PlanIndicator, 'id'>) => {
      const now = new Date().toISOString();
      persistUpdate((prev) => ({
        ...prev,
        updatedAt: now,
        tacticalPlans: prev.tacticalPlans.map((p) => {
          if (p.id !== planId) return p;
          const unitCode =
            getOrgUnit(p.unitId)?.code.replace(/\s+/g, '') || p.unitId;
          const nextNum = String((p.planIndicators?.length ?? 0) + 1).padStart(
            2,
            '0'
          );
          const nextInd: PlanIndicator = {
            ...indicator,
            id: generateId('pind'),
            code:
              indicator.code.trim() ||
              `IND-${p.kind === 'setorial' ? 'SET' : 'OP'}-${unitCode}-${nextNum}`,
          };
          return {
            ...p,
            planIndicators: [...(p.planIndicators ?? []), nextInd],
          };
        }),
      }));
    },
    [persistUpdate]
  );

  const updatePlanIndicatorValue = useCallback(
    (
      planId: string,
      indicatorId: string,
      currentValue: number | undefined
    ) => {
      const now = new Date().toISOString();
      persistUpdate((prev) => ({
        ...prev,
        updatedAt: now,
        tacticalPlans: prev.tacticalPlans.map((p) =>
          p.id === planId
            ? {
                ...p,
                planIndicators: (p.planIndicators ?? []).map((pi) =>
                  pi.id === indicatorId ? { ...pi, currentValue } : pi
                ),
              }
            : p
        ),
      }));
    },
    [persistUpdate]
  );

  const submitTacticalPlanForHomologation = useCallback(
    (planId: string) => {
      const now = new Date().toISOString();
      persistUpdate((prev) => ({
        ...prev,
        updatedAt: now,
        tacticalPlans: prev.tacticalPlans.map((p) =>
          p.id === planId
            ? { ...p, status: 'aguardando_homologacao', submittedAt: now }
            : p
        ),
      }));
    },
    [persistUpdate]
  );

  const homologateTacticalPlan = useCallback(
    (
      planId: string,
      decision: 'homologado' | 'devolvido',
      notes?: string
    ) => {
      const now = new Date().toISOString();
      persistUpdate((prev) => ({
        ...prev,
        updatedAt: now,
        tacticalPlans: prev.tacticalPlans.map((p) =>
          p.id === planId
            ? {
                ...p,
                status: decision,
                homologatedBy: activeUser.rankAndName,
                homologatedAt: now,
                homologationNotes: notes?.trim() || undefined,
              }
            : p
        ),
      }));
    },
    [activeUser.rankAndName, persistUpdate]
  );

  // =========================================================================
  // DOC 6 — EXECUÇÃO (PLANO 5W2H FASEADO OU OKR — SETORIAL OU OPERACIONAL)
  // =========================================================================
  const createActionPlan = useCallback(
    (input: CreateActionPlanInput): ActionPlan5W2H => {
      const now = new Date().toISOString();
      const unitCode = getOrgUnit(input.unitId)?.code.replace(/\s+/g, '') || input.unitId;
      const seq = String((state.actionPlans?.length ?? 0) + 1).padStart(3, '0');
      const year =
        state.cycles.find((c) => c.id === state.activeCycleId)?.startYear ??
        2026;
      const methodPrefix = input.executionMethod === 'okr' ? 'OKR' : '5W2H';

      const phases: ActionPhase[] = input.phases.map((ph, idx) => ({
        id: generateId('ph'),
        order: idx + 1,
        title: ph.title.trim(),
        dueDate: ph.dueDate,
        weightPercent: ph.weightPercent,
        expectedDeliverable: ph.expectedDeliverable.trim(),
        status: 'pendente',
      }));

      const keyResults: OkrKeyResult[] | undefined =
        input.executionMethod === 'okr' && input.keyResults
          ? input.keyResults.map((kr) => ({
              ...kr,
              id: generateId('kr'),
            }))
          : undefined;

      const newAction: ActionPlan5W2H = {
        id: generateId('pa'),
        docCode: `PMMS-${methodPrefix}-${year}-${unitCode}-${seq}`,
        cycleId: state.activeCycleId || DEFAULT_CYCLE_ID,
        planId: input.planId,
        planKind: input.planKind,
        assignmentId: input.assignmentId,
        objectiveId: input.objectiveId,
        ieCode: input.ieCode,
        indicatorId: input.indicatorId,
        unitId: input.unitId,
        ownerUnitId: input.ownerUnitId,
        executionMethod: input.executionMethod,
        what: input.what.trim(),
        why: input.why.trim(),
        where: input.where.trim(),
        whenStart: input.whenStart,
        whenEnd: input.whenEnd,
        who: input.who.trim() || activeUser.rankAndName,
        how: input.how.trim(),
        howMuch: input.howMuch.trim() || 'Recursos orgânicos da unidade',
        phases,
        okrObjective: input.okrObjective?.trim() || undefined,
        keyResults,
        status: 'aguardando_validacao_gestor',
        createdBy: activeUser.rankAndName,
        createdAt: now,
      };

      persistUpdate((prev) => ({
        ...prev,
        isDemoData: false,
        updatedAt: now,
        actionPlans: [newAction, ...(prev.actionPlans ?? [])],
      }));

      return newAction;
    },
    [state.actionPlans, state.cycles, state.activeCycleId, activeUser.rankAndName, persistUpdate]
  );

  const updateOkrKeyResultValue = useCallback(
    (actionPlanId: string, krId: string, currentValue: number) => {
      const now = new Date().toISOString();
      persistUpdate((prev) => ({
        ...prev,
        updatedAt: now,
        actionPlans: prev.actionPlans.map((ap) =>
          ap.id === actionPlanId && ap.keyResults
            ? {
                ...ap,
                keyResults: ap.keyResults.map((kr) =>
                  kr.id === krId ? { ...kr, currentValue } : kr
                ),
              }
            : ap
        ),
      }));
    },
    [persistUpdate]
  );

  const reviewActionPlan = useCallback(
    (
      actionPlanId: string,
      decision: 'em_execucao' | 'devolvido_gestor',
      notes?: string
    ) => {
      const now = new Date().toISOString();
      persistUpdate((prev) => ({
        ...prev,
        updatedAt: now,
        actionPlans: prev.actionPlans.map((ap) =>
          ap.id === actionPlanId
            ? {
                ...ap,
                status: decision,
                approvedByGestor: activeUser.rankAndName,
                approvedAtGestor: now,
                gestorNotes: notes?.trim() || undefined,
              }
            : ap
        ),
      }));
    },
    [activeUser.rankAndName, persistUpdate]
  );

  // =========================================================================
  // DOC 7 — RELATÓRIO DE EVIDÊNCIAS + DUPLA VALIDAÇÃO N1/N2 + PM-2 ("VOLTA")
  // =========================================================================
  const submitEvidenceReport = useCallback(
    (input: SubmitEvidenceInput): EvidenceReport => {
      const now = new Date().toISOString();
      const seq = String((state.evidenceReports?.length ?? 0) + 1).padStart(
        3,
        '0'
      );
      const year =
        state.cycles.find((c) => c.id === state.activeCycleId)?.startYear ??
        2026;

      const report: EvidenceReport = {
        id: generateId('ev'),
        docCode: `PMMS-RE-${year}-${seq}`,
        cycleId: state.activeCycleId || DEFAULT_CYCLE_ID,
        actionPlanId: input.actionPlanId,
        objectiveId: input.objectiveId,
        ieCode: input.ieCode,
        indicatorId: input.indicatorId,
        phaseId: input.phaseId,
        unitId: input.unitId,
        ownerUnitId: input.ownerUnitId,
        period: input.period,
        executionSummary: input.executionSummary.trim(),
        successFactors: input.successFactors.trim(),
        difficultiesGargalos: input.difficultiesGargalos.trim(),
        institutionalLearning: input.institutionalLearning.trim(),
        materialType: input.materialType,
        materialReference: input.materialReference.trim(),
        materialUrl: input.materialUrl?.trim() || undefined,
        attachmentName: input.attachmentName?.trim() || undefined,
        numericValue: input.numericValue,
        numericNumerator: input.numericNumerator,
        numericDenominator: input.numericDenominator,
        status: 'em_validacao_n1',
        submittedBy: activeUser.rankAndName,
        submittedAt: now,
        validationTrail: [
          {
            step: 'submissao',
            actorName: activeUser.rankAndName,
            actorRole: activeUser.role,
            unitName: activeUserUnit.code,
            timestamp: now,
            notes: 'Relatório de Evidências submetido para Validação Nível 1 (Gestor do OE).',
          },
        ],
      };

      persistUpdate((prev) => ({
        ...prev,
        isDemoData: false,
        updatedAt: now,
        evidenceReports: [report, ...(prev.evidenceReports ?? [])],
        actionPlans: prev.actionPlans.map((ap) =>
          ap.id === input.actionPlanId && input.phaseId
            ? {
                ...ap,
                phases: ap.phases.map((ph) =>
                  ph.id === input.phaseId
                    ? { ...ph, status: 'em_validacao_n1' }
                    : ph
                ),
              }
            : ap
        ),
      }));

      return report;
    },
    [
      state.evidenceReports,
      state.cycles,
      state.activeCycleId,
      activeUser,
      activeUserUnit.code,
      persistUpdate,
    ]
  );

  const validateEvidenceLevel1 = useCallback(
    (reportId: string, decision: 'aprovar' | 'devolver', notes?: string) => {
      const now = new Date().toISOString();
      persistUpdate((prev) => {
        const target = prev.evidenceReports.find((r) => r.id === reportId);
        if (!target) return prev;
        const nextStatus =
          decision === 'aprovar' ? 'em_homologacao_n2' : 'devolvido';
        const nextPhaseStatus =
          decision === 'aprovar' ? 'em_homologacao_n2' : 'devolvida';

        return {
          ...prev,
          updatedAt: now,
          evidenceReports: prev.evidenceReports.map((r) =>
            r.id === reportId
              ? {
                  ...r,
                  status: nextStatus,
                  validatedN1By: activeUser.rankAndName,
                  validatedN1At: now,
                  validatedN1Notes: notes?.trim() || undefined,
                  validationTrail: [
                    ...r.validationTrail,
                    {
                      step: decision === 'aprovar' ? 'validacao_n1' : 'devolucao',
                      actorName: activeUser.rankAndName,
                      actorRole: activeUser.role,
                      unitName: activeUserUnit.code,
                      timestamp: now,
                      notes:
                        notes?.trim() ||
                        (decision === 'aprovar'
                          ? 'Entrega material validada em 1º Nível (Gestor do OE).'
                          : 'Devolvido em 1º Nível para complementação de lastro.'),
                    },
                  ],
                }
              : r
          ),
          actionPlans: prev.actionPlans.map((ap) =>
            ap.id === target.actionPlanId && target.phaseId
              ? {
                  ...ap,
                  phases: ap.phases.map((ph) =>
                    ph.id === target.phaseId
                      ? { ...ph, status: nextPhaseStatus }
                      : ph
                  ),
                }
              : ap
          ),
        };
      });
    },
    [activeUser, activeUserUnit.code, persistUpdate]
  );

  const homologateEvidenceLevel2 = useCallback(
    (reportId: string, decision: 'homologar' | 'devolver', notes?: string) => {
      const now = new Date().toISOString();
      persistUpdate((prev) => {
        const target = prev.evidenceReports.find((r) => r.id === reportId);
        if (!target) return prev;
        const nextStatus = decision === 'homologar' ? 'homologado' : 'devolvido';
        const nextPhaseStatus =
          decision === 'homologar' ? 'homologada' : 'devolvida';

        // 1. Atualiza o Relatório de Evidências
        const nextReports = prev.evidenceReports.map((r) =>
          r.id === reportId
            ? {
                ...r,
                status: nextStatus as EvidenceReport['status'],
                homologatedN2By: activeUser.rankAndName,
                homologatedN2At: now,
                homologatedN2Notes: notes?.trim() || undefined,
                validationTrail: [
                  ...r.validationTrail,
                  {
                    step:
                      decision === 'homologar'
                        ? ('homologacao_n2' as const)
                        : ('devolucao' as const),
                    actorName: activeUser.rankAndName,
                    actorRole: activeUser.role,
                    unitName: activeUserUnit.code,
                    timestamp: now,
                    notes:
                      notes?.trim() ||
                      (decision === 'homologar'
                        ? 'Homologado pela DPE (Nível 2) — Indicador e Mapa Estratégico atualizados automaticamente.'
                        : 'Devolvido pela DPE na conferência metodológica.'),
                  },
                ],
              }
            : r
        );

        // 2. Atualiza a Fase do Plano de Ação 5W2H (Regra A)
        const nextActionPlans = prev.actionPlans.map((ap) => {
          if (ap.id !== target.actionPlanId) return ap;
          const updatedPhases = target.phaseId
            ? ap.phases.map((ph) =>
                ph.id === target.phaseId
                  ? { ...ph, status: nextPhaseStatus as ActionPhase['status'] }
                  : ph
              )
            : ap.phases;
          const allHomologated =
            updatedPhases.length > 0 &&
            updatedPhases.every((ph) => ph.status === 'homologada');
          return {
            ...ap,
            phases: updatedPhases,
            status: allHomologated ? ('concluido' as const) : ap.status,
          };
        });

        // 3. Fluxo Ascendente ("Volta"): se Homologado e houver valor numérico (Regra B),
        //    atualiza automaticamente a medição oficial verificada do Indicador!
        let nextMeasurements = prev.measurements;
        if (
          decision === 'homologar' &&
          target.indicatorId &&
          target.numericValue !== undefined
        ) {
          const cycleId = target.cycleId || prev.activeCycleId || DEFAULT_CYCLE_ID;
          const existingIdx = prev.measurements.findIndex(
            (m) =>
              (m.cycleId || DEFAULT_CYCLE_ID) === cycleId &&
              m.indicatorId === target.indicatorId &&
              m.period === target.period
          );
          const autoRecord: MeasurementRecord = {
            id:
              existingIdx >= 0
                ? prev.measurements[existingIdx].id
                : generateMeasurementId(target.indicatorId, target.period),
            cycleId,
            indicatorId: target.indicatorId,
            period: target.period,
            value: target.numericValue,
            numerator: target.numericNumerator,
            denominator: target.numericDenominator,
            notes: `[Homologado via ${target.docCode}] ${target.materialType}: ${target.materialReference}`,
            scope: getOrgUnit(target.unitId)?.name || 'PMMS - Unidade Executora',
            recordedBy: target.submittedBy,
            recordedAt: now,
            sourceMode: 'manual',
            verificationStatus: 'verified',
            verifiedBy: activeUser.rankAndName,
            verifiedAt: now,
            verificationNotes:
              notes?.trim() || `Homologação Nível 2 (DPE) — ${target.docCode}`,
          };

          nextMeasurements =
            existingIdx >= 0
              ? prev.measurements.map((m, i) =>
                  i === existingIdx ? autoRecord : m
                )
              : [...prev.measurements, autoRecord];
        }

        return {
          ...prev,
          updatedAt: now,
          evidenceReports: nextReports,
          actionPlans: nextActionPlans,
          measurements: nextMeasurements,
        };
      });
    },
    [activeUser, activeUserUnit.code, persistUpdate]
  );

  const addPm2AuditOpinion = useCallback(
    (reportId: string, opinion: string) => {
      const clean = opinion.trim();
      if (!clean) return;
      const now = new Date().toISOString();
      persistUpdate((prev) => ({
        ...prev,
        updatedAt: now,
        evidenceReports: prev.evidenceReports.map((r) =>
          r.id === reportId
            ? {
                ...r,
                pm2AuditOpinion: clean,
                pm2AuditedBy: activeUser.rankAndName,
                pm2AuditedAt: now,
                validationTrail: [
                  ...r.validationTrail,
                  {
                    step: 'parecer_pm2',
                    actorName: activeUser.rankAndName,
                    actorRole: activeUser.role,
                    unitName: activeUserUnit.code,
                    timestamp: now,
                    notes: clean,
                  },
                ],
              }
            : r
        ),
      }));
    },
    [activeUser, activeUserUnit.code, persistUpdate]
  );

  // =========================================================================
  // MEASUREMENTS & LEGACY VERIFICATION QUEUE
  // =========================================================================
  const upsertMeasurement = useCallback(
    (input: UpsertMeasurementInput) => {
      persistUpdate((prev) => {
        const now = new Date().toISOString();
        const cycleId = prev.activeCycleId || DEFAULT_CYCLE_ID;
        const existingIdx = input.id
          ? prev.measurements.findIndex((m) => m.id === input.id)
          : prev.measurements.findIndex(
              (m) =>
                (m.cycleId || DEFAULT_CYCLE_ID) === cycleId &&
                m.indicatorId === input.indicatorId &&
                m.period === input.period
            );

        const nextRecord: MeasurementRecord = {
          id:
            existingIdx >= 0
              ? prev.measurements[existingIdx].id
              : generateMeasurementId(input.indicatorId, input.period),
          cycleId,
          indicatorId: input.indicatorId,
          period: input.period,
          value: input.value,
          subMetricValues: input.subMetricValues,
          numerator: input.numerator,
          denominator: input.denominator,
          notes: input.notes?.trim() || undefined,
          scope: input.scope?.trim() || 'PMMS - Estado (Consolidado)',
          recordedBy: input.recordedBy?.trim() || 'Lançamento Manual',
          recordedAt: now,
          sourceMode: 'manual',
          verificationStatus: 'pending_review',
          verifiedBy: undefined,
          verifiedAt: undefined,
          verificationNotes: undefined,
        };

        const nextMeasurements =
          existingIdx >= 0
            ? prev.measurements.map((m, i) =>
                i === existingIdx ? nextRecord : m
              )
            : [...prev.measurements, nextRecord];

        return {
          ...prev,
          isDemoData: false,
          updatedAt: now,
          measurements: nextMeasurements,
        };
      });
    },
    [persistUpdate]
  );

  const bulkUpsertMeasurements = useCallback(
    (inputs: UpsertMeasurementInput[]) => {
      if (inputs.length === 0) return;
      persistUpdate((prev) => {
        const now = new Date().toISOString();
        const cycleId = prev.activeCycleId || DEFAULT_CYCLE_ID;
        const nextMeasurements = [...prev.measurements];

        for (const input of inputs) {
          const existingIdx = nextMeasurements.findIndex(
            (m) =>
              (m.cycleId || DEFAULT_CYCLE_ID) === cycleId &&
              m.indicatorId === input.indicatorId &&
              m.period === input.period
          );
          const nextRecord: MeasurementRecord = {
            id:
              existingIdx >= 0
                ? nextMeasurements[existingIdx].id
                : generateMeasurementId(input.indicatorId, input.period),
            cycleId,
            indicatorId: input.indicatorId,
            period: input.period,
            value: input.value,
            subMetricValues: input.subMetricValues,
            numerator: input.numerator,
            denominator: input.denominator,
            notes: input.notes?.trim() || undefined,
            scope: input.scope?.trim() || 'PMMS - Estado (Consolidado)',
            recordedBy: input.recordedBy?.trim() || 'Lançamento em Lote',
            recordedAt: now,
            sourceMode: 'manual',
            verificationStatus: 'pending_review',
            verifiedBy: undefined,
            verifiedAt: undefined,
            verificationNotes: undefined,
          };
          if (existingIdx >= 0) {
            nextMeasurements[existingIdx] = nextRecord;
          } else {
            nextMeasurements.push(nextRecord);
          }
        }

        return {
          ...prev,
          isDemoData: false,
          updatedAt: now,
          measurements: nextMeasurements,
        };
      });
    },
    [persistUpdate]
  );

  const deleteMeasurement = useCallback(
    (measurementId: string) => {
      persistUpdate((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        measurements: prev.measurements.filter((m) => m.id !== measurementId),
      }));
    },
    [persistUpdate]
  );

  const verifyMeasurement = useCallback(
    (
      measurementId: string,
      status: Exclude<VerificationStatus, 'pending_review'>,
      verifiedBy: string,
      verificationNotes?: string
    ) => {
      persistUpdate((prev) => {
        const now = new Date().toISOString();
        const auditor = verifiedBy.trim() || 'PM-2 / DPE';
        return {
          ...prev,
          updatedAt: now,
          measurements: prev.measurements.map((m) =>
            m.id === measurementId
              ? {
                  ...m,
                  verificationStatus: status,
                  verifiedBy: auditor,
                  verifiedAt: now,
                  verificationNotes: verificationNotes?.trim() || undefined,
                }
              : m
          ),
        };
      });
    },
    [persistUpdate]
  );

  const bulkVerifyMeasurements = useCallback(
    (measurementIds: string[], verifiedBy: string) => {
      if (measurementIds.length === 0) return;
      const idSet = new Set(measurementIds);
      persistUpdate((prev) => {
        const now = new Date().toISOString();
        const auditor = verifiedBy.trim() || 'PM-2 / DPE';
        return {
          ...prev,
          updatedAt: now,
          measurements: prev.measurements.map((m) =>
            idSet.has(m.id)
              ? {
                  ...m,
                  verificationStatus: 'verified',
                  verifiedBy: auditor,
                  verifiedAt: now,
                  verificationNotes: undefined,
                }
              : m
          ),
        };
      });
    },
    [persistUpdate]
  );

  const updateIndicatorConfig = useCallback(
    (
      indicatorId: string,
      patch: Partial<Omit<IndicatorConfig, 'indicatorId'>>
    ) => {
      persistUpdate((prev) => {
        const cycleId = prev.activeCycleId || DEFAULT_CYCLE_ID;
        const cycleMap = prev.cycleConfigs?.[cycleId] ?? prev.configs;
        const current = cycleMap[indicatorId];
        if (!current) return prev;
        const nextCycleMap: Record<string, IndicatorConfig> = {
          ...cycleMap,
          [indicatorId]: {
            ...current,
            ...patch,
            indicatorId,
          },
        };
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          configs: nextCycleMap,
          cycleConfigs: {
            ...prev.cycleConfigs,
            [cycleId]: nextCycleMap,
          },
        };
      });
    },
    [persistUpdate]
  );

  const applyPilotPreset = useCallback(
    (preset: 'enxuto' | 'estratificado' | 'todos') => {
      persistUpdate((prev) => {
        const cycleId = prev.activeCycleId || DEFAULT_CYCLE_ID;
        const cycleMap = prev.cycleConfigs?.[cycleId] ?? prev.configs;
        const targetSet =
          preset === 'todos' ? null : new Set(PILOT_PRESET_IDS[preset]);
        const nextCycleMap: Record<string, IndicatorConfig> = {};
        for (const [id, cfg] of Object.entries(cycleMap)) {
          nextCycleMap[id] = {
            ...cfg,
            inPilotScope: targetSet === null ? true : targetSet.has(id),
          };
        }
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          configs: nextCycleMap,
          cycleConfigs: {
            ...prev.cycleConfigs,
            [cycleId]: nextCycleMap,
          },
        };
      });
    },
    [persistUpdate]
  );

  const setActiveCycle = useCallback(
    (cycleId: string) => {
      persistUpdate((prev) => {
        const target = prev.cycles.find((c) => c.id === cycleId);
        if (!target) return prev;
        const nextConfigs =
          prev.cycleConfigs?.[cycleId] ??
          createDefaultConfigs(target.baselineYear);
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          activeCycleId: cycleId,
          configs: nextConfigs,
          cycleConfigs: {
            ...prev.cycleConfigs,
            [cycleId]: nextConfigs,
          },
        };
      });
    },
    [persistUpdate]
  );

  const createCycle = useCallback(
    (input: CreateCycleInput) => {
      const cleanName = input.name.trim();
      if (!cleanName) {
        return { ok: false, error: 'Informe o nome do ciclo estratégico.' };
      }
      if (input.endYear < input.startYear) {
        return {
          ok: false,
          error: 'O ano final deve ser maior ou igual ao ano inicial.',
        };
      }
      const slug = cleanName
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const cycleId = `${slug}-${Date.now().toString(36).slice(-4)}`;

      persistUpdate((prev) => {
        const baseConfigs = createDefaultConfigs(input.baselineYear);
        if (input.copyResponsibleFromActive) {
          const currentMap =
            prev.cycleConfigs?.[prev.activeCycleId] ?? prev.configs;
          for (const [id, cfg] of Object.entries(baseConfigs)) {
            const old = currentMap[id];
            if (old) {
              baseConfigs[id] = {
                ...cfg,
                responsibleUnit: old.responsibleUnit,
                frequency: old.frequency,
                futureSourceNotes: old.futureSourceNotes,
                inPilotScope: old.inPilotScope,
                pdclCategory: old.pdclCategory,
                nature: old.nature,
                calculationMode: old.calculationMode,
              };
            }
          }
        }
        const newCycle: StrategicCycle = {
          id: cycleId,
          name: cleanName,
          shortName: `${input.startYear}–${input.endYear}`,
          startYear: input.startYear,
          endYear: input.endYear,
          baselineYear: input.baselineYear,
          normativeRef:
            input.normativeRef.trim() ||
            `Ciclo ${input.startYear}–${input.endYear} (SisGEGov/PMMS)`,
          status: input.status,
        };
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          activeCycleId: cycleId,
          cycles: [...prev.cycles, newCycle],
          configs: baseConfigs,
          cycleConfigs: {
            ...prev.cycleConfigs,
            [cycleId]: baseConfigs,
          },
        };
      });

      return { ok: true, cycleId };
    },
    [persistUpdate]
  );

  const resetToEmpty = useCallback(() => {
    const empty = strategicRepository.clearState();
    setState(empty);
  }, []);

  const loadDemoData = useCallback(() => {
    const demo = strategicRepository.loadDemoState();
    setState(demo);
  }, []);

  const importJsonBackup = useCallback((rawJson: string) => {
    const parsed = parseImportedJson(rawJson);
    if (!parsed.ok) {
      return { ok: false, error: parsed.error };
    }
    strategicRepository.saveState(parsed.state);
    setState(parsed.state);
    return { ok: true };
  }, []);

  const activeCycle = useMemo(
    () =>
      state.cycles.find((c) => c.id === state.activeCycleId) ??
      state.cycles[0] ??
      DEFAULT_CYCLES[0],
    [state.cycles, state.activeCycleId]
  );

  const activePeriods = useMemo(
    () => buildReferencePeriodsForCycle(activeCycle),
    [activeCycle]
  );

  const activeConfigs = useMemo(
    () => state.cycleConfigs?.[activeCycle.id] ?? state.configs,
    [state.cycleConfigs, state.configs, activeCycle.id]
  );

  const cycleMeasurements = useMemo(
    () =>
      state.measurements.filter(
        (m) => (m.cycleId || DEFAULT_CYCLE_ID) === activeCycle.id
      ),
    [state.measurements, activeCycle.id]
  );

  const cycleTacticalPlans = useMemo(
    () =>
      (state.tacticalPlans ?? []).filter(
        (p) => (p.cycleId || DEFAULT_CYCLE_ID) === activeCycle.id
      ),
    [state.tacticalPlans, activeCycle.id]
  );

  const cycleActionPlans = useMemo(
    () =>
      (state.actionPlans ?? []).filter(
        (p) => (p.cycleId || DEFAULT_CYCLE_ID) === activeCycle.id
      ),
    [state.actionPlans, activeCycle.id]
  );

  const cycleEvidenceReports = useMemo(
    () =>
      (state.evidenceReports ?? []).filter(
        (e) => (e.cycleId || DEFAULT_CYCLE_ID) === activeCycle.id
      ),
    [state.evidenceReports, activeCycle.id]
  );

  const verificationStats = useMemo<VerificationStats>(() => {
    let pendingCount = 0;
    let verifiedCount = 0;
    let returnedCount = 0;
    for (const m of cycleMeasurements) {
      if (m.verificationStatus === 'verified') verifiedCount++;
      else if (m.verificationStatus === 'returned') returnedCount++;
      else pendingCount++;
    }
    return {
      pendingCount,
      verifiedCount,
      returnedCount,
      totalCount: cycleMeasurements.length,
    };
  }, [cycleMeasurements]);

  const workflowStats = useMemo<WorkflowPendingStats>(() => {
    const plansAwaitingHomologation = cycleTacticalPlans.filter(
      (p) => p.status === 'aguardando_homologacao'
    ).length;
    const actionPlansAwaitingGestor = cycleActionPlans.filter(
      (p) => p.status === 'aguardando_validacao_gestor'
    ).length;
    const evidencesAwaitingN1 = cycleEvidenceReports.filter(
      (e) => e.status === 'em_validacao_n1'
    ).length;
    const evidencesAwaitingN2 = cycleEvidenceReports.filter(
      (e) => e.status === 'em_homologacao_n2'
    ).length;
    const evidencesHomologated = cycleEvidenceReports.filter(
      (e) => e.status === 'homologado'
    ).length;
    return {
      plansAwaitingHomologation,
      actionPlansAwaitingGestor,
      evidencesAwaitingN1,
      evidencesAwaitingN2,
      evidencesHomologated,
      totalPendingActions:
        plansAwaitingHomologation +
        actionPlansAwaitingGestor +
        evidencesAwaitingN1 +
        evidencesAwaitingN2,
    };
  }, [cycleTacticalPlans, cycleActionPlans, cycleEvidenceReports]);

  const pilotIndicatorCount = useMemo(
    () => Object.values(activeConfigs).filter((c) => c.inPilotScope).length,
    [activeConfigs]
  );

  const objectiveEvaluations = useMemo(
    () => evaluateAllObjectives(state, { cycleId: activeCycle.id }),
    [state, activeCycle.id]
  );

  const summary = useMemo(
    () =>
      buildDashboardSummary(state, objectiveEvaluations, {
        cycleId: activeCycle.id,
      }),
    [state, objectiveEvaluations, activeCycle.id]
  );

  const value = useMemo<StrategicDataContextValue>(
    () => ({
      state,
      isHydrated,
      activeCycle,
      activeUser,
      activeUserUnit,
      activePeriods,
      activeConfigs,
      cycleMeasurements,
      cycleTacticalPlans,
      cycleActionPlans,
      cycleEvidenceReports,
      objectiveEvaluations,
      summary,
      verificationStats,
      workflowStats,
      pilotIndicatorCount,
      setActiveUser,
      updateStrategicMap,
      updateObjectiveGovernance,
      updateInitiativeConfig,
      createTacticalPlan,
      addPlanIndicator,
      updatePlanIndicatorValue,
      submitTacticalPlanForHomologation,
      homologateTacticalPlan,
      createActionPlan,
      updateOkrKeyResultValue,
      reviewActionPlan,
      submitEvidenceReport,
      validateEvidenceLevel1,
      homologateEvidenceLevel2,
      addPm2AuditOpinion,
      upsertMeasurement,
      bulkUpsertMeasurements,
      deleteMeasurement,
      verifyMeasurement,
      bulkVerifyMeasurements,
      updateIndicatorConfig,
      applyPilotPreset,
      setActiveCycle,
      createCycle,
      resetToEmpty,
      loadDemoData,
      importJsonBackup,
    }),
    [
      state,
      isHydrated,
      activeCycle,
      activeUser,
      activeUserUnit,
      activePeriods,
      activeConfigs,
      cycleMeasurements,
      cycleTacticalPlans,
      cycleActionPlans,
      cycleEvidenceReports,
      objectiveEvaluations,
      summary,
      verificationStats,
      workflowStats,
      pilotIndicatorCount,
      setActiveUser,
      updateStrategicMap,
      updateObjectiveGovernance,
      updateInitiativeConfig,
      createTacticalPlan,
      addPlanIndicator,
      updatePlanIndicatorValue,
      submitTacticalPlanForHomologation,
      homologateTacticalPlan,
      createActionPlan,
      updateOkrKeyResultValue,
      reviewActionPlan,
      submitEvidenceReport,
      validateEvidenceLevel1,
      homologateEvidenceLevel2,
      addPm2AuditOpinion,
      upsertMeasurement,
      bulkUpsertMeasurements,
      deleteMeasurement,
      verifyMeasurement,
      bulkVerifyMeasurements,
      updateIndicatorConfig,
      applyPilotPreset,
      setActiveCycle,
      createCycle,
      resetToEmpty,
      loadDemoData,
      importJsonBackup,
    ]
  );

  return (
    <StrategicDataContext.Provider value={value}>
      {children}
    </StrategicDataContext.Provider>
  );
}

export function useStrategicData(): StrategicDataContextValue {
  const ctx = useContext(StrategicDataContext);
  if (!ctx) {
    throw new Error(
      'useStrategicData deve ser usado dentro de StrategicDataProvider'
    );
  }
  return ctx;
}
