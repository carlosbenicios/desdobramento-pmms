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
  Trash2,
} from 'lucide-react';
import { useStrategicData } from '@/components/providers/StrategicDataProvider';
import { evaluateActionPlanProgress } from '@/lib/domain/calculations';
import { getOrgUnit } from '@/lib/domain/org-hierarchy';
import { INDICATOR_MAP, OBJECTIVE_MAP } from '@/lib/domain/portaria-002-2025';
import type {
  ActionPhaseStatus,
  ActionPlan5W2H,
  ActionPlanStatus,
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
    reviewActionPlan,
  } = useStrategicData();

  const homologatedPlans = useMemo(
    () => cycleTacticalPlans.filter((p) => p.status === 'homologado'),
    [cycleTacticalPlans]
  );

  const planById = useMemo(() => {
    return new Map(cycleTacticalPlans.map((p) => [p.id, p]));
  }, [cycleTacticalPlans]);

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

  const [feedback, setFeedback] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [pdfBusyId, setPdfBusyId] = useState<string | null>(null);

  const totalPhaseWeight = phases.reduce(
    (sum, ph) => sum + (Number(ph.weightPercent) || 0),
    0
  );

  const canCreate = activeUser.role !== 'pm2_auditor';
  const canApproveGestor =
    activeUser.role === 'gestor_tatico' || activeUser.role === 'dpe_admin';

  const handleSelectPlan = (nextPlanId: string) => {
    const nextPlan = homologatedPlans.find((p) => p.id === nextPlanId);
    const firstAsgn = nextPlan?.assignments[0];
    setSelectedPlanId(nextPlanId);
    setSelectedAssignmentId(firstAsgn?.id || '');
  };

  const handleSubmit5W2H = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan || !selectedAssignment) {
      setFeedback('É necessário um Plano Setorial ou Operacional HOMOLOGADO.');
      return;
    }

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

    const ownerUnitId =
      state.objectiveGovernance?.[selectedAssignment.objectiveId]?.ownerUnitId ??
      selectedPlan.unitId;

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
      `${created.docCode} criado e enviado para Validação do Gestor do OE (Ida — Passo 1).`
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

      await downloadOfficialPdf({
        docKind: 'plano_acao_5w2h',
        docCode: ap.docCode,
        docTypeLabel: 'PLANO DE AÇÃO (5W2H FASEADO)',
        title: `${ap.ieCode} — ${ap.what.slice(0, 95)}`,
        unitHeader: unit?.headerTitle || activeUserUnit.headerTitle,
        cycleName: activeCycle.name,
        statusLabel: `${ACTION_STATUS_META[ap.status].label} | Execução Física (Regra A): ${progress}%`,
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
        sections: [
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
            step: 'Ida — Submissão 5W2H',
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
              Execução 5W2H — Planos de Ação Faseados (Setorial e Operacional)
            </p>
            <p className="mt-0.5 text-[11px] text-indigo-900/90">
              Cada ação de um Plano Setorial ou Operacional{' '}
              <strong>HOMOLOGADO</strong> nasce herdando OE, IE, Why e Meta, com
              entregáveis faseados (pesos somando 100%) e apuração automática pela{' '}
              <strong>Regra A</strong>.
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
            {showForm ? 'Cancelar' : 'Novo Plano 5W2H'}
          </button>
        ) : null}
      </div>

      {feedback ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
          {feedback}
        </div>
      ) : null}

      {/* Create 5W2H Form */}
      {showForm && selectedPlan ? (
        <form
          onSubmit={handleSubmit5W2H}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4"
        >
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-[#0B1F3A]">
              Elaborar Plano de Ação 5W2H Faseado (Ida — Passo 1)
            </h3>
            <p className="text-[11px] text-slate-500">
              Selecione o Plano Homologado e a Ação atribuída: OE, IE, Meta e
              &ldquo;Why&rdquo; são preenchidos automaticamente.
            </p>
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
                onChange={(e) => setSelectedAssignmentId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
              >
                {selectedPlan.assignments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.actionCode} • {a.ieCode} — {a.actionTitle.slice(0, 58)}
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

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#102A4C] cursor-pointer"
            >
              <Send className="h-3.5 w-3.5 text-[#D9B052]" />
              Submeter 5W2H para Validação do Gestor (Ida)
            </button>
          </div>
        </form>
      ) : null}

      {/* Existing 5W2H Action Plans */}
      <div className="space-y-4">
        {cycleActionPlans.map((ap) => {
          const unit = getOrgUnit(ap.unitId);
          const owner = getOrgUnit(ap.ownerUnitId);
          const oe = OBJECTIVE_MAP.get(ap.objectiveId);
          const ind = ap.indicatorId ? INDICATOR_MAP.get(ap.indicatorId) : undefined;
          const parentPlan = planById.get(ap.planId);
          const levelKind = ap.planKind ?? parentPlan?.kind ?? 'operacional';
          const progress = evaluateActionPlanProgress(ap);
          const statusMeta = ACTION_STATUS_META[ap.status];

          return (
            <article
              key={ap.id}
              className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs"
            >
              <div className="flex flex-col justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4 lg:flex-row lg:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#0B1F3A] px-2 py-0.5 text-[10px] font-extrabold text-[#D9B052]">
                      <ClipboardList className="h-3 w-3" />
                      5W2H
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
                    {ap.what}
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
                      Avanço Fases (Regra A)
                    </span>
                    <span className="tabular-nums text-sm font-extrabold text-emerald-700">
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
                    Versão PDF
                  </button>
                </div>
              </div>

              {/* 5W2H Summary + Phases Grid */}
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
                                'Plano 5W2H aprovado na etapa Ida; execução liberada.'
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
                                'Revisar entregas e prazos antes de liberar execução.'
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
