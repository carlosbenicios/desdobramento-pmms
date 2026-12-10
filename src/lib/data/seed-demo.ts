import {
  ALL_INDICATORS,
  DEFAULT_CYCLE_ID,
  DEFAULT_CYCLES,
  PILOT_PRESET_IDS,
} from '@/lib/domain/portaria-002-2025';
import type {
  IndicatorConfig,
  MeasurementRecord,
  StrategicStoreState,
  VerificationStatus,
} from '@/lib/domain/types';

export const STORE_SCHEMA_VERSION = 3;

const DEFAULT_PILOT_SET = new Set(PILOT_PRESET_IDS.estratificado);

export function createDefaultConfigs(
  baselineYear = 2025
): Record<string, IndicatorConfig> {
  const configs: Record<string, IndicatorConfig> = {};
  for (const ind of ALL_INDICATORS) {
    configs[ind.id] = {
      indicatorId: ind.id,
      baselineYear,
      responsibleUnit: ind.defaultResponsible,
      frequency: ind.defaultFrequency,
      sourceMode: 'manual',
      futureSourceNotes: ind.suggestedFutureSource,
      inPilotScope: DEFAULT_PILOT_SET.has(ind.id),
    };
  }
  return configs;
}

export function createEmptyStoreState(): StrategicStoreState {
  const configs2026 = createDefaultConfigs(2025);
  const configs2028 = createDefaultConfigs(2027);
  return {
    schemaVersion: STORE_SCHEMA_VERSION,
    isDemoData: false,
    updatedAt: new Date().toISOString(),
    activeCycleId: DEFAULT_CYCLE_ID,
    cycles: DEFAULT_CYCLES.map((c) => ({ ...c })),
    cycleConfigs: {
      'DDE-2026-2027': configs2026,
      'DDE-2028-2029': configs2028,
    },
    configs: configs2026,
    measurements: [],
  };
}

/**
 * Gera um conjunto realista de dados simulados (2026-Q1 a 2026-Q3) apenas para
 * demonstração inicial dos painéis, gráficos e regras de cálculo da Portaria.
 * Pode ser limpo com um clique para iniciar os lançamentos oficiais da PMMS.
 */
