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
import type {
  CycleStatus,
  IndicatorConfig,
  MeasurementRecord,
  ObjectiveEvaluation,
  ReferencePeriodOption,
  StrategicCycle,
  StrategicStoreState,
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

export interface VerificationStats {
  pendingCount: number;
  verifiedCount: number;
  returnedCount: number;
  totalCount: number;
}

interface StrategicDataContextValue {
  state: StrategicStoreState;
  isHydrated: boolean;
  activeCycle: StrategicCycle;
  activePeriods: ReferencePeriodOption[];
  activeConfigs: Record<string, IndicatorConfig>;
  cycleMeasurements: MeasurementRecord[];
  objectiveEvaluations: ObjectiveEvaluation[];
  summary: DashboardSummary;
  verificationStats: VerificationStats;
  pilotIndicatorCount: number;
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
  createCycle: (input: CreateCycleInput) => { ok: boolean; cycleId?: string; error?: string };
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
      activePeriods,
      activeConfigs,
      cycleMeasurements,
      objectiveEvaluations,
      summary,
      verificationStats,
      pilotIndicatorCount,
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
      activePeriods,
      activeConfigs,
      cycleMeasurements,
      objectiveEvaluations,
      summary,
      verificationStats,
      pilotIndicatorCount,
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
