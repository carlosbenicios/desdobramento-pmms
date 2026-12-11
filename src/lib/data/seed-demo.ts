import {
  ALL_INDICATORS,
  DEFAULT_CYCLE_ID,
  DEFAULT_CYCLES,
  PILOT_PRESET_IDS,
  STRATEGIC_OBJECTIVES,
} from '@/lib/domain/portaria-002-2025';
import {
  DEFAULT_USER_ID,
  getDefaultOwnerUnitForObjective,
  getDefaultPdclForIndicator,
} from '@/lib/domain/org-hierarchy';
import type {
  ActionPlan5W2H,
  EvidenceReport,
  IndicatorConfig,
  InitiativeConfig,
  MeasurementRecord,
  ObjectiveGovernanceConfig,
  StrategicStoreState,
  TacticalPlan,
  VerificationStatus,
} from '@/lib/domain/types';

export const STORE_SCHEMA_VERSION = 5;

const DEFAULT_PILOT_SET = new Set(PILOT_PRESET_IDS.estratificado);

export function createDefaultObjectiveGovernance(): Record<
  string,
  ObjectiveGovernanceConfig
> {
  const map: Record<string, ObjectiveGovernanceConfig> = {};
  for (const oe of STRATEGIC_OBJECTIVES) {
    map[oe.id] = {
      objectiveId: oe.id,
      ownerUnitId: getDefaultOwnerUnitForObjective(oe.id),
      cycleTargets: {
        ciclo1: 25,
        ciclo2: 50,
        ciclo3: 75,
        ciclo4: 100,
      },
    };
  }
  return map;
}

export function createDefaultInitiativeConfigs(): Record<
  string,
  InitiativeConfig
> {
  const map: Record<string, InitiativeConfig> = {};
  for (const oe of STRATEGIC_OBJECTIVES) {
    const ddeIes = oe.initiatives.filter((ie) => ie.inDde2026 !== false);
    const activeSet = ddeIes.length > 0 ? ddeIes : oe.initiatives;
    const count = Math.max(1, activeSet.length);
    const baseWeight = Math.floor(100 / count);
    const remainder = 100 - baseWeight * count;

    let ddeIdx = 0;
    oe.initiatives.forEach((ie) => {
      const isDde = activeSet.some((a) => a.code === ie.code);
      const weight = isDde
        ? baseWeight + (ddeIdx === 0 ? remainder : 0)
        : 0;
      const indIdx = isDde ? ddeIdx : 0;
      if (isDde) ddeIdx++;
      map[ie.code] = {
        ieCode: ie.code,
        objectiveId: oe.id,
        weightPercent: weight,
        linkedIndicatorId:
          oe.indicators[indIdx]?.id ?? oe.indicators[0]?.id,
      };
    });
  }
  return map;
}

export function createDefaultConfigs(
  baselineYear = 2025
): Record<string, IndicatorConfig> {
  const configs: Record<string, IndicatorConfig> = {};
  for (const oe of STRATEGIC_OBJECTIVES) {
    oe.indicators.forEach((ind, idx) => {
      const isPhaseFriendly =
        ind.ruleType === 'percentage_target' &&
        (ind.id === 'IND-06.1' ||
          ind.id === 'IND-07.3' ||
          ind.id === 'IND-09.1' ||
          ind.id === 'IND-10.1' ||
          ind.id === 'IND-14.1');
      configs[ind.id] = {
        indicatorId: ind.id,
        baselineYear,
        responsibleUnit: ind.defaultResponsible,
        frequency: ind.defaultFrequency,
        sourceMode: 'manual',
        futureSourceNotes: ind.suggestedFutureSource,
        inPilotScope: DEFAULT_PILOT_SET.has(ind.id),
        pdclCategory: getDefaultPdclForIndicator(ind),
        nature:
          ind.ruleType === 'max_threshold' ? 'patamar' : 'cumulativa',
        calculationMode: isPhaseFriendly
          ? 'regra_a_fases'
          : 'regra_b_numerica',
        annualTargets: {
          ciclo1: 25,
          ciclo2: 50,
          ciclo3: 75,
          ciclo4: 100,
        },
        linkedIeCode: oe.initiatives[idx]?.code ?? oe.initiatives[0]?.code,
        formulaDescription:
          ind.ruleType === 'max_threshold'
            ? `Manter valor apurado abaixo de ${ind.targetValue} ${ind.unit}`
            : ind.ruleType === 'percentage_target' || ind.ruleType === 'min_target'
            ? `(Valor Realizado / ${ind.targetValue} ${ind.unit}) × 100`
            : ind.ruleType === 'percent_increase'
            ? `((Valor Atual - Base ${baselineYear}) / Base ${baselineYear}) × 100 ≥ +${ind.targetPercentChange}%`
            : `((Base ${baselineYear} - Valor Atual) / Base ${baselineYear}) × 100 ≥ ${ind.targetPercentChange}%`,
      };
    });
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
    activeUserId: DEFAULT_USER_ID,
    cycles: DEFAULT_CYCLES.map((c) => ({ ...c })),
    cycleConfigs: {
      'DDE-2026-2027': configs2026,
      'DDE-2028-2029': configs2028,
    },
    configs: configs2026,
    measurements: [],
    strategicMap: {
      title: 'Mapa Estratégico Institucional — PMMS (PEI / DDE)',
    },
    objectiveGovernance: createDefaultObjectiveGovernance(),
    initiativeConfigs: createDefaultInitiativeConfigs(),
    tacticalPlans: [],
    actionPlans: [],
    evidenceReports: [],
  };
}

