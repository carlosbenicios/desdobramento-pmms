import {
  evaluateAllObjectives,
  formatIndicatorValue,
  formatNumber,
  formatPeriodLabel,
  STATUS_META,
  VERIFICATION_META,
} from '@/lib/domain/calculations';
import {
  ALL_INDICATORS,
  DEFAULT_CYCLE_ID,
  DEFAULT_CYCLES,
  PERSPECTIVE_META,
} from '@/lib/domain/portaria-002-2025';
import type {
  DataSourceMode,
  IndicatorConfig,
  MeasurementRecord,
  StrategicCycle,
  StrategicStoreState,
} from '@/lib/domain/types';
import {
  DEFAULT_USER_ID,
  normalizeLegacyUnitId,
  SIMULATED_USERS,
} from '@/lib/domain/org-hierarchy';
import {
  createDefaultConfigs,
  createDefaultInitiativeConfigs,
  createDefaultObjectiveGovernance,
  createDemoStoreState,
  createDemoWorkflowSeed,
  createEmptyStoreState,
  STORE_SCHEMA_VERSION,
} from './seed-demo';

const STORAGE_KEY = 'pmms_dde_2026_2027_store_v1';

/**
 * Contrato de persistência desacoplado da interface.
 * Atualmente utiliza LocalStorage para inserção manual imediata; quando as bases
 * institucionais forem conectadas (PostgreSQL/Supabase/SQL Server/APIs/Planilhas),
 * basta plugar uma implementação desta interface sem alterar os componentes da UI.
 */
export interface StrategicDataRepository {
  readonly kind: DataSourceMode;
  loadState(): StrategicStoreState;
  saveState(state: StrategicStoreState): void;
  clearState(): StrategicStoreState;
  loadDemoState(): StrategicStoreState;
}

/**
 * Contrato futuro para conectores automáticos por indicador (ex: SIGO, COPOM, SGP, DOF).
 */
export interface ExternalIndicatorAdapter {
  readonly id: string;
  readonly name: string;
  readonly sourceMode: Exclude<DataSourceMode, 'manual'>;
  readonly supportedIndicatorIds: string[];
  fetchMeasurements(
    indicatorId: string,
    period?: string
  ): Promise<MeasurementRecord[]>;
}

function mergeCycleConfigs(
  savedMap: Record<string, IndicatorConfig> | undefined,
  baselineYear: number,
  isLegacyV1: boolean,
  refreshDemoResponsibles: boolean
): Record<string, IndicatorConfig> {
  const defaults = createDefaultConfigs(baselineYear);
  const merged: Record<string, IndicatorConfig> = { ...defaults };

  if (savedMap && typeof savedMap === 'object') {
    for (const ind of ALL_INDICATORS) {
      const saved = savedMap[ind.id];
      if (saved) {
        merged[ind.id] = {
          ...defaults[ind.id],
          ...saved,
          indicatorId: ind.id,
          responsibleUnit: refreshDemoResponsibles
            ? defaults[ind.id].responsibleUnit
            : saved.responsibleUnit,
          futureSourceNotes: isLegacyV1 ? '' : (saved.futureSourceNotes ?? ''),
          inPilotScope:
            typeof saved.inPilotScope === 'boolean'
              ? saved.inPilotScope
              : defaults[ind.id].inPilotScope,
          pdclCategory: saved.pdclCategory ?? defaults[ind.id].pdclCategory,
          nature: saved.nature ?? defaults[ind.id].nature,
          calculationMode:
            saved.calculationMode ?? defaults[ind.id].calculationMode,
          annualTargets: saved.annualTargets ?? defaults[ind.id].annualTargets,
          linkedIeCode: saved.linkedIeCode ?? defaults[ind.id].linkedIeCode,
          formulaDescription:
            saved.formulaDescription ?? defaults[ind.id].formulaDescription,
        };
      }
    }
  }
  return merged;
}

