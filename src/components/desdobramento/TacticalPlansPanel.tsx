'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileCheck2,
  Loader2,
  Lock,
  Plus,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useStrategicData } from '@/components/providers/StrategicDataProvider';
import {
  getOrgUnit,
  PMMS_ORG_UNITS,
} from '@/lib/domain/org-hierarchy';
import {
  INDICATOR_MAP,
  OBJECTIVE_MAP,
  STRATEGIC_OBJECTIVES,
} from '@/lib/domain/portaria-002-2025';
import type { PlanKind, PlanStatus, TacticalPlan } from '@/lib/domain/types';
import { downloadOfficialPdf } from '@/lib/pdf/download-pdf';

const PLAN_STATUS_META: Record<
  PlanStatus,
  { label: string; className: string }
> = {
  rascunho: {
    label: 'Rascunho',
    className: 'border-slate-200 bg-slate-100 text-slate-700',
  },
  aguardando_homologacao: {
    label: 'Aguardando Homologação (DPE)',
    className: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  homologado: {
    label: 'HOMOLOGADO / ATIVO',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  devolvido: {
    label: 'Devolvido pela DPE',
    className: 'border-rose-200 bg-rose-50 text-rose-800',
  },
};

interface TacticalPlansPanelProps {
  onGoToActionPlan?: (planId: string) => void;
}

export function TacticalPlansPanel({
  onGoToActionPlan,
}: TacticalPlansPanelProps) {
  const {
    state,
    activeCycle,
    activeUser,
    activeUserUnit,
    cycleTacticalPlans,
    createTacticalPlan,
    submitTacticalPlanForHomologation,
    homologateTacticalPlan,
  } = useStrategicData();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [kind, setKind] = useState<PlanKind>(
    activeUserUnit.level === 'operacional' || activeUserUnit.level === 'subunidade'
      ? 'operacional'
      : 'setorial'
  );
  const [unitId, setUnitId] = useState<string>(
    activeUserUnit.level === 'setorial' || activeUserUnit.level === 'operacional'
      ? activeUserUnit.id
      : 'CPM'
  );
  const [selectedOeId, setSelectedOeId] = useState('OE-01');
  const [title, setTitle] = useState('');
  const [selectedIeCodes, setSelectedIeCodes] = useState<string[]>(['OE1.IE1']);
  const [executorByIe, setExecutorByIe] = useState<
    Record<string, { unitId: string; name: string }>
  >({});
  const [formMsg, setFormMsg] = useState<string | null>(null);
  const [homologNotesByPlan, setHomologNotesByPlan] = useState<
    Record<string, string>
  >({});
  const [pdfBusyId, setPdfBusyId] = useState<string | null>(null);

  const canCreatePlan =
    activeUser.role === 'gestor_tatico' || activeUser.role === 'dpe_admin';
  const canHomologate = activeUser.role === 'dpe_admin';

  const selectedOe =
    STRATEGIC_OBJECTIVES.find((o) => o.id === selectedOeId) ??
    STRATEGIC_OBJECTIVES[0];

  const candidateUnits = useMemo(
    () =>
      PMMS_ORG_UNITS.filter((u) =>
        kind === 'setorial'
          ? u.level === 'setorial'
          : u.level === 'operacional'
      ),
    [kind]
  );

  const executorUnits = useMemo(
    () =>
      PMMS_ORG_UNITS.filter(
        (u) => u.level === 'operacional' || u.level === 'subunidade' || u.level === 'setorial'
      ),
    []
  );

  const handleToggleIe = (ieCode: string) => {
    setSelectedIeCodes((prev) =>
      prev.includes(ieCode)
        ? prev.filter((c) => c !== ieCode)
        : [...prev, ieCode]
    );
  };

  const handleChangeOe = (oeId: string) => {
    setSelectedOeId(oeId);
    const oe = OBJECTIVE_MAP.get(oeId);
    setSelectedIeCodes(oe?.initiatives[0] ? [oe.initiatives[0].code] : []);
  };

  const handleCreatePlan = (submitImmediately: boolean) => {
    if (selectedIeCodes.length === 0) {
      setFormMsg('Selecione ao menos uma Iniciativa Estratégica no rol taxativo.');
      return;
    }
    const unit = getOrgUnit(unitId);
    const autoTitle =
      title.trim() ||
      `${kind === 'setorial' ? 'Plano Setorial' : 'Plano Operacional'} — ${
        unit?.code ?? unitId
      } (${selectedOe.code})`;

    const assignments = selectedIeCodes.map((ieCode) => {
      const ieCfg = state.initiativeConfigs?.[ieCode];
      const exec = executorByIe[ieCode];
      const execUnitId = exec?.unitId || '1BPM-P3';
      const execUnit = getOrgUnit(execUnitId);
      return {
        objectiveId: selectedOe.id,
        ieCode,
        indicatorId: ieCfg?.linkedIndicatorId ?? selectedOe.indicators[0]?.id,
        executorUnitId: execUnitId,
        executorName:
          exec?.name?.trim() || execUnit?.commanderTitle || 'Responsável Designado',
      };
    });

    const created = createTacticalPlan({
      kind,
      unitId,
      title: autoTitle,
      assignments,
      submitImmediately,
    });

    setTitle('');
    setShowCreateForm(false);
    setFormMsg(
      `${created.docCode} criado com sucesso${
        submitImmediately ? ' e enviado para homologação da DPE' : ' como rascunho'
      }.`
    );
  };

  const handleExportPlanPdf = async (plan: TacticalPlan) => {
    setPdfBusyId(plan.id);
    try {
      const unit = getOrgUnit(plan.unitId);
      await downloadOfficialPdf({
        docKind: plan.kind === 'setorial' ? 'plano_setorial' : 'plano_operacional',
        docCode: plan.docCode,
        docTypeLabel:
          plan.kind === 'setorial'
            ? 'DOCUMENTO 4 — PLANO SETORIAL (DIRETORIA / COMANDO)'
            : 'DOCUMENTO 5 — PLANO OPERACIONAL (UNIDADE OPERACIONAL — OPM)',
        title: plan.title,
        unitHeader: unit?.headerTitle || activeUserUnit.headerTitle,
        cycleName: activeCycle.name,
        statusLabel: PLAN_STATUS_META[plan.status].label,
        metadata: [
          { label: 'Unidade Gestora', value: unit ? `${unit.code} — ${unit.name}` : plan.unitId },
          { label: 'Instrumento', value: plan.kind === 'setorial' ? 'Plano Setorial' : 'Plano Operacional' },
          { label: 'Elaborado por', value: plan.createdBy },
          { label: 'Homologação DPE', value: plan.homologatedBy ? `${plan.homologatedBy} (${new Date(plan.homologatedAt || '').toLocaleDateString('pt-BR')})` : 'Pendente de Homologação' },
        ],
        sections: [
          {
            heading: 'Diretriz de Desdobramento (Vedação à Rotina & Rol Taxativo)',
            paragraphs: [
              'Este instrumento destina-se exclusivamente ao desdobramento dos movimentos estratégicos previstos no PEI/PMMS (vedada sua utilização para atividades ordinárias de rotina). As Iniciativas Estratégicas (IEs), indicadores e metas abaixo foram herdados integralmente em rol taxativo bloqueado contra alteração.',
            ],
          },
          {
            heading: 'Iniciativas Estratégicas Assumidas e Executores Designados',
            table: {
              headers: ['OE / IE', 'Descrição da IE (Bloqueada)', 'Indicador & Meta', 'Executor Designado'],
              colWidths: [14, 34, 28, 24],
              rows: plan.assignments.map((a) => {
                const oe = OBJECTIVE_MAP.get(a.objectiveId);
                const ie = oe?.initiatives.find((i) => i.code === a.ieCode);
                const ind = a.indicatorId ? INDICATOR_MAP.get(a.indicatorId) : undefined;
                const execUnit = getOrgUnit(a.executorUnitId);
                return [
                  `${oe?.code || a.objectiveId}\n${a.ieCode}`,
                  ie?.description || a.ieCode,
                  ind ? `${ind.code}: ${ind.metaLabel}` : '-',
                  `${execUnit?.code || a.executorUnitId}\n${a.executorName}`,
                ];
              }),
            },
          },
        ],
        validationTrail: [
          {
            step: 'Elaboração',
            actor: plan.createdBy,
            unit: unit?.code || plan.unitId,
            timestamp: new Date(plan.createdAt).toLocaleString('pt-BR'),
            notes: 'Seleção em rol taxativo bloqueado.',
          },
          ...(plan.homologatedBy
            ? [
                {
                  step: plan.status === 'homologado' ? 'Homologação DPE' : 'Devolução DPE',
                  actor: plan.homologatedBy,
                  unit: 'DPE',
                  timestamp: new Date(plan.homologatedAt || plan.createdAt).toLocaleString('pt-BR'),
                  notes: plan.homologationNotes || 'Baseline pactuada e congelada.',
                },
              ]
            : []),
        ],
        filename: `${plan.docCode}.pdf`,
      });
    } finally {
      setPdfBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Governance Rule Strip */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50/70 p-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-2.5 text-xs text-sky-950">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
          <div>
            <p className="font-bold">
              Docs 4 e 5 — Rol Taxativo Bloqueado &amp; Trava de Homologação (Baseline)
            </p>
            <p className="mt-0.5 text-[11px] text-sky-900/90">
              Foco exclusivo em evolução estratégica (vedada rotina ordinária). As
              IEs, indicadores e metas são herdados bloqueados para edição. A criação
              de Planos 5W2H só é liberada após status{' '}
              <strong>HOMOLOGADO / ATIVO</strong> pela DPE.
            </p>
          </div>
        </div>
        {canCreatePlan ? (
          <button
            type="button"
            onClick={() => {
              setShowCreateForm((v) => !v);
              setFormMsg(null);
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#102A4C] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 text-[#D9B052]" />
            {showCreateForm ? 'Cancelar' : 'Novo Plano Setorial / Operacional'}
          </button>
        ) : (
          <span className="shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600">
            Criação restrita a Gestor Tático ou DPE
          </span>
        )}
      </div>

      {formMsg ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
          {formMsg}
        </div>
      ) : null}

      {/* Create Plan Form (Rol Taxativo) */}
      {showCreateForm ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-[#0B1F3A]">
              Elaborar Novo Plano (Seleção em Rol Taxativo)
            </h3>
            <span className="text-[11px] font-semibold text-slate-500">
              Cabeçalho automático: {getOrgUnit(unitId)?.headerTitle}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="md:col-span-3">
              <label className="block text-[11px] font-bold text-slate-600">
                Tipo de Documento
              </label>
              <select
                value={kind}
                onChange={(e) => {
                  const nextKind = e.target.value as PlanKind;
                  setKind(nextKind);
                  const firstUnit = PMMS_ORG_UNITS.find((u) =>
                    nextKind === 'setorial'
                      ? u.level === 'setorial'
                      : u.level === 'operacional'
                  );
                  if (firstUnit) setUnitId(firstUnit.id);
                }}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
              >
                <option value="setorial">Doc 4 — Plano Setorial (Diretoria / CP)</option>
                <option value="operacional">Doc 5 — Plano Operacional (OPM)</option>
              </select>
            </div>
            <div className="md:col-span-4">
              <label className="block text-[11px] font-bold text-slate-600">
                Unidade Responsável pelo Plano
              </label>
              <select
                value={unitId}
                onChange={(e) => setUnitId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
              >
                {candidateUnits.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.code} — {u.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-5">
              <label className="block text-[11px] font-bold text-slate-600">
                Título do Plano (opcional — preenchimento automático)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={`Ex: ${kind === 'setorial' ? 'Plano Setorial' : 'Plano Operacional'} ${getOrgUnit(unitId)?.code ?? ''} — ${selectedOe.code}`}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              />
            </div>
          </div>

          {/* OE Selector + Locked Rol Taxativo of IEs */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <label className="text-xs font-bold text-[#0B1F3A]">
                1. Selecione o Objetivo Estratégico (OE) para carregar o Rol Taxativo de IEs:
              </label>
              <select
                value={selectedOeId}
                onChange={(e) => handleChangeOe(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-[#0B1F3A]"
              >
                {STRATEGIC_OBJECTIVES.map((oe) => (
                  <option key={oe.id} value={oe.id}>
                    {oe.code} — {oe.title.slice(0, 65)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              {selectedOe.initiatives.map((ie) => {
                const checked = selectedIeCodes.includes(ie.code);
                const ieCfg = state.initiativeConfigs?.[ie.code];
                const ind = ieCfg?.linkedIndicatorId
                  ? INDICATOR_MAP.get(ieCfg.linkedIndicatorId)
                  : selectedOe.indicators[0];
                const exec = executorByIe[ie.code] ?? {
                  unitId: '1BPM-P3',
                  name: '',
                };

                return (
                  <div
                    key={ie.code}
                    className={`rounded-xl border p-3 transition ${
                      checked
                        ? 'border-[#0B1F3A] bg-white shadow-2xs'
                        : 'border-slate-200 bg-white/60'
                    }`}
                  >
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggleIe(ie.code)}
                        className="mt-0.5 h-4 w-4 rounded accent-[#0B1F3A]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-[#0B1F3A] px-1.5 py-0.5 text-[10px] font-bold text-[#D9B052]">
                            {ie.code}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                            <Lock className="h-2.5 w-2.5" />
                            Texto e Meta Bloqueados (Peso {ieCfg?.weightPercent ?? 0}%)
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-slate-900">
                          {ie.description}
                        </p>
                        {ind ? (
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            Indicador herdado: <strong>{ind.code}</strong> —{' '}
                            {ind.metaLabel}
                          </p>
                        ) : null}
                      </div>
                    </label>

                    {checked ? (
                      <div className="mt-3 grid grid-cols-1 gap-2 border-t border-slate-100 pt-2.5 sm:grid-cols-2">
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-500">
                            Unidade / Subunidade Executora (&ldquo;Dona da IE&rdquo;)
                          </label>
                          <select
                            value={exec.unitId}
                            onChange={(e) =>
                              setExecutorByIe((prev) => ({
                                ...prev,
                                [ie.code]: { ...exec, unitId: e.target.value },
                              }))
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                          >
                            {executorUnits.map((u) => (
                              <option key={u.id} value={u.id}>
                                {u.code} — {u.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-500">
                            Oficial / Responsável Direto Designado
                          </label>
                          <input
                            type="text"
                            value={exec.name}
                            onChange={(e) =>
                              setExecutorByIe((prev) => ({
                                ...prev,
                                [ie.code]: { ...exec, name: e.target.value },
                              }))
                            }
                            placeholder={
                              getOrgUnit(exec.unitId)?.commanderTitle ||
                              'Posto / Nome do Executor'
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                          />
                        </div>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => handleCreatePlan(false)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Salvar Rascunho
            </button>
            <button
              type="button"
              onClick={() => handleCreatePlan(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#102A4C] cursor-pointer"
            >
              <Send className="h-3.5 w-3.5 text-[#D9B052]" />
              Criar e Submeter à Homologação DPE
            </button>
          </div>
        </div>
      ) : null}

      {/* Tactical Plans List */}
      <div className="space-y-4">
        {cycleTacticalPlans.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <FileCheck2 className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-bold text-slate-800">
              Nenhum Plano Setorial ou Operacional neste ciclo
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Utilize o botão acima (perfil Gestor Tático ou DPE) para iniciar o
              desdobramento em rol taxativo.
            </p>
          </div>
        ) : (
          cycleTacticalPlans.map((plan) => {
            const unit = getOrgUnit(plan.unitId);
            const statusMeta = PLAN_STATUS_META[plan.status];

            return (
              <article
                key={plan.id}
                className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs"
              >
                <div className="flex flex-col justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4 lg:flex-row lg:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[#0B1F3A] px-2 py-0.5 text-[10px] font-extrabold text-[#D9B052]">
                        {plan.kind === 'setorial'
                          ? 'DOC 4 • PLANO SETORIAL'
                          : 'DOC 5 • PLANO OPERACIONAL'}
                      </span>
                      <span className="font-mono text-[11px] font-bold text-slate-600">
                        {plan.docCode}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${statusMeta.className}`}
                      >
                        {plan.status === 'homologado' ? (
                          <Lock className="h-2.5 w-2.5" />
                        ) : null}
                        {statusMeta.label}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-bold text-slate-900">
                      {plan.title}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Unidade: <strong>{unit?.code ?? plan.unitId}</strong> —{' '}
                      {unit?.name} • Elaborado por {plan.createdBy}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {plan.status === 'rascunho' && canCreatePlan ? (
                      <button
                        type="button"
                        onClick={() => submitTacticalPlanForHomologation(plan.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 cursor-pointer"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Submeter à DPE
                      </button>
                    ) : null}

                    {plan.status === 'homologado' && onGoToActionPlan ? (
                      <button
                        type="button"
                        onClick={() => onGoToActionPlan(plan.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#102A4C] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5 text-[#D9B052]" />
                        Criar 5W2H
                      </button>
                    ) : null}

                    <button
                      type="button"
                      disabled={pdfBusyId === plan.id}
                      onClick={() => handleExportPlanPdf(plan)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      {pdfBusyId === plan.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download className="h-3.5 w-3.5 text-[#0B1F3A]" />
                      )}
                      Exportar PDF Oficial
                    </button>
                  </div>
                </div>

                {/* Locked Rol Taxativo Assignments */}
                <div className="divide-y divide-slate-100 px-5 py-2">
                  {plan.assignments.map((a) => {
                    const oe = OBJECTIVE_MAP.get(a.objectiveId);
                    const ie = oe?.initiatives.find((i) => i.code === a.ieCode);
                    const ind = a.indicatorId
                      ? INDICATOR_MAP.get(a.indicatorId)
                      : undefined;
                    const execUnit = getOrgUnit(a.executorUnitId);
                    return (
                      <div
                        key={a.id}
                        className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-[#0B1F3A]">
                              {oe?.code} • {a.ieCode}
                            </span>
                            {ind ? (
                              <span className="text-[11px] font-semibold text-slate-500">
                                {ind.code} ({ind.metaLabel})
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1 text-xs font-medium text-slate-800">
                            {ie?.description}
                          </p>
                        </div>
                        <div className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px]">
                          <span className="block text-[9px] font-bold uppercase text-slate-400">
                            Responsável Direto (Executor)
                          </span>
                          <span className="font-bold text-slate-800">
                            {execUnit?.code ?? a.executorUnitId}
                          </span>{' '}
                          <span className="text-slate-600">— {a.executorName}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Homologation Bar (DPE Trava de Homologação) */}
                {plan.status === 'aguardando_homologacao' ? (
                  <div className="border-t border-amber-200 bg-amber-50/70 px-5 py-3.5">
                    {canHomologate ? (
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-amber-950">
                          <ShieldCheck className="h-4 w-4 text-amber-700" />
                          Trava de Homologação DPE:
                        </div>
                        <input
                          type="text"
                          value={homologNotesByPlan[plan.id] ?? ''}
                          onChange={(e) =>
                            setHomologNotesByPlan((prev) => ({
                              ...prev,
                              [plan.id]: e.target.value,
                            }))
                          }
                          placeholder="Despacho da DPE (ex.: Baseline pactuada e congelada)"
                          className="flex-1 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              homologateTacticalPlan(
                                plan.id,
                                'homologado',
                                homologNotesByPlan[plan.id] ||
                                  'Baseline pactuada e congelada pela DPE.'
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Homologar / Ativar
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              homologateTacticalPlan(
                                plan.id,
                                'devolvido',
                                homologNotesByPlan[plan.id] ||
                                  'Ajustar designação de executores.'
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
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                        <ShieldAlert className="h-4 w-4" />
                        Aguardando homologação final pela DPE (alterne para o perfil{' '}
                        <strong>DPE Admin</strong> no menu lateral para aprovar).
                      </p>
                    )}
                  </div>
                ) : plan.homologatedBy ? (
                  <div className="border-t border-slate-100 bg-emerald-50/40 px-5 py-2.5 text-[11px] text-emerald-900">
                    <strong>{plan.status === 'homologado' ? 'Homologado por' : 'Despacho DPE'}:</strong>{' '}
                    {plan.homologatedBy}
                    {plan.homologationNotes ? ` — "${plan.homologationNotes}"` : ''}
                  </div>
                ) : null}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
