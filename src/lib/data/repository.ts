import {
  evaluateAllObjectives,
  formatIndicatorValue,
  formatNumber,
  formatPeriodLabel,
  STATUS_META,
} from '@/lib/domain/calculations';
import {
  ALL_INDICATORS,
  PERSPECTIVE_META,
} from '@/lib/domain/portaria-002-2025';
import type {
  DataSourceMode,
  IndicatorConfig,
  MeasurementRecord,
  StrategicStoreState,
} from '@/lib/domain/types';
import {
  createDefaultConfigs,
  createDemoStoreState,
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

function hydrateWithDefaults(raw: Partial<StrategicStoreState>): StrategicStoreState {
  const defaults = createDefaultConfigs();
  const mergedConfigs: Record<string, IndicatorConfig> = { ...defaults };
  const isLegacyV1 = (raw.schemaVersion ?? 1) < 2;

  if (raw.configs && typeof raw.configs === 'object') {
    for (const ind of ALL_INDICATORS) {
      const saved = raw.configs[ind.id];
      if (saved) {
        mergedConfigs[ind.id] = {
          ...defaults[ind.id],
          ...saved,
          indicatorId: ind.id,
          futureSourceNotes: isLegacyV1 ? '' : (saved.futureSourceNotes ?? ''),
        };
      }
    }
  }

  return {
    schemaVersion: STORE_SCHEMA_VERSION,
    isDemoData: Boolean(raw.isDemoData),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    configs: mergedConfigs,
    measurements: Array.isArray(raw.measurements) ? raw.measurements : [],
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
  const evaluations = evaluateAllObjectives(state);
  const headers = [
    'OE',
    'Objetivo Estratégico',
    'Perspectiva',
    'Código Indicador',
    'Indicador',
    'Meta Portaria 002/2025',
    'Responsável',
    'Origem Atual',
    'Linha de Base (2025)',
    'Último Período',
    'Valor Atual',
    'Meta Calculada 2027',
    'Progresso (%)',
    'Status',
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

      rows.push(
        [
          objEval.objective.code,
          objEval.objective.title,
          persp,
          ev.indicator.code,
          ev.indicator.name,
          ev.indicator.metaLabel,
          ev.config.responsibleUnit,
          ev.config.sourceMode === 'manual' ? 'Inserção Manual' : ev.config.sourceMode,
          baseStr,
          ev.latestMeasurement ? formatPeriodLabel(ev.latestMeasurement.period) : '—',
          currentStr,
          targetStr,
          `${ev.progress}%`,
          STATUS_META[ev.status].label,
          ev.statusReason,
        ]
          .map(csvEscape)
          .join(';')
      );
    }
  }

  return '\uFEFF' + rows.join('\r\n');
}