function hydrateWithDefaults(raw: Partial<StrategicStoreState>): StrategicStoreState {
  const isLegacyV1 = (raw.schemaVersion ?? 1) < 2;
  const isLegacyPreV7 = (raw.schemaVersion ?? 1) < 7;
  const isLegacyPreV8 = (raw.schemaVersion ?? 1) < 8;
  const isDemo = Boolean(raw.isDemoData);
  const nowIso =
    typeof raw.updatedAt === 'string'
      ? raw.updatedAt
      : new Date().toISOString();

  const cycles: StrategicCycle[] =
    Array.isArray(raw.cycles) && raw.cycles.length > 0
      ? raw.cycles
      : DEFAULT_CYCLES.map((c) => ({ ...c }));

  const activeCycleId =
    raw.activeCycleId && cycles.some((c) => c.id === raw.activeCycleId)
      ? raw.activeCycleId
      : cycles[0].id || DEFAULT_CYCLE_ID;

  const normalizedUserId =
    raw.activeUserId === 'usr-1bpm-p3' || raw.activeUserId === 'usr-apm-de'
      ? 'usr-executor-opm'
      : raw.activeUserId;

  const activeUserId =
    normalizedUserId && SIMULATED_USERS.some((u) => u.id === normalizedUserId)
      ? normalizedUserId
      : DEFAULT_USER_ID;

  const cycleConfigs: Record<string, Record<string, IndicatorConfig>> = {};
  for (const cycle of cycles) {
    const rawForCycle =
      raw.cycleConfigs?.[cycle.id] ??
      (cycle.id === DEFAULT_CYCLE_ID ? raw.configs : undefined);
    cycleConfigs[cycle.id] = mergeCycleConfigs(
      rawForCycle,
      cycle.baselineYear,
      isLegacyV1,
      isDemo && isLegacyPreV7
    );
  }

  const rawMeasurements = Array.isArray(raw.measurements) ? raw.measurements : [];
  const measurements: MeasurementRecord[] = rawMeasurements.map((m) => ({
    ...m,
    cycleId: m.cycleId || DEFAULT_CYCLE_ID,
    verificationStatus:
      m.verificationStatus ?? (isDemo ? 'verified' : 'pending_review'),
  }));

  const defaultObjGov = createDefaultObjectiveGovernance();
  const normalizedSavedObjGov: typeof defaultObjGov = {};
  if (raw.objectiveGovernance && !isLegacyPreV7) {
    for (const [k, v] of Object.entries(raw.objectiveGovernance)) {
      normalizedSavedObjGov[k] = {
        ...v,
        ownerUnitId: normalizeLegacyUnitId(v.ownerUnitId),
      };
    }
  }
  const objectiveGovernance = {
    ...defaultObjGov,
    ...normalizedSavedObjGov,
  };

  const defaultIeConfigs = createDefaultInitiativeConfigs();
  const initiativeConfigs = {
    ...defaultIeConfigs,
    ...(raw.initiativeConfigs ?? {}),
  };

  const demoWorkflow =
    isDemo && isLegacyPreV8 ? createDemoWorkflowSeed(nowIso) : null;

  const rawTacticalPlans = Array.isArray(raw.tacticalPlans)
    ? raw.tacticalPlans.map((p) => ({
        ...p,
        unitId: normalizeLegacyUnitId(p.unitId),
        planIndicators: Array.isArray(p.planIndicators) ? p.planIndicators : [],
        assignments: (p.assignments ?? []).map((a, idx) => ({
          ...a,
          executorUnitId: normalizeLegacyUnitId(a.executorUnitId),
          actionCode:
            a.actionCode ||
            `${p.kind === 'setorial' ? 'AS' : 'AO'}-${p.unitId}-${String(idx + 1).padStart(2, '0')}`,
          actionTitle: a.actionTitle || `Ação vinculada à ${a.ieCode}`,
          executionMethod: '5w2h' as const,
        })),
      }))
    : [];

  const rawActionPlans = Array.isArray(raw.actionPlans)
    ? raw.actionPlans.map((ap) => ({
        ...ap,
        unitId: normalizeLegacyUnitId(ap.unitId),
        ownerUnitId: normalizeLegacyUnitId(ap.ownerUnitId),
        executionMethod: '5w2h' as const,
      }))
    : [];

  return {
    schemaVersion: STORE_SCHEMA_VERSION,
    isDemoData: isDemo,
    updatedAt: nowIso,
    activeCycleId,
    activeUserId,
    cycles,
    cycleConfigs,
    configs: cycleConfigs[activeCycleId] ?? createDefaultConfigs(),
    measurements,
    strategicMap: raw.strategicMap ?? {
      title: 'Mapa Estratégico Institucional — PMMS (PEI / DDE)',
    },
    objectiveGovernance,
    initiativeConfigs,
    tacticalPlans: demoWorkflow
      ? demoWorkflow.tacticalPlans
      : rawTacticalPlans,
    actionPlans: demoWorkflow ? demoWorkflow.actionPlans : rawActionPlans,
    evidenceReports: demoWorkflow
      ? demoWorkflow.evidenceReports
      : Array.isArray(raw.evidenceReports)
      ? raw.evidenceReports
      : [],
  };
}

export class LocalStorageStrategicRepository implements StrategicDataRepository {
  readonly kind: DataSourceMode = 'manual';

  loadState(): StrategicStoreState {
    if (typeof window === 'undefined') {
      return createDemoStoreState();
    }
    try {
      const serialized = window.localStorage.getItem(STORAGE_KEY);
      if (!serialized) {
        const initial = createDemoStoreState();
        this.saveState(initial);
        return initial;
      }
      const parsed = JSON.parse(serialized) as Partial<StrategicStoreState>;
      const hydrated = hydrateWithDefaults(parsed);
      if (parsed.schemaVersion !== STORE_SCHEMA_VERSION) {
        this.saveState(hydrated);
      }
      return hydrated;
    } catch {
      return createDemoStoreState();
    }
  }

