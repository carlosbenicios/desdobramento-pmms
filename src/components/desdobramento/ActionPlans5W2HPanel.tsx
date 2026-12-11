'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Download,
  Loader2,
  Lock,
  Plus,
  RotateCcw,
  Send,
  Target,
  Trash2,
} from 'lucide-react';
import { useStrategicData } from '@/components/providers/StrategicDataProvider';
import {
  evaluateActionPlanProgress,
  evaluateSingleKeyResultProgress,
  formatNumber,
} from '@/lib/domain/calculations';
import { getOrgUnit } from '@/lib/domain/org-hierarchy';
import { INDICATOR_MAP, OBJECTIVE_MAP } from '@/lib/domain/portaria-002-2025';
import type {
  ActionPhaseStatus,
  ActionPlan5W2H,
  ActionPlanStatus,
  ExecutionMethod,
} from '@/lib/domain/types';
import { downloadOfficialPdf } from '@/lib/pdf/download-pdf';

const ACTION_STATUS_META: Record<
  ActionPlanStatus,
  { label: string; className: string }
> = {
  rascunho: {
    label: 'Rascunho',
    className: 'border-slate-200 bg-slate-100 text-slate-700',
  },
  aguardando_validacao_gestor: {
    label: 'AGUARDANDO VALIDAÇÃO DO GESTOR (Ida)',
    className: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  em_execucao: {
    label: 'EM EXECUÇÃO',
    className: 'border-sky-200 bg-sky-50 text-sky-800',
  },
  devolvido_gestor: {
    label: 'Devolvido pelo Gestor',
    className: 'border-rose-200 bg-rose-50 text-rose-800',
  },
  concluido: {
    label: 'CONCLUÍDO (100%)',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
};

const PHASE_STATUS_META: Record<
  ActionPhaseStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  pendente: {
    label: 'Pendente',
    dotClass: 'bg-slate-300',
    badgeClass: 'border-slate-200 bg-slate-50 text-slate-600',
  },
  em_validacao_n1: {
    label: 'Validação N1 (Gestor)',
    dotClass: 'bg-amber-400',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  em_homologacao_n2: {
    label: 'Homologação N2 (DPE)',
    dotClass: 'bg-sky-500',
    badgeClass: 'border-sky-200 bg-sky-50 text-sky-800',
  },
  homologada: {
    label: 'Homologada',
    dotClass: 'bg-emerald-500',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  devolvida: {
    label: 'Devolvida',
    dotClass: 'bg-rose-500',
    badgeClass: 'border-rose-200 bg-rose-50 text-rose-800',
  },
};

interface ActionPlans5W2HPanelProps {
  initialPlanId?: string;
  onGoToEvidence?: (actionPlanId: string) => void;
}

export function ActionPlans5W2HPanel({
  initialPlanId,
  onGoToEvidence,
}: ActionPlans5W2HPanelProps) {
  const {
    state,
    activeCycle,
    activeUser,
    activeUserUnit,
    cycleTacticalPlans,
    cycleActionPlans,
    createActionPlan,
    updateOkrKeyResultValue,
    reviewActionPlan,
  } = useStrategicData();

  const homologatedPlans = useMemo(
    () => cycleTacticalPlans.filter((p) => p.status === 'homologado'),
    [cycleTacticalPlans]
  );

  const planById = useMemo(() => {
    const map = new Map(cycleTacticalPlans.map((p) => [p.id, p]));
    return map;
  }, [cycleTacticalPlans]);

  const [methodFilter, setMethodFilter] = useState<'all' | ExecutionMethod>(
    'all'
  );
  const [showForm, setShowForm] = useState(Boolean(initialPlanId));
  const [selectedPlanId, setSelectedPlanId] = useState(
    initialPlanId || homologatedPlans[0]?.id || ''
  );
  const selectedPlan =
    homologatedPlans.find((p) => p.id === selectedPlanId) ??
    homologatedPlans[0];

  const [selectedAssignmentId, setSelectedAssignmentId] = useState(
    selectedPlan?.assignments[0]?.id || ''
  );
  const selectedAssignment =
    selectedPlan?.assignments.find((a) => a.id === selectedAssignmentId) ??
    selectedPlan?.assignments[0];

  const [executionMethod, setExecutionMethod] = useState<ExecutionMethod>(
    selectedAssignment?.executionMethod || '5w2h'
  );

  const inheritedOe = selectedAssignment
    ? OBJECTIVE_MAP.get(selectedAssignment.objectiveId)
    : undefined;
  const inheritedIe = inheritedOe?.initiatives.find(
    (i) => i.code === selectedAssignment?.ieCode
  );
  const inheritedIndicator = selectedAssignment?.indicatorId
    ? INDICATOR_MAP.get(selectedAssignment.indicatorId)
    : inheritedOe?.indicators[0];
  const inheritedWhy = inheritedIe
    ? `${inheritedIe.code}: ${inheritedIe.description} (vinculado ao ${inheritedOe?.code}).`
    : '';

  // 5W2H fields
  const [what, setWhat] = useState('');
  const [where, setWhere] = useState('');
  const [whenStart, setWhenStart] = useState(`${activeCycle.startYear}-02-01`);
  const [whenEnd, setWhenEnd] = useState(`${activeCycle.startYear}-11-30`);
  const [who, setWho] = useState(activeUser.rankAndName);
  const [how, setHow] = useState('');
  const [howMuch, setHowMuch] = useState(
    'Recursos orgânicos (R$ 0,00 adicional)'
  );
  const [phases, setPhases] = useState<
    Array<{
      title: string;
      dueDate: string;
      weightPercent: number;
      expectedDeliverable: string;
    }>
  >([
    {
      title: 'Fase 1 — Levantamento e Planejamento Operacional',
      dueDate: `${activeCycle.startYear}-04-30`,
      weightPercent: 25,
      expectedDeliverable: 'Diretriz / Nota Técnica aprovada.',
    },
    {
      title: 'Fase 2 — Implantação Piloto e Publicação em BCG',
      dueDate: `${activeCycle.startYear}-07-31`,
      weightPercent: 25,
      expectedDeliverable: 'Ato publicado em BCG e equipe treinada.',
    },
    {
      title: 'Fase 3 — Execução Consolidada e Monitoramento',
      dueDate: `${activeCycle.startYear}-10-15`,
      weightPercent: 25,
      expectedDeliverable: 'Relatório estatístico e evidências de campo.',
    },
    {
      title: 'Fase 4 — Entrega Final e Fechamento do Ciclo',
      dueDate: `${activeCycle.startYear}-11-30`,
      weightPercent: 25,
      expectedDeliverable: 'Relatório conclusivo comprovando atingimento da meta.',
    },
  ]);

  // OKR fields
  const [okrObjective, setOkrObjective] = useState('');
  const [keyResults, setKeyResults] = useState<
    Array<{
      title: string;
      unit: string;
      startValue: number;
      targetValue: number;
      currentValue: number;
      weightPercent: number;
    }>
  >([
    {
      title: 'KR 1 — Concluir implantação da primeira entrega prioritária',
      unit: '%',
      startValue: 0,
      targetValue: 100,
      currentValue: 0,
      weightPercent: 50,
    },
    {
      title: 'KR 2 — Atingir cobertura operacional ou capacitação prevista',
      unit: 'unid.',
      startValue: 0,
      targetValue: 10,
      currentValue: 0,
      weightPercent: 50,
    },
  ]);

  // Inline KR check-in drafts
  const [krDraftValues, setKrDraftValues] = useState<Record<string, string>>(
    {}
  );

  const [feedback, setFeedback] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [pdfBusyId, setPdfBusyId] = useState<string | null>(null);

  const totalPhaseWeight = phases.reduce(
    (sum, ph) => sum + (Number(ph.weightPercent) || 0),
    0
  );
  const totalKrWeight = keyResults.reduce(
    (sum, kr) => sum + (Number(kr.weightPercent) || 0),
    0
  );

  const count5w2h = useMemo(
    () =>
      cycleActionPlans.filter((a) => (a.executionMethod || '5w2h') === '5w2h')
        .length,
    [cycleActionPlans]
  );
  const countOkr = useMemo(
    () => cycleActionPlans.filter((a) => a.executionMethod === 'okr').length,
    [cycleActionPlans]
  );

  const displayedActionPlans = useMemo(() => {
    if (methodFilter === 'all') return cycleActionPlans;
    return cycleActionPlans.filter(
      (a) => (a.executionMethod || '5w2h') === methodFilter
    );
  }, [cycleActionPlans, methodFilter]);

  const canCreate = activeUser.role !== 'pm2_auditor';
  const canUpdateKr = activeUser.role !== 'pm2_auditor';
  const canApproveGestor =
    activeUser.role === 'gestor_tatico' || activeUser.role === 'dpe_admin';

  const handleSelectPlan = (nextPlanId: string) => {
    const nextPlan = homologatedPlans.find((p) => p.id === nextPlanId);
    const firstAsgn = nextPlan?.assignments[0];
    setSelectedPlanId(nextPlanId);
    setSelectedAssignmentId(firstAsgn?.id || '');
    if (firstAsgn?.executionMethod) {
      setExecutionMethod(firstAsgn.executionMethod);
    }
  };

  const handleSelectAssignment = (nextAsgnId: string) => {
    setSelectedAssignmentId(nextAsgnId);
    const found = selectedPlan?.assignments.find((a) => a.id === nextAsgnId);
    if (found?.executionMethod) {
      setExecutionMethod(found.executionMethod);
    }
  };

  const handleSubmitExecution = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan || !selectedAssignment) {
      setFeedback('É necessário um Plano Setorial ou Operacional HOMOLOGADO.');
      return;
    }

    const ownerUnitId =
      state.objectiveGovernance?.[selectedAssignment.objectiveId]?.ownerUnitId ??
      selectedPlan.unitId;

    if (executionMethod === 'okr') {
      if (!okrObjective.trim()) {
        setFeedback('Preencha o Objetivo (O) do OKR.');
        return;
      }
      if (keyResults.length === 0 || keyResults.some((k) => !k.title.trim())) {
        setFeedback('Informe ao menos um Resultado-Chave (KR) com descrição.');
        return;
      }
      if (totalKrWeight !== 100) {
        setFeedback(
          `A soma dos pesos dos Key Results está em ${totalKrWeight}%. Ajuste para exatamente 100%.`
        );
        return;
      }

      const created = createActionPlan({
        planId: selectedPlan.id,
        planKind: selectedPlan.kind,
        assignmentId: selectedAssignment.id,
        objectiveId: selectedAssignment.objectiveId,
        ieCode: selectedAssignment.ieCode,
        indicatorId: selectedAssignment.indicatorId,
        unitId: selectedAssignment.executorUnitId || activeUserUnit.id,
        ownerUnitId,
        executionMethod: 'okr',
        what: okrObjective.trim(),
        why: inheritedWhy,
        where:
          where || getOrgUnit(selectedAssignment.executorUnitId)?.name || 'PMMS',
        whenStart,
        whenEnd,
        who: who || selectedAssignment.executorName,
        how: `Acompanhamento ágil por ${keyResults.length} Resultados-Chave (OKR).`,
        howMuch,
        phases: [],
        okrObjective: okrObjective.trim(),
        keyResults,
      });

      setOkrObjective('');
      setWhere('');
      setShowForm(false);
      setFeedback(
        `${created.docCode} (OKR) criado e enviado para Validação do Gestor do OE (Ida — Passo 1).`
      );
      return;
    }

    // 5W2H mode
    if (totalPhaseWeight !== 100) {
      setFeedback(
        `A soma dos pesos das fases está em ${totalPhaseWeight}%. Ajuste para exatamente 100%.`
      );
      return;
    }
    if (!what.trim() || !how.trim()) {
      setFeedback('Preencha ao menos os campos What (O quê) e How (Como).');
      return;
    }

    const created = createActionPlan({
      planId: selectedPlan.id,
      planKind: selectedPlan.kind,
      assignmentId: selectedAssignment.id,
      objectiveId: selectedAssignment.objectiveId,
      ieCode: selectedAssignment.ieCode,
      indicatorId: selectedAssignment.indicatorId,
      unitId: selectedAssignment.executorUnitId || activeUserUnit.id,
      ownerUnitId,
      executionMethod: '5w2h',
      what,
      why: inheritedWhy,
      where:
        where || getOrgUnit(selectedAssignment.executorUnitId)?.name || 'PMMS',
      whenStart,
      whenEnd,
      who: who || selectedAssignment.executorName,
      how,
      howMuch,
      phases,
    });

    setWhat('');
    setWhere('');
    setHow('');
    setShowForm(false);
    setFeedback(
      `${created.docCode} (5W2H) criado e enviado para Validação do Gestor do OE (Ida — Passo 1).`
    );
  };

  const handleExportPdf = async (ap: ActionPlan5W2H) => {
    setPdfBusyId(ap.id);
    try {
      const unit = getOrgUnit(ap.unitId);
      const owner = getOrgUnit(ap.ownerUnitId);
      const oe = OBJECTIVE_MAP.get(ap.objectiveId);
      const ind = ap.indicatorId ? INDICATOR_MAP.get(ap.indicatorId) : undefined;
      const progress = evaluateActionPlanProgress(ap);
      const isOkr = ap.executionMethod === 'okr';

      await downloadOfficialPdf({
        docKind: 'plano_acao_5w2h',
        docCode: ap.docCode,
        docTypeLabel: isOkr
          ? 'DOCUMENTO 6 — PLANO DE EXECUÇÃO (OKR — OBJECTIVES & KEY RESULTS)'
          : 'DOCUMENTO 6 — PLANO DE AÇÃO (5W2H FASEADO)',
        title: `${ap.ieCode} — ${(isOkr ? ap.okrObjective || ap.what : ap.what).slice(0, 95)}`,
        unitHeader: unit?.headerTitle || activeUserUnit.headerTitle,
        cycleName: activeCycle.name,
        statusLabel: `${ACTION_STATUS_META[ap.status].label} | ${
          isOkr ? 'Progresso OKR' : 'Execução Física (Regra A)'
        }: ${progress}%`,
        metadata: [
          {
            label: 'Objetivo Estratégico (Herdado)',
            value: `${oe?.code || ap.objectiveId} — ${oe?.title || ''}`,
          },
          {
            label: 'Iniciativa / Indicador (Herdado)',
            value: `${ap.ieCode}${ind ? ` | ${ind.code}: ${ind.metaLabel}` : ''}`,
          },
          {
            label: 'Unidade Executora / Nível',
            value: `${unit ? `${unit.code} — ${unit.name}` : ap.unitId} (${
              ap.planKind === 'setorial' ? 'Setorial' : 'Operacional'
            })`,
          },
          {
            label: 'Unidade Gestora Titular (OE)',
            value: owner ? `${owner.code} — ${owner.name}` : ap.ownerUnitId,
          },
        ],
        sections: isOkr
          ? [
              {
                heading: 'Objetivo do OKR (O) e Diretriz Estratégica',
                paragraphs: [
                  `Objetivo (O): ${ap.okrObjective || ap.what}`,
                  `Alinhamento (Why): ${ap.why}`,
                  `Responsável: ${ap.who} | Vigência: ${ap.whenStart} até ${ap.whenEnd} | Local: ${ap.where}`,
                ],
              },
              {
                heading: 'Resultados-Chave (Key Results — Total 100%)',
                table: {
                  headers: [
                    'Resultado-Chave (KR)',
                    'Inicial',
                    'Atual',
                    'Meta',
                    'Peso',
                    'Avanço',
                  ],
                  colWidths: [46, 10, 11, 11, 10, 12],
                  rows: (ap.keyResults ?? []).map((kr) => [
                    kr.title,
                    `${kr.startValue} ${kr.unit}`,
                    `${kr.currentValue} ${kr.unit}`,
                    `${kr.targetValue} ${kr.unit}`,
                    `${kr.weightPercent}%`,
                    `${evaluateSingleKeyResultProgress(kr)}%`,
                  ]),
                },
              },
            ]
          : [
              {
                heading: 'Matriz 5W2H (Campos Estruturados)',
                table: {
                  headers: ['Dimensão 5W2H', 'Detalhamento Operacional'],
                  colWidths: [24, 76],
                  rows: [
                    ['What (O quê)', ap.what],
                    ['Why (Por quê — Herdado)', ap.why],
                    ['Where (Onde)', ap.where],
                    ['When (Quando)', `${ap.whenStart} até ${ap.whenEnd}`],
                    ['Who (Quem — Responsável)', ap.who],
                    ['How (Como executar)', ap.how],
                    ['How Much (Recursos / Custo)', ap.howMuch],
                  ],
                },
              },
              {
                heading:
                  'Cronograma Faseado de Entregáveis Materiais (Regra A — Total 100%)',
                table: {
                  headers: [
                    'Fase',
                    'Previsão',
                    'Peso',
                    'Entregável Material Esperado',
                    'Status',
                  ],
                  colWidths: [22, 12, 8, 42, 16],
                  rows: ap.phases.map((ph) => [
                    ph.title,
                    ph.dueDate,
                    `${ph.weightPercent}%`,
                    ph.expectedDeliverable,
                    PHASE_STATUS_META[ph.status].label,
                  ]),
                },
              },
            ],
        validationTrail: [
          {
            step: `Ida — Submissão ${isOkr ? 'OKR' : '5W2H'}`,
            actor: ap.createdBy,
            unit: unit?.code || ap.unitId,
            timestamp: new Date(ap.createdAt).toLocaleString('pt-BR'),
          },
          ...(ap.approvedByGestor
            ? [
                {
                  step:
                    ap.status === 'devolvido_gestor'
                      ? 'Ida — Devolução Gestor'
                      : 'Ida — Aprovação Gestor',
                  actor: ap.approvedByGestor,
                  unit: owner?.code || ap.ownerUnitId,
                  timestamp: new Date(
                    ap.approvedAtGestor || ap.createdAt
                  ).toLocaleString('pt-BR'),
                  notes: ap.gestorNotes || 'Aprovado para execução.',
                },
              ]
            : []),
        ],
        filename: `${ap.docCode}.pdf`,
      });
    } finally {
      setPdfBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Strip */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-2.5 text-xs text-indigo-950">
          <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-indigo-700" />
          <div>
            <p className="font-bold">
              Doc 6 — Execução Dupla: Planos de Ação 5W2H Faseados &amp; OKRs (Setorial e Operacional)
            </p>
            <p className="mt-0.5 text-[11px] text-indigo-900/90">
              Cada ação de um Plano Setorial ou Operacional{' '}
              <strong>HOMOLOGADO</strong> pode ser executada via{' '}
              <strong>5W2H Faseado</strong> (entregáveis com pesos somando 100%)
              ou <strong>OKR</strong> (Objetivo + Resultados-Chave mensuráveis
              com check-in contínuo).
            </p>
          </div>
        </div>
        {canCreate ? (
          <button
            type="button"
            disabled={homologatedPlans.length === 0}
            onClick={() => {
              setShowForm((v) => !v);
              setFeedback(null);
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#102A4C] disabled:opacity-50 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 text-[#D9B052]" />
            {showForm ? 'Cancelar' : 'Novo 5W2H ou OKR'}
          </button>
        ) : null}
      </div>

      {/* Methodology Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs shadow-2xs">
          {(
            [
              {
                id: 'all' as const,
                label: `Todos (${cycleActionPlans.length})`,
              },
              { id: '5w2h' as const, label: `5W2H Faseado (${count5w2h})` },
              { id: 'okr' as const, label: `OKR — Key Results (${countOkr})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setMethodFilter(f.id)}
              className={`rounded-lg px-3 py-1.5 font-semibold transition cursor-pointer ${
                methodFilter === f.id
                  ? f.id === 'okr'
                    ? 'bg-violet-700 text-white'
                    : 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {feedback ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
          {feedback}
        </div>
      ) : null}

      {/* Create 5W2H or OKR Form */}
      {showForm && selectedPlan ? (
        <form
          onSubmit={handleSubmitExecution}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4"
        >
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-3 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-sm font-bold text-[#0B1F3A]">
                Elaborar Plano de Execução (Ida — Passo 1)
              </h3>
              <p className="text-[11px] text-slate-500">
                Selecione o Plano Homologado, a Ação atribuída e escolha entre{' '}
                <strong>5W2H Faseado</strong> ou <strong>OKR</strong>.
              </p>
            </div>

            {/* Dual Execution Methodology Selector */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs">
              <button
                type="button"
                onClick={() => setExecutionMethod('5w2h')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold transition cursor-pointer ${
                  executionMethod === '5w2h'
                    ? 'bg-[#0B1F3A] text-[#D9B052] shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ClipboardList className="h-3.5 w-3.5" />
                5W2H Faseado
              </button>
              <button
                type="button"
                onClick={() => setExecutionMethod('okr')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold transition cursor-pointer ${
                  executionMethod === 'okr'
                    ? 'bg-violet-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Target className="h-3.5 w-3.5" />
                OKR (Key Results)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-600">
                Plano Setorial / Operacional Homologado (Trava de Baseline)
              </label>
              <select
                value={selectedPlan.id}
                onChange={(e) => handleSelectPlan(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
              >
                {homologatedPlans.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.kind === 'setorial' ? 'SETORIAL' : 'OPERACIONAL'}]{' '}
                    {p.docCode} — {p.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600">
                Ação &amp; Iniciativa Estratégica Atribuída
              </label>
              <select
                value={selectedAssignment?.id || ''}
                onChange={(e) => handleSelectAssignment(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
              >
                {selectedPlan.assignments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.actionCode} ({(a.executionMethod || '5w2h').toUpperCase()}) •{' '}
                    {a.ieCode} — {a.actionTitle.slice(0, 52)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Inherited Read-Only Banner */}
          {inheritedOe && selectedAssignment ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded bg-[#0B1F3A] px-2 py-0.5 text-[10px] font-bold text-[#D9B052]">
                  <Lock className="h-2.5 w-2.5" />
                  HERANÇA AUTOMÁTICA
                </span>
                <span className="font-bold text-slate-800">
                  {selectedAssignment.actionCode} • {inheritedOe.code} •{' '}
                  {selectedAssignment.ieCode}
                </span>
                {inheritedIndicator ? (
                  <span className="text-[11px] font-semibold text-emerald-700">
                    {inheritedIndicator.code}: {inheritedIndicator.metaLabel}
                  </span>
                ) : null}
              </div>
              <p className="text-[11px] font-semibold text-slate-800">
                Ação vinculada: {selectedAssignment.actionTitle}
              </p>
              <p className="text-[11px] text-slate-600">
                <strong>Why (Por quê — herdado):</strong> {inheritedWhy}
              </p>
            </div>
          ) : null}

          {executionMethod === 'okr' ? (
            /* OKR FORM */
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                <div className="md:col-span-12">
                  <label className="block text-[11px] font-bold text-violet-900">
                    Objetivo do OKR (O — Qualitativo e inspirador) *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={okrObjective}
                    onChange={(e) => setOkrObjective(e.target.value)}
                    placeholder="Ex: Elevar a prontidão operacional e a eficácia da ação desdobrada no ciclo vigente..."
                    className="mt-1 w-full rounded-xl border border-violet-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-violet-600 focus:outline-none"
                  />
                </div>
                <div className="md:col-span-4">
                  <label className="block text-[11px] font-bold text-slate-700">
                    Responsável pelo OKR (Owner)
                  </label>
                  <input
                    type="text"
                    value={who}
                    onChange={(e) => setWho(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div className="md:col-span-4">
                  <label className="block text-[11px] font-bold text-slate-700">
                    Unidade / Abrangência
                  </label>
                  <input
                    type="text"
                    value={where}
                    onChange={(e) => setWhere(e.target.value)}
                    placeholder="Ex: APM / 1º BPM / Capital e Interior"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700">
                    Início do Ciclo
                  </label>
                  <input
                    type="date"
                    value={whenStart}
                    onChange={(e) => setWhenStart(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700">
                    Término do Ciclo
                  </label>
                  <input
                    type="date"
                    value={whenEnd}
                    onChange={(e) => setWhenEnd(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>

              {/* Key Results Builder */}
              <div className="rounded-xl border border-violet-200 bg-violet-50/40 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-violet-950">
                    Resultados-Chave (Key Results — Mensuráveis, Soma dos Pesos = 100%)
                  </span>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                        totalKrWeight === 100
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-rose-200 bg-rose-50 text-rose-700'
                      }`}
                    >
                      Soma dos pesos: {totalKrWeight}%
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setKeyResults((prev) => [
                          ...prev,
                          {
                            title: `KR ${prev.length + 1} — Novo resultado-chave mensurável`,
                            unit: '%',
                            startValue: 0,
                            targetValue: 100,
                            currentValue: 0,
                            weightPercent: 0,
                          },
                        ])
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-violet-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-violet-900 hover:bg-violet-50 cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      Key Result
                    </button>
                  </div>
                </div>

                {keyResults.map((kr, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 gap-2 rounded-lg border border-violet-200/80 bg-white p-2.5 md:grid-cols-12 md:items-center"
                  >
                    <div className="md:col-span-5">
                      <input
                        type="text"
                        value={kr.title}
                        onChange={(e) =>
                          setKeyResults((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, title: e.target.value } : item
                            )
                          )
                        }
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                        placeholder="Descrição do Key Result"
                      />
                    </div>
                    <div className="md:col-span-1">
                      <input
                        type="number"
                        step="any"
                        value={kr.startValue}
                        onChange={(e) =>
                          setKeyResults((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, startValue: Number(e.target.value) || 0 }
                                : item
                            )
                          )
                        }
                        title="Valor inicial"
                        placeholder="Ini."
                        className="tabular-nums w-full rounded-lg border border-slate-200 px-2 py-1.5 text-right text-xs text-slate-700"
                      />
                    </div>
                    <div className="md:col-span-1">
                      <input
                        type="number"
                        step="any"
                        value={kr.currentValue}
                        onChange={(e) =>
                          setKeyResults((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    currentValue: Number(e.target.value) || 0,
                                  }
                                : item
                            )
                          )
                        }
                        title="Valor atual"
                        placeholder="Atual"
                        className="tabular-nums w-full rounded-lg border border-slate-200 px-2 py-1.5 text-right text-xs font-bold text-violet-800"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <input
                        type="number"
                        step="any"
                        value={kr.targetValue}
                        onChange={(e) =>
                          setKeyResults((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    targetValue: Number(e.target.value) || 0,
                                  }
                                : item
                            )
                          )
                        }
                        title="Valor meta"
                        placeholder="Meta"
                        className="tabular-nums w-full rounded-lg border border-slate-200 px-2 py-1.5 text-right text-xs font-bold text-[#0B1F3A]"
                      />
                    </div>
                    <div className="md:col-span-1">
                      <input
                        type="text"
                        value={kr.unit}
                        onChange={(e) =>
                          setKeyResults((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, unit: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Unid."
                        className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs text-slate-700"
                      />
                    </div>
                    <div className="flex items-center gap-1 md:col-span-1">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={kr.weightPercent}
                        onChange={(e) =>
                          setKeyResults((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    weightPercent: Number(e.target.value) || 0,
                                  }
                                : item
                            )
                          )
                        }
                        className="tabular-nums w-full rounded-lg border border-slate-200 px-1.5 py-1.5 text-right text-xs font-bold text-violet-900"
                      />
                      <span className="text-[10px] font-bold text-slate-500">%</span>
                    </div>
                    <div className="text-right md:col-span-1">
                      {keyResults.length > 1 ? (
                        <button
                          type="button"
                          onClick={() =>
                            setKeyResults((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* 5W2H FORM */
            <>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                <div className="md:col-span-6">
                  <label className="block text-[11px] font-bold text-slate-700">
                    What (O quê será executado?) *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={what}
                    onChange={(e) => setWhat(e.target.value)}
                    placeholder="Descreva a ação concreta de evolução estratégica..."
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div className="md:col-span-6">
                  <label className="block text-[11px] font-bold text-slate-700">
                    How (Como será executado?) *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={how}
                    onChange={(e) => setHow(e.target.value)}
                    placeholder="Etapas técnicas, método operacional, articulação..."
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div className="md:col-span-4">
                  <label className="block text-[11px] font-bold text-slate-700">
                    Where (Onde?)
                  </label>
                  <input
                    type="text"
                    value={where}
                    onChange={(e) => setWhere(e.target.value)}
                    placeholder="Ex: Área do 1º BPM / Capital e Interior"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700">
                    When (Início)
                  </label>
                  <input
                    type="date"
                    value={whenStart}
                    onChange={(e) => setWhenStart(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700">
                    When (Término)
                  </label>
                  <input
                    type="date"
                    value={whenEnd}
                    onChange={(e) => setWhenEnd(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700">
                    Who (Responsável)
                  </label>
                  <input
                    type="text"
                    value={who}
                    onChange={(e) => setWho(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700">
                    How Much (Recursos)
                  </label>
                  <input
                    type="text"
                    value={howMuch}
                    onChange={(e) => setHowMuch(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>

              {/* Phased Deliverables Child Table */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0B1F3A]">
                    Cronograma Faseado de Entregáveis Materiais (Tabela Filha — Regra A)
                  </span>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                        totalPhaseWeight === 100
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-rose-200 bg-rose-50 text-rose-700'
                      }`}
                    >
                      Soma dos pesos: {totalPhaseWeight}%
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPhases((prev) => [
                          ...prev,
                          {
                            title: `Fase ${prev.length + 1} — Nova Entrega`,
                            dueDate: whenEnd,
                            weightPercent: 0,
                            expectedDeliverable: 'Documento / Entrega comprovável',
                          },
                        ])
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      Fase
                    </button>
                  </div>
                </div>

                {phases.map((ph, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-white p-2.5 md:grid-cols-12 md:items-center"
                  >
                    <div className="md:col-span-4">
                      <input
                        type="text"
                        value={ph.title}
                        onChange={(e) =>
                          setPhases((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, title: e.target.value } : item
                            )
                          )
                        }
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                        placeholder="Título da Fase"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <input
                        type="date"
                        value={ph.dueDate}
                        onChange={(e) =>
                          setPhases((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, dueDate: e.target.value } : item
                            )
                          )
                        }
                        className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs text-slate-700"
                      />
                    </div>
                    <div className="flex items-center gap-1 md:col-span-1">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={ph.weightPercent}
                        onChange={(e) =>
                          setPhases((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    weightPercent: Number(e.target.value) || 0,
                                  }
                                : item
                            )
                          )
                        }
                        className="tabular-nums w-full rounded-lg border border-slate-200 px-2 py-1.5 text-right text-xs font-bold text-[#0B1F3A]"
                      />
                      <span className="text-[11px] font-bold text-slate-500">%</span>
                    </div>
                    <div className="md:col-span-4">
                      <input
                        type="text"
                        value={ph.expectedDeliverable}
                        onChange={(e) =>
                          setPhases((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, expectedDeliverable: e.target.value }
                                : item
                            )
                          )
                        }
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700"
                        placeholder="Entregável material esperado"
                      />
                    </div>
                    <div className="text-right md:col-span-1">
                      {phases.length > 1 ? (
                        <button
                          type="button"
                          onClick={() =>
                            setPhases((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white cursor-pointer ${
                executionMethod === 'okr'
                  ? 'bg-violet-700 hover:bg-violet-800'
                  : 'bg-[#0B1F3A] hover:bg-[#102A4C]'
              }`}
            >
              <Send className="h-3.5 w-3.5 text-[#D9B052]" />
              Submeter {executionMethod === 'okr' ? 'OKR' : '5W2H'} para Validação do Gestor (Ida)
            </button>
          </div>
        </form>
      ) : null}

      {/* Existing Action Plans (5W2H + OKR) */}
      <div className="space-y-4">
        {displayedActionPlans.map((ap) => {
          const unit = getOrgUnit(ap.unitId);
          const owner = getOrgUnit(ap.ownerUnitId);
          const oe = OBJECTIVE_MAP.get(ap.objectiveId);
          const ind = ap.indicatorId ? INDICATOR_MAP.get(ap.indicatorId) : undefined;
          const parentPlan = planById.get(ap.planId);
          const levelKind = ap.planKind ?? parentPlan?.kind ?? 'operacional';
          const progress = evaluateActionPlanProgress(ap);
          const statusMeta = ACTION_STATUS_META[ap.status];
          const isOkr = ap.executionMethod === 'okr';

          return (
            <article
              key={ap.id}
              className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs"
            >
              <div className="flex flex-col justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4 lg:flex-row lg:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
                        isOkr
                          ? 'bg-violet-700 text-white'
                          : 'bg-[#0B1F3A] text-[#D9B052]'
                      }`}
                    >
                      {isOkr ? (
                        <Target className="h-3 w-3" />
                      ) : (
                        <ClipboardList className="h-3 w-3" />
                      )}
                      {isOkr ? 'DOC 6 • OKR' : 'DOC 6 • 5W2H'}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${
                        levelKind === 'setorial'
                          ? 'border-sky-200 bg-sky-50 text-sky-800'
                          : 'border-indigo-200 bg-indigo-50 text-indigo-800'
                      }`}
                    >
                      {levelKind === 'setorial' ? 'Setorial' : 'Operacional'}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-slate-600">
                      {ap.docCode}
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-[#0B1F3A]">
                      {oe?.code} • {ap.ieCode}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${statusMeta.className}`}
                    >
                      {statusMeta.label}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-sm font-bold text-slate-900">
                    {isOkr ? ap.okrObjective || ap.what : ap.what}
                  </h3>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Executor: <strong>{unit?.code ?? ap.unitId}</strong> ({ap.who}) •
                    Dono do OE: <strong>{owner?.code ?? ap.ownerUnitId}</strong> •
                    Prazo: {ap.whenStart} a {ap.whenEnd}
                    {ind ? ` • Indicador: ${ind.code}` : ''}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <div className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-right">
                    <span className="block text-[9px] font-bold uppercase text-slate-400">
                      {isOkr ? 'Progresso OKR' : 'Avanço Fases (Regra A)'}
                    </span>
                    <span
                      className={`tabular-nums text-sm font-extrabold ${
                        isOkr ? 'text-violet-700' : 'text-emerald-700'
                      }`}
                    >
                      {progress}%
                    </span>
                  </div>
                  {ap.status === 'em_execucao' && onGoToEvidence ? (
                    <button
                      type="button"
                      onClick={() => onGoToEvidence(ap.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Registrar Evidência
                    </button>
                  ) : null}
                  <button
                    type="button"
                    disabled={pdfBusyId === ap.id}
                    onClick={() => handleExportPdf(ap)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    {pdfBusyId === ap.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5 text-[#0B1F3A]" />
                    )}
                    {isOkr ? 'PDF OKR' : 'PDF 5W2H'}
                  </button>
                </div>
              </div>

              {isOkr ? (
                /* OKR BODY: Objective + Key Results with live inline check-in */
                <div className="p-5 space-y-4">
                  <div className="rounded-xl border border-violet-200/80 bg-violet-50/40 p-3 text-xs">
                    <span className="block text-[10px] font-extrabold uppercase tracking-wider text-violet-800">
                      Why / Alinhamento Estratégico (Herdado)
                    </span>
                    <p className="mt-0.5 text-slate-700">{ap.why}</p>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between text-[11px]">
                      <span className="font-bold uppercase tracking-wider text-slate-500">
                        Resultados-Chave — Key Results ({(ap.keyResults ?? []).length})
                      </span>
                      <span className="tabular-nums font-extrabold text-violet-800">
                        Atingimento Ponderado: {progress}%
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                      {(ap.keyResults ?? []).map((kr, idx) => {
                        const krPct = evaluateSingleKeyResultProgress(kr);
                        const draftKey = `${ap.id}::${kr.id}`;
                        const draftVal =
                          krDraftValues[draftKey] ?? String(kr.currentValue);

                        return (
                          <div
                            key={kr.id}
                            className="flex flex-col justify-between gap-2.5 rounded-xl border border-violet-200/80 bg-white p-3.5"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-extrabold text-violet-900">
                                  KR {idx + 1} • Peso {kr.weightPercent}%
                                </span>
                                <span className="tabular-nums text-xs font-extrabold text-violet-800">
                                  {krPct}%
                                </span>
                              </div>
                              <p className="mt-1.5 text-xs font-bold text-slate-900">
                                {kr.title}
                              </p>
                              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                <div
                                  className={`h-full rounded-full transition-all ${
                                    krPct >= 100
                                      ? 'bg-emerald-500'
                                      : krPct >= 60
                                      ? 'bg-violet-600'
                                      : 'bg-amber-500'
                                  }`}
                                  style={{ width: `${Math.min(100, krPct)}%` }}
                                />
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[11px]">
                              <span className="text-slate-500">
                                {formatNumber(kr.startValue)} →{' '}
                                <strong className="text-slate-900">
                                  {formatNumber(kr.targetValue)} {kr.unit}
                                </strong>
                              </span>

                              {canUpdateKr ? (
                                <div className="flex items-center gap-1">
                                  <input
                                    type="number"
                                    step="any"
                                    aria-label={`Check-in de ${kr.title}`}
                                    value={draftVal}
                                    onChange={(e) =>
                                      setKrDraftValues((prev) => ({
                                        ...prev,
                                        [draftKey]: e.target.value,
                                      }))
                                    }
                                    className="tabular-nums w-16 rounded-md border border-violet-300 bg-violet-50/40 px-1.5 py-0.5 text-right text-xs font-bold text-violet-950"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const parsed = Number(draftVal);
                                      if (Number.isNaN(parsed)) return;
                                      updateOkrKeyResultValue(
                                        ap.id,
                                        kr.id,
                                        parsed
                                      );
                                      setFeedback(
                                        `Check-in salvo no ${ap.docCode}: KR ${
                                          idx + 1
                                        } atualizado para ${parsed} ${kr.unit}.`
                                      );
                                    }}
                                    className="rounded-md bg-violet-700 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-violet-800 cursor-pointer"
                                  >
                                    Check-in
                                  </button>
                                </div>
                              ) : (
                                <span className="tabular-nums font-bold text-violet-900">
                                  Atual: {formatNumber(kr.currentValue)} {kr.unit}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                /* 5W2H BODY: 5W2H Summary + Phases Grid */
                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-1 gap-2.5 text-xs md:grid-cols-3">
                    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
                      <span className="block text-[10px] font-bold uppercase text-slate-400">
                        Why (Herdado)
                      </span>
                      <p className="mt-0.5 text-slate-700">{ap.why}</p>
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
                      <span className="block text-[10px] font-bold uppercase text-slate-400">
                        How (Como) &amp; Where (Onde)
                      </span>
                      <p className="mt-0.5 text-slate-700">
                        {ap.how}{' '}
                        <span className="text-slate-500">({ap.where})</span>
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
                      <span className="block text-[10px] font-bold uppercase text-slate-400">
                        How Much (Recursos)
                      </span>
                      <p className="mt-0.5 text-slate-700">{ap.howMuch}</p>
                    </div>
                  </div>

                  {/* Phases Timeline */}
                  <div>
                    <div className="mb-2 flex items-center justify-between text-[11px]">
                      <span className="font-bold uppercase tracking-wider text-slate-500">
                        Fases do Cronograma ({ap.phases.length})
                      </span>
                      <span className="tabular-nums font-bold text-[#0B1F3A]">
                        {
                          ap.phases.filter((ph) => ph.status === 'homologada')
                            .length
                        }
                        /{ap.phases.length} homologadas ({progress}%)
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                      {ap.phases.map((ph) => {
                        const pm = PHASE_STATUS_META[ph.status];
                        return (
                          <div
                            key={ph.id}
                            className="rounded-xl border border-slate-200 bg-white p-3"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="tabular-nums rounded bg-[#0B1F3A]/10 px-1.5 py-0.5 text-[10px] font-extrabold text-[#0B1F3A]">
                                Peso {ph.weightPercent}%
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-bold ${pm.badgeClass}`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${pm.dotClass}`}
                                />
                                {pm.label}
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs font-bold text-slate-900">
                              {ph.title}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-600">
                              {ph.expectedDeliverable}
                            </p>
                            <p className="mt-1.5 text-[10px] font-medium text-slate-400">
                              Previsão: {ph.dueDate}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Ida Passo 2: Gestor Tático Approval Bar */}
              {ap.status === 'aguardando_validacao_gestor' ? (
                <div className="border-t border-amber-200 bg-amber-50/70 px-5 py-3">
                  {canApproveGestor ? (
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <span className="text-xs font-bold text-amber-950">
                        Ida — Passo 2 (Aprovação do Gestor do OE):
                      </span>
                      <input
                        type="text"
                        value={reviewNotes[ap.id] ?? ''}
                        onChange={(e) =>
                          setReviewNotes((prev) => ({
                            ...prev,
                            [ap.id]: e.target.value,
                          }))
                        }
                        placeholder="Observação do Gestor Tático (opcional)"
                        className="flex-1 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            reviewActionPlan(
                              ap.id,
                              'em_execucao',
                              reviewNotes[ap.id] ||
                                `Plano ${isOkr ? 'OKR' : '5W2H'} aprovado na etapa Ida; execução liberada.`
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Aprovar e Liberar Execução
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            reviewActionPlan(
                              ap.id,
                              'devolvido_gestor',
                              reviewNotes[ap.id] ||
                                'Revisar entregas / metas antes de liberar execução.'
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Devolver
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs font-semibold text-amber-900">
                      Aguardando aprovação do Gestor Tático (&ldquo;Dono do OE&rdquo;) para
                      liberar execução e evidências.
                    </p>
                  )}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </div>
  );
}