export function createDemoWorkflowSeed(nowIso: string): {
  tacticalPlans: TacticalPlan[];
  actionPlans: ActionPlan5W2H[];
  evidenceReports: EvidenceReport[];
} {
  const tacticalPlans: TacticalPlan[] = [
    {
      id: 'plan-ps-cpm-001',
      docCode: 'PMMS-PS-2026-CPM-001',
      cycleId: DEFAULT_CYCLE_ID,
      kind: 'setorial',
      unitId: 'CPM',
      title: 'Plano Setorial do CPM — Enfrentamento a Crimes Violentos (OE 1)',
      status: 'homologado',
      planIndicators: [
        {
          id: 'pind-cpm-1',
          code: 'IND-SET-CPM-01',
          name: 'Taxa de CVLI na Região Metropolitana (por 100 mil hab.)',
          unit: 'por 100 mil hab.',
          baselineValue: 18.4,
          targetValue: 15.5,
          currentValue: 16.1,
          polarity: 'menor_melhor',
        },
        {
          id: 'pind-cpm-2',
          code: 'IND-SET-CPM-02',
          name: 'Índice de cumprimento de cartões-programa de radiopatrulha (CPM)',
          unit: '%',
          baselineValue: 68,
          targetValue: 95,
          currentValue: 88,
          polarity: 'maior_melhor',
        },
      ],
      assignments: [
        {
          id: 'asg-cpm-1',
          actionCode: 'AS-CPM-01',
          actionTitle:
            'Redesenhar malha metropolitana de radiopatrulha por manchas criminais e rondas comunitárias',
          objectiveId: 'OE-01',
          ieCode: 'OE1.IE1',
          indicatorId: 'IND-01.1',
          executionMethod: '5w2h',
          executorUnitId: '1BPM-P3',
          executorName: 'Cap QOPM Chefe da P3 (1º BPM)',
          assignedAt: '2026-01-18T12:00:00.000Z',
        },
        {
          id: 'asg-cpm-2',
          actionCode: 'AS-CPM-02',
          actionTitle:
            'Expandir visitas fiscalizatórias PROMUSE e resposta integrada a violência doméstica na Capital',
          objectiveId: 'OE-01',
          ieCode: 'OE1.IE12',
          indicatorId: 'IND-01.2',
          executionMethod: 'okr',
          executorUnitId: '9BPM-P3',
          executorName: 'Cap QOPM Chefe da P3 (9º BPM)',
          assignedAt: '2026-01-18T12:00:00.000Z',
        },
      ],
      createdBy: 'Cel QOPM Comandante do CPM',
      createdAt: '2026-01-18T12:00:00.000Z',
      submittedAt: '2026-01-20T14:30:00.000Z',
      homologatedBy: 'TC QOPM Kirly Douglas (DPE)',
      homologatedAt: '2026-01-22T16:10:00.000Z',
      homologationNotes:
        'Rol taxativo aderente ao OE 1; indicadores setoriais e baseline congelados para o Ciclo 1.',
    },
    {
      id: 'plan-po-1bpm-001',
      docCode: 'PMMS-PO-2026-1BPM-001',
      cycleId: DEFAULT_CYCLE_ID,
      kind: 'operacional',
      unitId: '1BPM',
      parentSectoralPlanId: 'plan-ps-cpm-001',
      title: 'Plano Operacional do 1º BPM — Reestruturação de Radiopatrulha e Comunitário',
      status: 'homologado',
      planIndicators: [
        {
          id: 'pind-1bpm-1',
          code: 'IND-OP-1BPM-01',
          name: 'Percentual de hotspots cobertos em turno crítico (1º BPM)',
          unit: '%',
          baselineValue: 55,
          targetValue: 90,
          currentValue: 82,
          polarity: 'maior_melhor',
        },
        {
          id: 'pind-1bpm-2',
          code: 'IND-OP-1BPM-02',
          name: 'Rodadas de Polícia Comunitária com CONSEGs no trimestre',
          unit: 'rodadas',
          baselineValue: 6,
          targetValue: 16,
          currentValue: 14,
          polarity: 'maior_melhor',
        },
      ],
      assignments: [
        {
          id: 'asg-1bpm-1',
          actionCode: 'AO-1BPM-01',
          actionTitle:
            'Executar cartões-programa georreferenciados nos 8 setores prioritários da Área Central',
          objectiveId: 'OE-01',
          ieCode: 'OE1.IE1',
          indicatorId: 'IND-01.1',
          parentPlanId: 'plan-ps-cpm-001',
          parentAssignmentId: 'asg-cpm-1',
          executionMethod: '5w2h',
          executorUnitId: '1BPM-P3',
          executorName: 'Cap QOPM Chefe da P3 (1º BPM)',
          assignedAt: '2026-01-25T10:00:00.000Z',
        },
      ],
      createdBy: 'Ten-Cel QOPM Comandante do 1º BPM',
      createdAt: '2026-01-25T10:00:00.000Z',
      submittedAt: '2026-01-26T09:15:00.000Z',
      homologatedBy: 'Maj QOPM Wardivan Araújo (DPE)',
      homologatedAt: '2026-01-28T15:40:00.000Z',
      homologationNotes:
        'Alinhado à Ação Setorial AS-CPM-01; homologado e ativo para execução.',
    },
    {
      id: 'plan-ps-deip-002',
      docCode: 'PMMS-PS-2026-DEIP-002',
      cycleId: DEFAULT_CYCLE_ID,
      kind: 'setorial',
      unitId: 'DEIP',
      title: 'Plano Setorial da DEIP — Nivelamento e Treinamento Continuado (OE 14)',
      status: 'homologado',
      planIndicators: [
        {
          id: 'pind-deip-1',
          code: 'IND-SET-DEIP-01',
          name: 'Percentual do efetivo operacional nivelado no ano',
          unit: '%',
          baselineValue: 18,
          targetValue: 60,
          currentValue: 41,
          polarity: 'maior_melhor',
        },
        {
          id: 'pind-deip-2',
          code: 'IND-SET-DEIP-02',
          name: 'Polos regionais de ensino ativados (CPAs 1 a 4)',
          unit: 'polos',
          baselineValue: 1,
          targetValue: 4,
          currentValue: 3,
          polarity: 'maior_melhor',
        },
      ],
      assignments: [
        {
          id: 'asg-deip-1',
          actionCode: 'AS-DEIP-01',
          actionTitle:
            'Implantar Programa Modular de Nivelamento e Multiplicadores nas OPMs',
          objectiveId: 'OE-14',
          ieCode: 'OE14.IE1',
          indicatorId: 'IND-14.1',
          executionMethod: '5w2h',
          executorUnitId: 'APM-DE',
          executorName: 'Cap QOPM Chefe Div. Ensino (APM)',
          assignedAt: '2026-01-21T11:00:00.000Z',
        },
        {
          id: 'asg-deip-2',
          actionCode: 'AS-DEIP-02',
          actionTitle:
            'Realizar circuito estadual de simpósios, workshops e encontros técnicos da PMMS',
          objectiveId: 'OE-14',
          ieCode: 'OE14.IE4',
          indicatorId: 'IND-14.2',
          executionMethod: 'okr',
          executorUnitId: 'APM-DE',
          executorName: 'Cap QOPM Chefe Div. Ensino (APM)',
          assignedAt: '2026-01-21T11:00:00.000Z',
        },
      ],
      createdBy: 'Cel QOPM Diretor da DEIP',
      createdAt: '2026-01-21T11:00:00.000Z',
      submittedAt: '2026-01-22T10:00:00.000Z',
      homologatedBy: 'TC QOPM Kirly Douglas (DPE)',
      homologatedAt: '2026-01-24T17:00:00.000Z',
      homologationNotes: 'Plano setorial homologado com metas de capacitação do Ciclo 1.',
    },
    {
      id: 'plan-po-apm-003',
      docCode: 'PMMS-PO-2026-APM-003',
      cycleId: DEFAULT_CYCLE_ID,
      kind: 'operacional',
      unitId: 'APM',
      parentSectoralPlanId: 'plan-ps-deip-002',
      title: 'Plano Operacional da APM/CEFAP — Execução de Turmas e Simpósios',
      status: 'homologado',
      planIndicators: [
        {
          id: 'pind-apm-1',
          code: 'IND-OP-APM-01',
          name: 'Instrutores multiplicadores certificados no biênio',
          unit: 'instrutores',
          baselineValue: 20,
          targetValue: 160,
          currentValue: 112,
          polarity: 'maior_melhor',
        },
      ],
      assignments: [
        {
          id: 'asg-apm-op-1',
          actionCode: 'AO-APM-01',
          actionTitle:
            'Executar o calendário de simpósios e workshops técnicos com metas OKR trimestrais',
          objectiveId: 'OE-14',
          ieCode: 'OE14.IE4',
          indicatorId: 'IND-14.2',
          parentPlanId: 'plan-ps-deip-002',
          parentAssignmentId: 'asg-deip-2',
          executionMethod: 'okr',
          executorUnitId: 'APM-DE',
          executorName: 'Cap QOPM Chefe Div. Ensino (APM)',
          assignedAt: '2026-01-29T09:00:00.000Z',
        },
      ],
      createdBy: 'Ten-Cel QOPM Comandante da APM/CEFAP',
      createdAt: '2026-01-29T09:00:00.000Z',
      submittedAt: '2026-01-30T11:00:00.000Z',
      homologatedBy: 'TC QOPM Kirly Douglas (DPE)',
      homologatedAt: '2026-02-01T14:00:00.000Z',
      homologationNotes: 'Alinhado à Ação Setorial AS-DEIP-02 (execução via OKR).',
    },
    {
      id: 'plan-po-3bpm-002',
      docCode: 'PMMS-PO-2026-3BPM-002',
      cycleId: DEFAULT_CYCLE_ID,
      kind: 'operacional',
      unitId: '3BPM',
      parentSectoralPlanId: 'plan-ps-cpm-001',
      title: 'Plano Operacional do 3º BPM (Dourados) — Patrulhamento Focal OE 1',
      status: 'aguardando_homologacao',
      planIndicators: [
        {
          id: 'pind-3bpm-1',
          code: 'IND-OP-3BPM-01',
          name: 'Operações integradas de saturação em Dourados',
          unit: 'operações',
          baselineValue: 12,
          targetValue: 36,
          currentValue: 18,
          polarity: 'maior_melhor',
        },
      ],
      assignments: [
        {
          id: 'asg-3bpm-1',
          actionCode: 'AO-3BPM-01',
          actionTitle:
            'Replicar cartões-programa orientados por manchas criminais no 3º BPM',
          objectiveId: 'OE-01',
          ieCode: 'OE1.IE1',
          indicatorId: 'IND-01.1',
          parentPlanId: 'plan-ps-cpm-001',
          parentAssignmentId: 'asg-cpm-1',
          executionMethod: '5w2h',
          executorUnitId: '3BPM',
          executorName: 'Maj QOPM Subcomandante 3º BPM',
          assignedAt: '2026-02-04T13:00:00.000Z',
        },
      ],
      createdBy: 'Ten-Cel QOPM Comandante do 3º BPM',
      createdAt: '2026-02-04T13:00:00.000Z',
      submittedAt: '2026-02-05T10:20:00.000Z',
    },
  ];

  const actionPlans: ActionPlan5W2H[] = [
    {
      id: 'pa-1bpm-001',
      docCode: 'PMMS-5W2H-2026-1BPM-001',
      cycleId: DEFAULT_CYCLE_ID,
      planId: 'plan-po-1bpm-001',
      planKind: 'operacional',
      assignmentId: 'asg-1bpm-1',
      objectiveId: 'OE-01',
      ieCode: 'OE1.IE1',
      indicatorId: 'IND-01.1',
      unitId: '1BPM-P3',
      ownerUnitId: 'CPM',
      executionMethod: '5w2h',
      what: 'Reestruturar malha de setores de radiopatrulha com base em manchas criminais (hotspots) e ampliar rondas comunitárias na área central.',
      why: 'OE1.IE1 → AS-CPM-01 → AO-1BPM-01: Reestruturar o policiamento de radiopatrulha nas cidades e o policiamento comunitário.',
      where: 'Área de atuação do 1º BPM — Região Central e bairros prioritários de Campo Grande/MS.',
      whenStart: '2026-02-01',
      whenEnd: '2026-12-15',
      who: 'Cap QOPM Chefe da P3 (1º BPM)',
      how: 'Mapeamento georreferenciado semanal com a PM-2, redistribuição de guarnições por faixa horária crítica, publicação de Diretriz Operacional em BCG e auditoria mensal de cartões-programa.',
      howMuch: 'Recursos orgânicos do 1º BPM (viaturas e efetivo existente; custo adicional R$ 0,00).',
      status: 'em_execucao',
      createdBy: 'Cap QOPM Chefe da P3 (1º BPM)',
      createdAt: '2026-02-01T09:00:00.000Z',
      approvedByGestor: 'Cel QOPM Comandante do CPM',
      approvedAtGestor: '2026-02-03T14:20:00.000Z',
      gestorNotes: 'Plano 5W2H aprovado na etapa Ida — aderente à meta de redução de CVLI.',
      phases: [
        {
          id: 'ph-1bpm-1',
          order: 1,
          title: 'Fase 1 — Diagnóstico Georreferenciado e Redesenho de Setores',
          dueDate: '2026-03-31',
          weightPercent: 25,
          expectedDeliverable: 'Relatório técnico de manchas criminais e mapa de novos setores aprovado.',
          status: 'homologada',
        },
        {
          id: 'ph-1bpm-2',
          order: 2,
          title: 'Fase 2 — Publicação de Diretriz Operacional e Cartões-Programa',
          dueDate: '2026-06-30',
          weightPercent: 25,
          expectedDeliverable: 'Diretriz Operacional publicada em BCG e 100% das guarnições instruídas.',
          status: 'homologada',
        },
        {
          id: 'ph-1bpm-3',
          order: 3,
          title: 'Fase 3 — Operação Assistida e Rodadas de Polícia Comunitária',
          dueDate: '2026-09-30',
          weightPercent: 25,
          expectedDeliverable: 'Relatório estatístico consolidado de 3º Trimestre + atas de reuniões comunitárias.',
          status: 'em_validacao_n1',
        },
        {
          id: 'ph-1bpm-4',
          order: 4,
          title: 'Fase 4 — Consolidação Anual e Avaliação de Impacto no Ciclo 1',
          dueDate: '2026-12-15',
          weightPercent: 25,
          expectedDeliverable: 'Relatório final do Ciclo 1 comprovando redução sustentada da taxa de CVLI.',
          status: 'pendente',
        },
      ],
    },
    {
      id: 'pa-apm-002',
      docCode: 'PMMS-5W2H-2026-APM-002',
      cycleId: DEFAULT_CYCLE_ID,
      planId: 'plan-ps-deip-002',
      planKind: 'setorial',
      assignmentId: 'asg-deip-1',
      objectiveId: 'OE-14',
      ieCode: 'OE14.IE1',
      indicatorId: 'IND-14.1',
      unitId: 'APM-DE',
      ownerUnitId: 'DEIP',
      executionMethod: '5w2h',
      what: 'Implantar o Programa Modular de Nivelamento e Desenvolvimento de Competências nas OPMs da Capital e Interior.',
      why: 'OE14.IE1 → AS-DEIP-01: Capacitar continuadamente policiais para os tipos de Policiamento Ostensivo.',
      where: 'APM/CEFAP e polos regionais de ensino nos CPAs 1 a 4.',
      whenStart: '2026-02-10',
      whenEnd: '2026-11-30',
      who: 'Cap QOPM Chefe Div. Ensino (APM)',
      how: 'Publicação de matriz curricular padronizada, formação de multiplicadores por CPA, aplicação presencial/EAD e emissão de certificação institucional.',
      howMuch: 'R$ 45.000,00 (dotação ordinária DEIP/APM para material didático e diárias de instrutores).',
      status: 'em_execucao',
      createdBy: 'Cap QOPM Chefe Div. Ensino (APM)',
      createdAt: '2026-02-10T10:30:00.000Z',
      approvedByGestor: 'Cel QOPM Diretor da DEIP',
      approvedAtGestor: '2026-02-12T16:00:00.000Z',
      gestorNotes: 'Aprovado para execução imediata em alinhamento com a meta IND 14.1.',
      phases: [
        {
          id: 'ph-apm-1',
          order: 1,
          title: 'Fase 1 — Aprovação da Matriz Curricular e Plano Pedagógico',
          dueDate: '2026-04-15',
          weightPercent: 25,
          expectedDeliverable: 'Portaria DEIP publicada em BCG instituindo a matriz de nivelamento.',
          status: 'homologada',
        },
        {
          id: 'ph-apm-2',
          order: 2,
          title: 'Fase 2 — Certificação da 1ª Turma de Multiplicadores (Capital e Interior)',
          dueDate: '2026-07-30',
          weightPercent: 25,
          expectedDeliverable: 'Certificados emitidos e relação nominal publicada em BCG (31% das unidades atendidas).',
          status: 'em_homologacao_n2',
        },
        {
          id: 'ph-apm-3',
          order: 3,
          title: 'Fase 3 — Expansão do Nivelamento para Unidades dos CPAs 1 a 4',
          dueDate: '2026-10-15',
          weightPercent: 25,
          expectedDeliverable: 'Termos de conclusão de turmas regionais e lista de presença certificada.',
          status: 'pendente',
        },
        {
          id: 'ph-apm-4',
          order: 4,
          title: 'Fase 4 — Avaliação de Retenção e Encerramento do Ciclo 1',
          dueDate: '2026-11-30',
          weightPercent: 25,
          expectedDeliverable: 'Relatório pedagógico final comprovando ≥ 50% das unidades com plano implementado.',
          status: 'pendente',
        },
      ],
    },
    {
      id: 'pa-apm-okr-004',
      docCode: 'PMMS-OKR-2026-APM-004',
      cycleId: DEFAULT_CYCLE_ID,
      planId: 'plan-po-apm-003',
      planKind: 'operacional',
      assignmentId: 'asg-apm-op-1',
      objectiveId: 'OE-14',
      ieCode: 'OE14.IE4',
      indicatorId: 'IND-14.2',
      unitId: 'APM-DE',
      ownerUnitId: 'DEIP',
      executionMethod: 'okr',
      what: 'Consolidar o circuito anual de simpósios, workshops e seminários técnicos de nivelamento da PMMS via OKR.',
      why: 'OE14.IE4 → AS-DEIP-02 → AO-APM-01: Fomentar simpósios, seminários, workshops e encontros de interesse institucional.',
      where: 'APM/CEFAP (Campo Grande) e transmissão simultânea para todos os CPAs.',
      whenStart: '2026-02-15',
      whenEnd: '2026-12-10',
      who: 'Cap QOPM Chefe Div. Ensino (APM)',
      how: 'Gestão trimestral por OKR com check-ins mensais de KRs mensuráveis.',
      howMuch: 'Recursos orgânicos APM/DEIP.',
      okrObjective:
        'Transformar a APM/CEFAP em polo estadual de atualização técnico-doutrinária com participação efetiva de todas as regiões do MS.',
      keyResults: [
        {
          id: 'kr-apm-1',
          title: 'Realizar 4 eventos institucionais (simpósios/workshops) certificados no ciclo',
          unit: 'eventos',
          startValue: 0,
          targetValue: 4,
          currentValue: 3,
          weightPercent: 40,
        },
        {
          id: 'kr-apm-2',
          title: 'Alcançar 800 policiais militares certificados com aproveitamento ≥ 80%',
          unit: 'policiais',
          startValue: 0,
          targetValue: 800,
          currentValue: 620,
          weightPercent: 35,
        },
        {
          id: 'kr-apm-3',
          title: 'Obter avaliação média de satisfação ≥ 90% dos participantes',
          unit: '%',
          startValue: 70,
          targetValue: 90,
          currentValue: 88,
          weightPercent: 25,
        },
      ],
      phases: [],
      status: 'em_execucao',
      createdBy: 'Cap QOPM Chefe Div. Ensino (APM)',
      createdAt: '2026-02-15T10:00:00.000Z',
      approvedByGestor: 'Cel QOPM Diretor da DEIP',
      approvedAtGestor: '2026-02-17T11:30:00.000Z',
      gestorNotes: 'OKR operacional alinhado à Ação Setorial AS-DEIP-02.',
    },
    {
      id: 'pa-9bpm-003',
      docCode: 'PMMS-OKR-2026-9BPM-003',
      cycleId: DEFAULT_CYCLE_ID,
      planId: 'plan-ps-cpm-001',
      planKind: 'setorial',
      assignmentId: 'asg-cpm-2',
      objectiveId: 'OE-01',
      ieCode: 'OE1.IE12',
      indicatorId: 'IND-01.2',
      unitId: '9BPM-P3',
      ownerUnitId: 'CPM',
      executionMethod: 'okr',
      what: 'Ampliar cobertura de visitas fiscalizatórias do PROMUSE e resposta integrada a ocorrências de violência doméstica.',
      why: 'OE1.IE12 → AS-CPM-02: Aumentar a capacidade de enfrentamento à violência contra as mulheres e grupos vulneráveis.',
      where: 'Região Norte/Leste de Campo Grande (área do 9º BPM).',
      whenStart: '2026-03-01',
      whenEnd: '2026-12-10',
      who: 'Cap QOPM Chefe da P3 (9º BPM)',
      how: 'Protocolo conjunto com a Casa da Mulher Brasileira, guarnição dedicada PROMUSE e monitoramento semanal de medidas protetivas.',
      howMuch: 'Recursos orgânicos do 9º BPM.',
      okrObjective:
        'Ampliar a proteção preventiva a mulheres com medidas protetivas na região do 9º BPM reduzindo reincidência.',
      keyResults: [
        {
          id: 'kr-9bpm-1',
          title: 'Aumentar visitas preventivas do PROMUSE de 120 para 300/trimestre',
          unit: 'visitas',
          startValue: 120,
          targetValue: 300,
          currentValue: 180,
          weightPercent: 50,
        },
        {
          id: 'kr-9bpm-2',
          title: 'Garantir 100% das medidas protetivas urgentes fiscalizadas em até 48h',
          unit: '%',
          startValue: 65,
          targetValue: 100,
          currentValue: 82,
          weightPercent: 50,
        },
      ],
      status: 'aguardando_validacao_gestor',
      createdBy: 'Cap QOPM Chefe da P3 (9º BPM)',
      createdAt: '2026-03-01T08:45:00.000Z',
      phases: [
        {
          id: 'ph-9bpm-1',
          order: 1,
          title: 'Fase 1 — Levantamento de Medidas Protetivas Ativas',
          dueDate: '2026-05-30',
          weightPercent: 50,
          expectedDeliverable: 'Mapa de risco e escala dedicada PROMUSE publicada.',
          status: 'pendente',
        },
        {
          id: 'ph-9bpm-2',
          order: 2,
          title: 'Fase 2 — Execução do Ciclo de Visitas e Balanço Anual',
          dueDate: '2026-12-10',
          weightPercent: 50,
          expectedDeliverable: 'Relatório estatístico de redução de feminicídio e reincidência.',
          status: 'pendente',
        },
      ],
    },
  ];

  const evidenceReports: EvidenceReport[] = [
    {
      id: 'ev-1bpm-001',
      docCode: 'PMMS-RE-2026-001',
      cycleId: DEFAULT_CYCLE_ID,
      actionPlanId: 'pa-1bpm-001',
      objectiveId: 'OE-01',
      ieCode: 'OE1.IE1',
      indicatorId: 'IND-01.1',
      phaseId: 'ph-1bpm-1',
      unitId: '1BPM-P3',
      ownerUnitId: 'CPM',
      period: '2026-Q1',
      executionSummary:
        'Concluído o mapeamento georreferenciado de manchas criminais dos últimos 24 meses em parceria com a PM-2, definindo 8 novos setores prioritários de radiopatrulha.',
      successFactors:
        'Integração rápida entre a P3 do 1º BPM e analistas criminais da PM-2 permitiu priorizar janelas críticas de quinta a domingo.',
      difficultiesGargalos:
        'Necessidade de padronização manual de endereços antigos nos registros de boletins para georreferenciamento.',
      institutionalLearning:
        'Adotar validação automática de coordenadas no despacho reduz em 40% o tempo de atualização mensal dos setores.',
      materialType: 'Relatório Estatístico',
      materialReference: 'Nota Técnica nº 014/P3-1ºBPM/2026 (Protocolo e-MS 31/004120/2026)',
      status: 'homologado',
      submittedBy: 'Cap QOPM Chefe da P3 (1º BPM)',
      submittedAt: '2026-03-28T16:00:00.000Z',
      validatedN1By: 'Cel QOPM Comandante do CPM',
      validatedN1At: '2026-03-30T11:20:00.000Z',
      validatedN1Notes: 'Entrega material conferida e coerente com o Plano Setorial do CPM.',
      homologatedN2By: 'TC QOPM Kirly Douglas (DPE)',
      homologatedN2At: '2026-04-02T15:10:00.000Z',
      homologatedN2Notes: 'Homologada Fase 1 (25%) — lastro documental completo.',
      pm2AuditOpinion:
        'Lastro documental verificado pela PM-2: base estatística consistente com os registros do 1º Trimestre.',
      pm2AuditedBy: 'TC QOPM José Roberto (PM-2)',
      pm2AuditedAt: '2026-04-03T09:30:00.000Z',
      validationTrail: [
        {
          step: 'submissao',
          actorName: 'Cap QOPM Chefe da P3 (1º BPM)',
          actorRole: 'executor',
          unitName: '1º BPM / P3',
          timestamp: '2026-03-28T16:00:00.000Z',
          notes: 'Submissão da evidência da Fase 1.',
        },
        {
          step: 'validacao_n1',
          actorName: 'Cel QOPM Comandante do CPM',
          actorRole: 'gestor_tatico',
          unitName: 'CPM',
          timestamp: '2026-03-30T11:20:00.000Z',
          notes: 'Entrega material conferida e coerente com o Plano Setorial do CPM.',
        },
        {
          step: 'homologacao_n2',
          actorName: 'TC QOPM Kirly Douglas (DPE)',
          actorRole: 'dpe_admin',
          unitName: 'DPE',
          timestamp: '2026-04-02T15:10:00.000Z',
          notes: 'Homologada Fase 1 (25%) — lastro documental completo.',
        },
        {
          step: 'parecer_pm2',
          actorName: 'TC QOPM José Roberto (PM-2)',
          actorRole: 'pm2_auditor',
          unitName: 'PM-2',
          timestamp: '2026-04-03T09:30:00.000Z',
          notes: 'Lastro documental verificado pela PM-2: base estatística consistente.',
        },
      ],
    },
    {
      id: 'ev-1bpm-002',
      docCode: 'PMMS-RE-2026-002',
      cycleId: DEFAULT_CYCLE_ID,
      actionPlanId: 'pa-1bpm-001',
      objectiveId: 'OE-01',
      ieCode: 'OE1.IE1',
      indicatorId: 'IND-01.1',
      phaseId: 'ph-1bpm-2',
      unitId: '1BPM-P3',
      ownerUnitId: 'CPM',
      period: '2026-Q2',
      executionSummary:
        'Publicada a Diretriz Operacional de Radiopatrulha Inteligente do 1º BPM em Boletim Geral e concluído o briefing operacional com 100% dos comandantes de guarnição.',
      successFactors:
        'Engajamento direto dos oficiais de dia na fiscalização dos novos cartões-programa.',
      difficultiesGargalos:
        'Conciliação de escalas extraordinárias durante eventos de grande porte na capital.',
      institutionalLearning:
        'Cartões-programa digitais com revisão quinzenal aumentam aderência da tropa.',
      materialType: 'BCG',
      materialReference: 'BCG Nº 118, de 26/06/2026 — Páginas 12 a 15 (Diretriz Op. 004/1ºBPM)',
      status: 'homologado',
      submittedBy: 'Cap QOPM Chefe da P3 (1º BPM)',
      submittedAt: '2026-06-29T14:00:00.000Z',
      validatedN1By: 'Cel QOPM Comandante do CPM',
      validatedN1At: '2026-07-01T10:15:00.000Z',
      validatedN1Notes: 'Publicação oficial em BCG confirmada.',
      homologatedN2By: 'Maj QOPM Wardivan Araújo (DPE)',
      homologatedN2At: '2026-07-03T16:40:00.000Z',
      homologatedN2Notes: 'Homologada Fase 2 (totalizando 50% do 5W2H).',
      validationTrail: [
        {
          step: 'submissao',
          actorName: 'Cap QOPM Chefe da P3 (1º BPM)',
          actorRole: 'executor',
          unitName: '1º BPM / P3',
          timestamp: '2026-06-29T14:00:00.000Z',
        },
        {
          step: 'validacao_n1',
          actorName: 'Cel QOPM Comandante do CPM',
          actorRole: 'gestor_tatico',
          unitName: 'CPM',
          timestamp: '2026-07-01T10:15:00.000Z',
          notes: 'Publicação oficial em BCG confirmada.',
        },
        {
          step: 'homologacao_n2',
          actorName: 'Maj QOPM Wardivan Araújo (DPE)',
          actorRole: 'dpe_admin',
          unitName: 'DPE',
          timestamp: '2026-07-03T16:40:00.000Z',
          notes: 'Homologada Fase 2 (totalizando 50% do 5W2H).',
        },
      ],
    },
    {
      id: 'ev-1bpm-003',
      docCode: 'PMMS-RE-2026-003',
      cycleId: DEFAULT_CYCLE_ID,
      actionPlanId: 'pa-1bpm-001',
      objectiveId: 'OE-01',
      ieCode: 'OE1.IE1',
      indicatorId: 'IND-01.1',
      phaseId: 'ph-1bpm-3',
      unitId: '1BPM-P3',
      ownerUnitId: 'CPM',
      period: '2026-Q3',
      executionSummary:
        'Realizadas 14 rodadas de policiamento comunitário com Conselhos Locais de Segurança e consolidada redução da taxa estadual de CVLI para 15,9/100 mil hab. no 3º Trimestre.',
      successFactors:
        'Presença regular de comandantes de companhia nas reuniões comunitárias gerou denúncias qualificadas.',
      difficultiesGargalos:
        'Manutenção preventiva de 2 viaturas em agosto exigiu remanejamento temporário de setor.',
      institutionalLearning:
        'Manter reserva técnica de viaturas nos finais de semana preserva cobertura contínua nos hotspots.',
      materialType: 'Relatório Estatístico',
      materialReference: 'Relatório Consolidado Q3/2026 — Atas CONSEG Centro nº 08 a 14/2026',
      numericValue: 15.9,
      status: 'em_validacao_n1',
      submittedBy: 'Cap QOPM Chefe da P3 (1º BPM)',
      submittedAt: nowIso,
      validationTrail: [
        {
          step: 'submissao',
          actorName: 'Cap QOPM Chefe da P3 (1º BPM)',
          actorRole: 'executor',
          unitName: '1º BPM / P3',
          timestamp: nowIso,
          notes: 'Aguardando conferência material do Gestor do OE (CPM — Nível 1).',
        },
      ],
    },
    {
      id: 'ev-apm-004',
      docCode: 'PMMS-RE-2026-004',
      cycleId: DEFAULT_CYCLE_ID,
      actionPlanId: 'pa-apm-002',
      objectiveId: 'OE-14',
      ieCode: 'OE14.IE1',
      indicatorId: 'IND-14.1',
      phaseId: 'ph-apm-2',
      unitId: 'APM-DE',
      ownerUnitId: 'DEIP',
      period: '2026-Q3',
      executionSummary:
        'Concluída a certificação de 112 instrutores multiplicadores cobrindo 19 das 60 unidades (31,7%) com Plano de Desenvolvimento de Competências ativo.',
      successFactors:
        'Formato híbrido (EAD + oficinas práticas presenciais na APM) reduziu custos de deslocamento.',
      difficultiesGargalos:
        'Conectividade limitada em destacamentos do interior durante módulos síncronos.',
      institutionalLearning:
        'Disponibilizar módulos assíncronos gravados amplia a participação das OPMs do interior.',
      materialType: 'Certificado / Capacitação',
      materialReference: 'BCG Nº 182/2026 — Ata de Conclusão e Certificados Turma I/2026',
      numericValue: 31.7,
      numericNumerator: 19,
      numericDenominator: 60,
      status: 'em_homologacao_n2',
      submittedBy: 'Cap QOPM Chefe Div. Ensino (APM)',
      submittedAt: '2026-09-25T15:00:00.000Z',
      validatedN1By: 'Cel QOPM Diretor da DEIP',
      validatedN1At: '2026-09-28T11:10:00.000Z',
      validatedN1Notes:
        'Certificação e publicação em BCG conferidas em 1º Nível; encaminhado à DPE para homologação final.',
      validationTrail: [
        {
          step: 'submissao',
          actorName: 'Cap QOPM Chefe Div. Ensino (APM)',
          actorRole: 'executor',
          unitName: 'APM / Div. Ensino',
          timestamp: '2026-09-25T15:00:00.000Z',
        },
        {
          step: 'validacao_n1',
          actorName: 'Cel QOPM Diretor da DEIP',
          actorRole: 'gestor_tatico',
          unitName: 'DEIP',
          timestamp: '2026-09-28T11:10:00.000Z',
          notes:
            'Certificação e publicação em BCG conferidas em 1º Nível; encaminhado à DPE para homologação final.',
        },
      ],
    },
  ];

  return { tacticalPlans, actionPlans, evidenceReports };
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

  const workflowSeed = createDemoWorkflowSeed(nowIso);

  return {
    schemaVersion: STORE_SCHEMA_VERSION,
    isDemoData: true,
    updatedAt: nowIso,
    activeCycleId: DEFAULT_CYCLE_ID,
    activeUserId: DEFAULT_USER_ID,
    cycles: DEFAULT_CYCLES.map((c) => ({ ...c })),
    cycleConfigs: {
      'DDE-2026-2027': configs,
      'DDE-2028-2029': createDefaultConfigs(2027),
    },
    configs,
    measurements,
    strategicMap: {
      title: 'Mapa Estratégico Institucional — PMMS (PEI / DDE)',
    },
    objectiveGovernance: createDefaultObjectiveGovernance(),
    initiativeConfigs: createDefaultInitiativeConfigs(),
    tacticalPlans: workflowSeed.tacticalPlans,
    actionPlans: workflowSeed.actionPlans,
    evidenceReports: workflowSeed.evidenceReports,
  };
}