  saveState(state: StrategicStoreState): void {
    if (typeof window === 'undefined') return;
    try {
      const next: StrategicStoreState = {
        ...state,
        schemaVersion: STORE_SCHEMA_VERSION,
        updatedAt: new Date().toISOString(),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Silencioso caso o navegador esteja com cota de storage bloqueada
    }
  }

  clearState(): StrategicStoreState {
    const empty = createEmptyStoreState();
    this.saveState(empty);
    return empty;
  }

  loadDemoState(): StrategicStoreState {
    const demo = createDemoStoreState();
    this.saveState(demo);
    return demo;
  }
}

export const strategicRepository: StrategicDataRepository =
  new LocalStorageStrategicRepository();

export function exportStateAsJson(state: StrategicStoreState): string {
  return JSON.stringify(state, null, 2);
}

export function parseImportedJson(rawJson: string): {
  ok: true;
  state: StrategicStoreState;
} | {
  ok: false;
  error: string;
} {
  try {
    const parsed = JSON.parse(rawJson) as Partial<StrategicStoreState>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.measurements)) {
      return {
        ok: false,
        error: 'Arquivo JSON inválido: estrutura de medições não encontrada.',
      };
    }
    return {
      ok: true,
      state: hydrateWithDefaults({ ...parsed, isDemoData: false }),
    };
  } catch {
    return {
      ok: false,
      error: 'Não foi possível ler o JSON selecionado. Verifique a formatação do arquivo.',
    };
  }
}

function csvEscape(value: string): string {
  const sanitized = value.replaceAll('"', '""');
  return `"${sanitized}"`;
}

/**
 * Gera relatório CSV compatível com Microsoft Excel em PT-BR (BOM UTF-8 + separador ';').
 */
export function exportEvaluationCsv(state: StrategicStoreState): string {
  const activeCycle =
    state.cycles?.find((c) => c.id === state.activeCycleId) ??
    DEFAULT_CYCLES[0];
  const evaluations = evaluateAllObjectives(state, {
    cycleId: activeCycle.id,
  });
  const headers = [
    'Ciclo',
    'OE',
    'Objetivo Estratégico',
    'Perspectiva',
    'Código Indicador',
    'Indicador',
    'Recorte Piloto PoC',
    'Meta Oficial',
    'Responsável',
    'Base',
    `Linha de Base (${activeCycle.baselineYear})`,
    'Último Período',
    'Valor Atual',
    `Meta Calculada ${activeCycle.endYear}`,
    'Progresso (%)',
    'Status',
    'Status Verificação (PM-2/DPE)',
    'Verificado Por',
    'Observação Diagnóstica',
  ];

  const rows: string[] = [headers.map(csvEscape).join(';')];

  for (const objEval of evaluations) {
    const persp = PERSPECTIVE_META[objEval.objective.perspective].label;
    for (const ev of objEval.indicators) {
      const currentStr =
        ev.indicator.inputHelper === 'multi_metric' && ev.subMetricEvaluations
          ? ev.subMetricEvaluations
              .map(
                (s) =>
                  `${s.label}: ${s.current !== undefined ? formatNumber(s.current, 0) : '—'}`
              )
              .join(' | ')
          : formatIndicatorValue(ev.indicator, ev.currentValue);

      const baseStr =
        ev.indicator.inputHelper === 'multi_metric' && ev.subMetricEvaluations
          ? ev.subMetricEvaluations
              .map(
                (s) =>
                  `${s.label}: ${s.baseline !== undefined ? formatNumber(s.baseline, 0) : '—'}`
              )
              .join(' | ')
          : formatIndicatorValue(ev.indicator, ev.baselineValue);

      const targetStr =
        ev.indicator.inputHelper === 'multi_metric'
          ? '+10% em cada métrica'
          : formatIndicatorValue(ev.indicator, ev.computedTarget);

      const verificationLabel = ev.latestMeasurement
        ? VERIFICATION_META[ev.latestMeasurement.verificationStatus].label
        : '—';

      rows.push(
        [
          activeCycle.name,
          objEval.objective.code,
          objEval.objective.title,
          persp,
          ev.indicator.code,
          ev.indicator.name,
          ev.config.inPilotScope ? 'Sim' : 'Não',
          ev.indicator.metaLabel,
          ev.config.responsibleUnit,
          ev.config.futureSourceNotes || 'Inserção Manual',
          baseStr,
          ev.latestMeasurement ? formatPeriodLabel(ev.latestMeasurement.period) : '—',
          currentStr,
          targetStr,
          `${ev.progress}%`,
          STATUS_META[ev.status].label,
          verificationLabel,
          ev.latestMeasurement?.verifiedBy || '—',
          ev.statusReason,
        ]
          .map(csvEscape)
          .join(';')
      );
    }
  }

  return '\uFEFF' + rows.join('\r\n');
}