export function createDemoStoreState(): StrategicStoreState {
  const configs = createDefaultConfigs();

  // Linhas de base (2025) simuladas para indicadores de variação percentual
  const baselines: Record<string, number> = {
    'IND-03.1': 1420, // Fiscalização ambiental
    'IND-03.2': 380, // Educação ambiental
    'IND-04.1': 185, // Conselhos de segurança
    'IND-04.2': 48000, // Prevenção primária (pessoas)
    'IND-05.2': 240, // Presença institucional eventos/entrevistas
    'IND-05.3': 18500, // Participantes eventos PM
    'IND-12.2': 6.8, // % absenteísmo
    'IND-13.1': 30, // Capacitações em parceria
    'IND-17.1': 148.5, // kWh / efetivo
    'IND-17.2': 12.4, // m³ / efetivo
    'IND-18.1': 18500000, // R$ convênios e emendas
  };

  for (const [id, val] of Object.entries(baselines)) {
    if (configs[id]) {
      configs[id].baselineValue = val;
    }
  }

  // Sub-métricas da Linha de Base para IND-05.1 (Redes Sociais)
  if (configs['IND-05.1']) {
    configs['IND-05.1'].baselineSubMetrics = {
      seguidores: 125000,
      contas_alcancadas: 840000,
      compartilhamentos: 32000,
    };
  }

  const series: Array<{
    indicatorId: string;
    values: Array<{
      period: string;
      value: number | null;
      subMetricValues?: Record<string, number>;
      numerator?: number;
      denominator?: number;
      notes?: string;
    }>;
  }> = [
    // OE 1 — Segurança / Crimes violentos (metas: <16.5, <2.59, <9.8, <430)
    {
      indicatorId: 'IND-01.1',
      values: [
        { period: '2026-Q1', value: 17.8, notes: 'Série simulada 1º trimestre' },
        { period: '2026-Q2', value: 16.9 },
        { period: '2026-Q3', value: 15.9, notes: 'Redução sustentada após reforço de radiopatrulha' },
      ],
    },
    {
      indicatorId: 'IND-01.2',
      values: [
        { period: '2026-Q1', value: 2.85 },
        { period: '2026-Q2', value: 2.74 },
        { period: '2026-Q3', value: 2.68, notes: 'Próximo ao teto — reforço PROMUSE' },
      ],
    },
    {
      indicatorId: 'IND-01.3',
      values: [
        { period: '2026-Q1', value: 10.6 },
        { period: '2026-Q2', value: 10.1 },
        { period: '2026-Q3', value: 9.4 },
      ],
    },
    {
      indicatorId: 'IND-01.4',
      values: [
        { period: '2026-Q1', value: 492 },
        { period: '2026-Q2', value: 478 },
        { period: '2026-Q3', value: 505, notes: 'Alta sazonal em áreas centrais — requer ação focal' },
      ],
    },

    // OE 2 — Atendimento COPOM (<2h, 100%)
    {
      indicatorId: 'IND-02.1',
      values: [
        { period: '2026-Q1', value: 2.25 },
        { period: '2026-Q2', value: 2.05 },
        { period: '2026-Q3', value: 1.85, notes: 'Tempo médio de 1h 51min consolidado' },
      ],
    },
    {
      indicatorId: 'IND-02.2',
      values: [
        { period: '2026-Q1', value: 92.4, numerator: 46200, denominator: 50000 },
        { period: '2026-Q2', value: 95.1, numerator: 48501, denominator: 51000 },
        { period: '2026-Q3', value: 96.8, numerator: 50336, denominator: 52000 },
      ],
    },

    // OE 3 — Meio ambiente (+5%, +5%)
    {
      indicatorId: 'IND-03.1',
      values: [
        { period: '2026-Q1', value: 1435 },
        { period: '2026-Q2', value: 1468 },
        { period: '2026-Q3', value: 1502 },
      ],
    },
    {
      indicatorId: 'IND-03.2',
      values: [
        { period: '2026-Q1', value: 386 },
        { period: '2026-Q2', value: 392 },
        { period: '2026-Q3', value: 396 },
      ],
    },

    // OE 4 — Sociedade (+7%, +5%)
    {
      indicatorId: 'IND-04.1',
      values: [
        { period: '2026-Q1', value: 189 },
        { period: '2026-Q2', value: 194 },
        { period: '2026-Q3', value: 199 },
      ],
    },
    {
      indicatorId: 'IND-04.2',
      values: [
        { period: '2026-Q1', value: 48400 },
        { period: '2026-Q2', value: 49300 },
        { period: '2026-Q3', value: 50100 },
      ],
    },

    // OE 5 — Imagem institucional (+10% cada rede social, +5% eventos externos, +5% participantes)
    {
      indicatorId: 'IND-05.1',
      values: [
        {
          period: '2026-Q1',
          value: null,
          subMetricValues: {
            seguidores: 129500,
            contas_alcancadas: 875000,
            compartilhamentos: 33200,
          },
        },
        {
          period: '2026-Q2',
          value: null,
          subMetricValues: {
            seguidores: 134200,
            contas_alcancadas: 902000,
            compartilhamentos: 34400,
          },
        },
        {
          period: '2026-Q3',
          value: null,
          subMetricValues: {
            seguidores: 138400, // +10.7% (atingida)
            contas_alcancadas: 931000, // +10.8% (atingida)
            compartilhamentos: 34800, // +8.75% (em evolução)
          },
          notes: 'Seguidores e alcance já superaram +10%; compartilhamentos em +8,8%',
        },
      ],
    },
    {
      indicatorId: 'IND-05.2',
      values: [
        { period: '2026-Q1', value: 244 },
        { period: '2026-Q2', value: 250 },
        { period: '2026-Q3', value: 256 },
      ],
    },
    {
      indicatorId: 'IND-05.3',
      values: [
        { period: '2026-Q1', value: 18200 },
        { period: '2026-Q2', value: 18900 },
        { period: '2026-Q3', value: 19650 },
      ],
    },

    // OE 6 — Programas revisados (100%)
    {
      indicatorId: 'IND-06.1',
      values: [
        { period: '2026-Q1', value: 30, numerator: 6, denominator: 20 },
        { period: '2026-Q2', value: 55, numerator: 11, denominator: 20 },
        { period: '2026-Q3', value: 75, numerator: 15, denominator: 20 },
      ],
    },

    // OE 7 — Gestão estratégica (125 pts MEG, 60% gov, 100% unidades plano gestão)
    {
      indicatorId: 'IND-07.1',
      values: [
        { period: '2026-Q1', value: 78 },
        { period: '2026-Q2', value: 94 },
        { period: '2026-Q3', value: 108 },
      ],
    },
    {
      indicatorId: 'IND-07.2',
      values: [
        { period: '2026-Q1', value: 28 },
        { period: '2026-Q2', value: 42 },
        { period: '2026-Q3', value: 52 },
      ],
    },
    {
      indicatorId: 'IND-07.3',
      values: [
        { period: '2026-Q1', value: 35, numerator: 21, denominator: 60 },
        { period: '2026-Q2', value: 58.3, numerator: 35, denominator: 60 },
        { period: '2026-Q3', value: 73.3, numerator: 44, denominator: 60 },
      ],
    },

    // OE 8 — Gestão por processos (20% POP, 20% PAP)
    {
      indicatorId: 'IND-08.1',
      values: [
        { period: '2026-Q1', value: 8 },
        { period: '2026-Q2', value: 14 },
        { period: '2026-Q3', value: 21 },
      ],
    },
    {
      indicatorId: 'IND-08.2',
      values: [
        { period: '2026-Q1', value: 6 },
        { period: '2026-Q2', value: 11 },
        { period: '2026-Q3', value: 16 },
      ],
    },

    // OE 9 — Projetos condições de trabalho (50%)
    {
      indicatorId: 'IND-09.1',
      values: [
        { period: '2026-Q1', value: 15, numerator: 9, denominator: 60 },
        { period: '2026-Q2', value: 26.7, numerator: 16, denominator: 60 },
        { period: '2026-Q3', value: 36.7, numerator: 22, denominator: 60 },
      ],
    },

    // OE 10 — COPOM (100% padronizadas, 25% regionais)
    {
      indicatorId: 'IND-10.1',
      values: [
        { period: '2026-Q1', value: 45 },
        { period: '2026-Q2', value: 65 },
        { period: '2026-Q3', value: 80 },
      ],
    },
    {
      indicatorId: 'IND-10.2',
      values: [
        { period: '2026-Q1', value: 0 },
        { period: '2026-Q2', value: 12.5, numerator: 1, denominator: 8 },
        { period: '2026-Q3', value: 25, numerator: 2, denominator: 8 },
      ],
    },

    // OE 11 — Infraestrutura tecnológica (100% protocolo, 100% data center)
    {
      indicatorId: 'IND-11.1',
      values: [
        { period: '2026-Q1', value: 40 },
        { period: '2026-Q2', value: 75 },
        { period: '2026-Q3', value: 100, notes: 'Publicado em BCG — protocolo em vigor' },
      ],
    },
    {
      indicatorId: 'IND-11.2',
      values: [
        { period: '2026-Q1', value: 55 },
        { period: '2026-Q2', value: 72 },
        { period: '2026-Q3', value: 86 },
      ],
    },

    // OE 12 — Valorização (25% PSOPM, -10% absenteísmo)
    {
      indicatorId: 'IND-12.1',
      values: [
        { period: '2026-Q1', value: 8 },
        { period: '2026-Q2', value: 14 },
        { period: '2026-Q3', value: 19 },
      ],
    },
    {
      indicatorId: 'IND-12.2',
      values: [
        { period: '2026-Q1', value: 6.75 },
        { period: '2026-Q2', value: 6.62 },
        { period: '2026-Q3', value: 6.45 },
      ],
    },

    // OE 13 — APM/CEFAP (+10% capacitações parceria)
    {
      indicatorId: 'IND-13.1',
      values: [
        { period: '2026-Q1', value: 31 },
        { period: '2026-Q2', value: 32 },
        { period: '2026-Q3', value: 34 },
      ],
    },

    // OE 14 — Nivelamento (50% unidades, 4 eventos)
    {
      indicatorId: 'IND-14.1',
      values: [
        { period: '2026-Q1', value: 12 },
        { period: '2026-Q2', value: 22 },
        { period: '2026-Q3', value: 31 },
      ],
    },
    {
      indicatorId: 'IND-14.2',
      values: [
        { period: '2026-Q1', value: 1 },
        { period: '2026-Q2', value: 2 },
        { period: '2026-Q3', value: 3 },
      ],
    },

    // OE 15 — Talentos e competências (75% indicadores GP, 25% sistema talentos)
    {
      indicatorId: 'IND-15.1',
      values: [
        { period: '2026-Q1', value: 25 },
        { period: '2026-Q2', value: 45 },
        { period: '2026-Q3', value: 60 },
      ],
    },
    {
      indicatorId: 'IND-15.2',
      values: [
        { period: '2026-Q1', value: 5 },
        { period: '2026-Q2', value: 8 },
        { period: '2026-Q3', value: 9, notes: 'Fase de especificação técnica — atraso no cronograma' },
      ],
    },

    // OE 16 — Controle financeiro/orçamentário (50%)
    {
      indicatorId: 'IND-16.1',
      values: [
        { period: '2026-Q1', value: 15 },
        { period: '2026-Q2', value: 30 },
        { period: '2026-Q3', value: 42 },
      ],
    },

    // OE 17 — Redução de custeio (-5% energia/efetivo, -5% água/efetivo)
    {
      indicatorId: 'IND-17.1',
      values: [
        { period: '2026-Q1', value: 147.2 },
        { period: '2026-Q2', value: 144.8 },
        { period: '2026-Q3', value: 142.1 },
      ],
    },
    {
      indicatorId: 'IND-17.2',
      values: [
        { period: '2026-Q1', value: 12.6 },
        { period: '2026-Q2', value: 12.8 },
        { period: '2026-Q3', value: 12.7, notes: 'Consumo acima da base — revisar vazamentos e hidrômetros' },
      ],
    },

    // OE 18 — Captação de recursos (+15% sobre R$ 18.500.000)
    {
      indicatorId: 'IND-18.1',
      values: [
        { period: '2026-Q1', value: 19100000 },
        { period: '2026-Q2', value: 20400000 },
        { period: '2026-Q3', value: 21650000, notes: 'Novos convênios federais e emendas de bancada empenhados' },
      ],
    },
  ];

  const measurements: MeasurementRecord[] = [];
  const nowIso = new Date().toISOString();
  const pendingDemoKeys = new Set([
    'IND-01.1:2026-Q3',
    'IND-02.1:2026-Q3',
    'IND-05.1:2026-Q3',
    'IND-18.1:2026-Q3',
  ]);
  const returnedDemoKeys = new Set(['IND-17.2:2026-Q3']);

  for (const item of series) {
    for (const v of item.values) {
      const compositeKey = `${item.indicatorId}:${v.period}`;
      let verificationStatus: VerificationStatus = 'verified';
      let verifiedBy: string | undefined = 'PM-2 / DPE (Validação Simulada)';
      let verifiedAt: string | undefined = nowIso;
      let verificationNotes: string | undefined;

      if (pendingDemoKeys.has(compositeKey)) {
        verificationStatus = 'pending_review';
        verifiedBy = undefined;
        verifiedAt = undefined;
      } else if (returnedDemoKeys.has(compositeKey)) {
        verificationStatus = 'returned';
        verifiedBy = 'PM-2 (Auditoria PoC)';
        verifiedAt = nowIso;
        verificationNotes =
          'Confirmar efetivo de referência e anexar faturas consolidadas do trimestre.';
      }

      measurements.push({
        id: `demo-${item.indicatorId}-${v.period}`,
        cycleId: DEFAULT_CYCLE_ID,
        indicatorId: item.indicatorId,
        period: v.period,
        value: v.value,
        subMetricValues: v.subMetricValues,
        numerator: v.numerator,
        denominator: v.denominator,
        notes: v.notes,
        scope: 'PMMS - Estado (Consolidado)',
        recordedBy: 'Simulação Inicial',
        recordedAt: nowIso,
        sourceMode: 'manual',
        verificationStatus,
        verifiedBy,
        verifiedAt,
        verificationNotes,
      });
    }
  }

  return {
    schemaVersion: STORE_SCHEMA_VERSION,
    isDemoData: true,
    updatedAt: nowIso,
    activeCycleId: DEFAULT_CYCLE_ID,
    cycles: DEFAULT_CYCLES.map((c) => ({ ...c })),
    cycleConfigs: {
      'DDE-2026-2027': configs,
      'DDE-2028-2029': createDefaultConfigs(2027),
    },
    configs,
    measurements,
  };
}
