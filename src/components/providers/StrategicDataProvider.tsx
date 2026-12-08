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
import type {
  IndicatorConfig,
  MeasurementRecord,
  ObjectiveEvaluation,
  StrategicStoreState,
} from '@/lib/domain/types';
import {
  parseImportedJson,
  strategicRepository,
} from '@/lib/data/repository';
import { createEmptyStoreState } from '@/lib/data/seed-demo';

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

interface StrategicDataContextValue {
  state: StrategicStoreState;
  isHydrated: boolean;
  objectiveEvaluations: ObjectiveEvaluation[];
  summary: DashboardSummary;
  upsertMeasurement: (input: UpsertMeasurementInput) => void;
  bulkUpsertMeasurements: (inputs: UpsertMeasurementInput[]) => void;
  deleteMeasurement: (measurementId: string) => void;
  updateIndicatorConfig: (
    indicatorId: string,
    patch: Partial<Omit<IndicatorConfig, 'indicatorId'>>
  ) => void;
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
        const existingIdx = input.id
          ? prev.measurements.findIndex((m) => m.id === input.id)
          : prev.measurements.findIndex(
              (m) =>
                m.indicatorId === input.indicatorId && m.period === input.period
            );

        const nextRecord: MeasurementRecord = {
          id:
            existingIdx >= 0
              ? prev.measurements[existingIdx].id
              : generateMeasurementId(input.indicatorId, input.period),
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
        const nextMeasurements = [...prev.measurements];

        for (const input of inputs) {
          const existingIdx = nextMeasurements.findIndex(
            (m) =>
              m.indicatorId === input.indicatorId && m.period === input.period
          );
          const nextRecord: MeasurementRecord = {
            id:
              existingIdx >= 0
                ? nextMeasurements[existingIdx].id
                : generateMeasurementId(input.indicatorId, input.period),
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

  const updateIndicatorConfig = useCallback(
    (
      indicatorId: string,
      patch: Partial<Omit<IndicatorConfig, 'indicatorId'>>
    ) => {
      persistUpdate((prev) => {
        const current = prev.configs[indicatorId];
        if (!current) return prev;
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          configs: {
            ...prev.configs,
            [indicatorId]: {
              ...current,
              ...patch,
              indicatorId,
            },
          },
        };
      });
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

  const objectiveEvaluations = useMemo(
    () => evaluateAllObjectives(state),
    [state]
  );

  const summary = useMemo(
    () => buildDashboardSummary(state, objectiveEvaluations),
    [state, objectiveEvaluations]
  );

  const value = useMemo<StrategicDataContextValue>(
    () => ({
      state,
      isHydrated,
      objectiveEvaluations,
      summary,
      upsertMeasurement,
      bulkUpsertMeasurements,
      deleteMeasurement,
      updateIndicatorConfig,
      resetToEmpty,
      loadDemoData,
      importJsonBackup,
    }),
    [
      state,
      isHydrated,
      objectiveEvaluations,
      summary,
      upsertMeasurement,
      bulkUpsertMeasurements,
      deleteMeasurement,
      updateIndicatorConfig,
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
