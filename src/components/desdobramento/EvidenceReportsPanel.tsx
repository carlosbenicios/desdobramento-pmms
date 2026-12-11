'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileBadge2,
  FileCheck,
  Loader2,
  Plus,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useStrategicData } from '@/components/providers/StrategicDataProvider';
import { getOrgUnit } from '@/lib/domain/org-hierarchy';
import { INDICATOR_MAP, OBJECTIVE_MAP } from '@/lib/domain/portaria-002-2025';
import type {
  EvidenceMaterialType,
  EvidenceReport,
  EvidenceWorkflowStatus,
} from '@/lib/domain/types';
import { downloadOfficialPdf } from '@/lib/pdf/download-pdf';

const EVIDENCE_STATUS_META: Record<
  EvidenceWorkflowStatus,
  { label: string; className: string }
> = {
  em_validacao_n1: {
    label: 'EM VALIDAÇÃO (NÍVEL 1 — GESTOR OE)',
    className: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  em_homologacao_n2: {
    label: 'EM HOMOLOGAÇÃO (NÍVEL 2 — DPE)',
    className: 'border-sky-200 bg-sky-50 text-sky-800',
  },
  homologado: {
    label: 'HOMOLOGADO (Oficial no Painel)',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  devolvido: {
    label: 'Devolvido p/ Complementação',
    className: 'border-rose-200 bg-rose-50 text-rose-800',
  },
};

const MATERIAL_TYPES: EvidenceMaterialType[] = [
  'BCG',
  'DOE',
  'Termo de Recebimento',
  'Obra Concluída',
  'Certificado / Capacitação',
  'Sistema em Produção',
  'Relatório Estatístico',
];

interface EvidenceReportsPanelProps {
  initialActionPlanId?: string;
}

export function EvidenceReportsPanel({
  initialActionPlanId,
}: EvidenceReportsPanelProps) {
  const {
    activeCycle,
    activePeriods,
    activeUser,
    activeUserUnit,
    cycleActionPlans,
    cycleEvidenceReports,
    submitEvidenceReport,
  } = useStrategicData();

  const executablePlans = useMemo(
    () =>
      cycleActionPlans.filter(
        (ap) => ap.status === 'em_execucao' || ap.status === 'concluido'
      ),
    [cycleActionPlans]
  );

  const [showForm, setShowForm] = useState(Boolean(initialActionPlanId));
  const [selectedActionId, setSelectedActionId] = useState(
    initialActionPlanId || executablePlans[0]?.id || ''
  );
  const selectedAction =
    executablePlans.find((a) => a.id === selectedActionId) ?? executablePlans[0];

  const [selectedPhaseId, setSelectedPhaseId] = useState(
    selectedAction?.phases.find((p) => p.status === 'pendente')?.id ||
      selectedAction?.phases[0]?.id ||
      ''
  );
  const [period, setPeriod] = useState(
    activePeriods[Math.min(3, Math.max(0, activePeriods.length - 1))]?.code ||
      '2026-Q4'
  );
  const [executionSummary, setExecutionSummary] = useState('');
  const [successFactors, setSuccessFactors] = useState('');
  const [difficultiesGargalos, setDifficultiesGargalos] = useState('');
  const [institutionalLearning, setInstitutionalLearning] = useState('');
  const [materialType, setMaterialType] = useState<EvidenceMaterialType>('BCG');
  const [materialReference, setMaterialReference] = useState('');
  const [materialUrl, setMaterialUrl] = useState('');
  const [numericValueInput, setNumericValueInput] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [pdfBusyId, setPdfBusyId] = useState<string | null>(null);

  const linkedIndicator = selectedAction?.indicatorId
    ? INDICATOR_MAP.get(selectedAction.indicatorId)
    : undefined;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAction) return;
    if (!materialReference.trim()) {
      setFeedback(
        'Regra do Entregável Materializável: informe obrigatoriamente a referência documental (Nº BCG, DOE, NUP, Termo ou Certificado).'
      );
      return;
    }

    const parsedNum = numericValueInput.trim()
      ? Number(numericValueInput.replace(',', '.'))
      : undefined;

    const created = submitEvidenceReport({
      actionPlanId: selectedAction.id,
      objectiveId: selectedAction.objectiveId,
      ieCode: selectedAction.ieCode,
      indicatorId: selectedAction.indicatorId,
      phaseId: selectedPhaseId || undefined,
      unitId: selectedAction.unitId,
      ownerUnitId: selectedAction.ownerUnitId,
      period,
      executionSummary,
      successFactors: successFactors || 'Não informado.',
      difficultiesGargalos: difficultiesGargalos || 'Sem gargalos críticos reportados.',
      institutionalLearning: institutionalLearning || 'Boas práticas incorporadas à rotina do ciclo.',
      materialType,
      materialReference,
      materialUrl: materialUrl || undefined,
      numericValue: Number.isFinite(parsedNum) ? parsedNum : undefined,
    });

    setExecutionSummary('');
    setSuccessFactors('');
    setDifficultiesGargalos('');
    setInstitutionalLearning('');
    setMaterialReference('');
    setMaterialUrl('');
    setNumericValueInput('');
    setShowForm(false);
    setFeedback(
      `${created.docCode} enviado para Validação Nível 1 (Gestor do OE — Volta Passo 1).`
    );
  };

  const handleExportPdf = async (ev: EvidenceReport) => {
    setPdfBusyId(ev.id);
    try {
      const unit = getOrgUnit(ev.unitId);
      const owner = getOrgUnit(ev.ownerUnitId);
      const oe = OBJECTIVE_MAP.get(ev.objectiveId);
      const ind = ev.indicatorId ? INDICATOR_MAP.get(ev.indicatorId) : undefined;
      const ap = cycleActionPlans.find((a) => a.id === ev.actionPlanId);
      const phase = ap?.phases.find((p) => p.id === ev.phaseId);

      await downloadOfficialPdf({
        docKind: 'relatorio_evidencias',
        docCode: ev.docCode,
        docTypeLabel: 'DOCUMENTO 7 — RELATÓRIO DE EVIDÊNCIAS MATERIAIS',
        title: `Evidência ${ev.ieCode} (${ev.period}) — ${ev.materialType}`,
        unitHeader: unit?.headerTitle || activeUserUnit.headerTitle,
        cycleName: activeCycle.name,
        statusLabel: EVIDENCE_STATUS_META[ev.status].label,
        metadata: [
          { label: 'Objetivo / IE (Herdado)', value: `${oe?.code || ev.objectiveId} • ${ev.ieCode}` },
          { label: 'Plano de Ação 5W2H', value: ap ? `${ap.docCode} — ${ap.what.slice(0, 70)}` : ev.actionPlanId },
          { label: 'Fase Entregue', value: phase ? `${phase.title} (Peso ${phase.weightPercent}%)` : 'Entrega Consolidada' },
          { label: 'Unidade Executora / Gestora', value: `${unit?.code || ev.unitId} -> Gestor OE: ${owner?.code || ev.ownerUnitId}` },
          { label: 'Lastro Material Comprovável', value: `${ev.materialType}: ${ev.materialReference}` },
          { label: 'Indicador / Variável (Regra B)', value: ind ? `${ind.code}${ev.numericValue !== undefined ? ` | Apurado: ${ev.numericValue} ${ind.unit}` : ' | Apuração por Fase (Regra A)'}` : 'Vinculado ao 5W2H' },
        ],
        sections: [
          {
            heading: '1. Relato Objetivo da Execução da Ação',
            paragraphs: [ev.executionSummary],
          },
          {
            heading: '2. Gestão do Conhecimento (Boas Práticas, Gargalos e Aprendizado)',
            table: {
              headers: ['Dimensão Analítica', 'Registro da Unidade Executora'],
              colWidths: [28, 72],
              rows: [
                ['Fatores de Sucesso (Boas Práticas)', ev.successFactors],
                ['Dificuldades / Gargalos Enfrentados', ev.difficultiesGargalos],
                ['Aprendizado Institucional', ev.institutionalLearning],
                [
                  'Lastro Material (Regra do Entregável)',
                  `${ev.materialType} — ${ev.materialReference}${ev.materialUrl ? ` (${ev.materialUrl})` : ''}`,
                ],
              ],
            },
          },
        ],
        validationTrail: ev.validationTrail.map((t) => ({
          step:
            t.step === 'submissao'
              ? 'Volta — Submissão'
              : t.step === 'validacao_n1'
              ? 'Nível 1 — Gestor OE'
              : t.step === 'homologacao_n2'
              ? 'Nível 2 — DPE'
              : t.step === 'parecer_pm2'
              ? 'Auditoria PM-2'
              : 'Devolução',
          actor: t.actorName,
          unit: t.unitName,
          timestamp: new Date(t.timestamp).toLocaleString('pt-BR'),
          notes: t.notes,
        })),
        filename: `${ev.docCode}.pdf`,
      });
    } finally {
      setPdfBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Strip */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-2.5 text-xs text-emerald-950">
          <FileBadge2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          <div>
            <p className="font-bold">
              Doc 7 — Relatórios de Evidências (Regra do Entregável Materializável)
            </p>
            <p className="mt-0.5 text-[11px] text-emerald-900/90">
              Toda evidência exige comprovação material real (BCG, DOE, Termo,
              Obra, Certificado, Sistema ou Estatística) e segue o fluxo{' '}
              <strong>Executor → Validação N1 (Gestor OE) → Homologação N2 (DPE)</strong>,
              atualizando automaticamente indicadores e o Mapa Estratégico.
            </p>
          </div>
        </div>
        {activeUser.role !== 'pm2_auditor' ? (
          <button
            type="button"
            disabled={executablePlans.length === 0}
            onClick={() => {
              setShowForm((v) => !v);
              setFeedback(null);
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            {showForm ? 'Cancelar' : 'Novo Relatório de Evidências'}
          </button>
        ) : null}
      </div>

      {feedback ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
          {feedback}
        </div>
      ) : null}

      {/* Create Evidence Form */}
      {showForm && selectedAction ? (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4"
        >
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-[#0B1F3A]">
              Emitir Relatório de Evidências (Volta — Passo 1)
            </h3>
            <p className="text-[11px] text-slate-500">
              100% vinculado ao Plano 5W2H (cabeçalho, OE, IE e indicador herdados
              automaticamente).
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="md:col-span-5">
              <label className="block text-[11px] font-bold text-slate-600">
                Plano de Ação 5W2H (Em Execução)
              </label>
              <select
                value={selectedAction.id}
                onChange={(e) => {
                  const nextAp = executablePlans.find(
                    (a) => a.id === e.target.value
                  );
                  setSelectedActionId(e.target.value);
                  setSelectedPhaseId(
                    nextAp?.phases.find((p) => p.status === 'pendente')?.id ||
                      nextAp?.phases[0]?.id ||
                      ''
                  );
                }}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
              >
                {executablePlans.map((ap) => (
                  <option key={ap.id} value={ap.id}>
                    {ap.docCode} — {ap.ieCode}: {ap.what.slice(0, 50)}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-4">
              <label className="block text-[11px] font-bold text-slate-600">
                Fase Entregue (Regra A — Peso %)
              </label>
              <select
                value={selectedPhaseId}
                onChange={(e) => setSelectedPhaseId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
              >
                {selectedAction.phases.map((ph) => (
                  <option key={ph.id} value={ph.id}>
                    {ph.title} ({ph.weightPercent}% — {ph.status})
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <label className="block text-[11px] font-bold text-slate-600">
                Período de Referência
              </label>
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
              >
                {activePeriods.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Reflection fields */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-700">
                Como a ação foi executada *
              </label>
              <textarea
                rows={2}
                required
                value={executionSummary}
                onChange={(e) => setExecutionSummary(e.target.value)}
                placeholder="Descreva objetivamente a entrega material realizada..."
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700">
                Fatores de Sucesso (Boas Práticas)
              </label>
              <textarea
                rows={2}
                value={successFactors}
                onChange={(e) => setSuccessFactors(e.target.value)}
                placeholder="O que funcionou bem e pode ser replicado em outras OPMs?"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700">
                Dificuldades / Gargalos
              </label>
              <textarea
                rows={2}
                value={difficultiesGargalos}
                onChange={(e) => setDifficultiesGargalos(e.target.value)}
                placeholder="Entraves logísticos, normativos ou operacionais encontrados..."
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700">
                Aprendizado Institucional
              </label>
              <textarea
                rows={2}
                value={institutionalLearning}
                onChange={(e) => setInstitutionalLearning(e.target.value)}
                placeholder="Ajustes recomendados para os próximos ciclos..."
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              />
            </div>
          </div>

          {/* Mandatory Material Evidence & Numeric Variable (Regra B) */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4 md:grid-cols-12">
            <div className="md:col-span-3">
              <label className="block text-[11px] font-bold text-amber-950">
                Tipo de Entregável Material *
              </label>
              <select
                value={materialType}
                onChange={(e) =>
                  setMaterialType(e.target.value as EvidenceMaterialType)
                }
                className="mt-1 w-full rounded-lg border border-amber-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-900"
              >
                {MATERIAL_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-5">
              <label className="block text-[11px] font-bold text-amber-950">
                Lastro Documental (Nº BCG, DOE, NUP, Termo, Certificado) *
              </label>
              <input
                type="text"
                required
                value={materialReference}
                onChange={(e) => setMaterialReference(e.target.value)}
                placeholder="Ex: BCG Nº 195/2026, p. 8 — Protocolo e-MS 31/009812/2026"
                className="mt-1 w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs text-slate-900"
              />
            </div>
            <div className="md:col-span-4">
              <label className="block text-[11px] font-bold text-amber-950">
                Link / Comprovante Digital (opcional)
              </label>
              <input
                type="text"
                value={materialUrl}
                onChange={(e) => setMaterialUrl(e.target.value)}
                placeholder="Ex: https://... ou arquivo anexo"
                className="mt-1 w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs text-slate-900"
              />
            </div>

            {linkedIndicator ? (
              <div className="md:col-span-12 border-t border-amber-200/80 pt-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-[11px] font-bold text-[#0B1F3A]">
                      Variável Numérica do Indicador (Regra B — opcional):{' '}
                      {linkedIndicator.code} — {linkedIndicator.name}
                    </p>
                    <p className="text-[10px] text-slate-600">
                      Se preenchido, ao ser homologado pela DPE (Nível 2), o
                      sistema atualizará automaticamente o valor oficial deste
                      indicador no Dashboard e no Mapa Estratégico.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={numericValueInput}
                      onChange={(e) => setNumericValueInput(e.target.value)}
                      placeholder={`Valor em ${linkedIndicator.unit}`}
                      className="tabular-nums w-40 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-[#0B1F3A]"
                    />
                    <span className="text-xs font-semibold text-slate-600">
                      {linkedIndicator.unit}
                    </span>
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              Enviar Evidência para Validação Nível 1 (Gestor OE)
            </button>
          </div>
        </form>
      ) : null}

      {/* List of Evidence Reports */}
      <div className="space-y-4">
        {cycleEvidenceReports.map((ev) => {
          const unit = getOrgUnit(ev.unitId);
          const owner = getOrgUnit(ev.ownerUnitId);
          const oe = OBJECTIVE_MAP.get(ev.objectiveId);
          const ind = ev.indicatorId ? INDICATOR_MAP.get(ev.indicatorId) : undefined;
          const ap = cycleActionPlans.find((a) => a.id === ev.actionPlanId);
          const phase = ap?.phases.find((p) => p.id === ev.phaseId);
          const statusMeta = EVIDENCE_STATUS_META[ev.status];

          return (
            <article
              key={ev.id}
              className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs"
            >
              <div className="flex flex-col justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4 lg:flex-row lg:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[#0B1F3A] px-2 py-0.5 text-[10px] font-extrabold text-[#D9B052]">
                      DOC 7 • EVIDÊNCIA
                    </span>
                    <span className="font-mono text-[11px] font-bold text-slate-600">
                      {ev.docCode}
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-[#0B1F3A]">
                      {oe?.code} • {ev.ieCode} • {ev.period}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${statusMeta.className}`}
                    >
                      {ev.status === 'homologado' ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : null}
                      {statusMeta.label}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-bold text-slate-900">
                    {phase ? `${phase.title} (Peso ${phase.weightPercent}%)` : ev.ieCode}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Executor: <strong>{unit?.code ?? ev.unitId}</strong> ({ev.submittedBy}) •
                    Gestor OE: <strong>{owner?.code ?? ev.ownerUnitId}</strong>
                    {ind && ev.numericValue !== undefined
                      ? ` • Valor Regra B: ${ev.numericValue} ${ind.unit}`
                      : ''}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={pdfBusyId === ev.id}
                  onClick={() => handleExportPdf(ev)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {pdfBusyId === ev.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5 text-[#0B1F3A]" />
                  )}
                  Exportar PDF Oficial
                </button>
              </div>

              <div className="p-5 space-y-3 text-xs">
                <p className="text-slate-800 leading-relaxed">
                  <strong>Execução:</strong> {ev.executionSummary}
                </p>

                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-2.5">
                    <span className="block text-[10px] font-bold uppercase text-emerald-800">
                      Boas Práticas / Sucesso
                    </span>
                    <p className="mt-0.5 text-[11px] text-slate-700">
                      {ev.successFactors}
                    </p>
                  </div>
                  <div className="rounded-xl border border-amber-100 bg-amber-50/40 p-2.5">
                    <span className="block text-[10px] font-bold uppercase text-amber-800">
                      Dificuldades / Gargalos
                    </span>
                    <p className="mt-0.5 text-[11px] text-slate-700">
                      {ev.difficultiesGargalos}
                    </p>
                  </div>
                  <div className="rounded-xl border border-sky-100 bg-sky-50/40 p-2.5">
                    <span className="block text-[10px] font-bold uppercase text-sky-800">
                      Aprendizado Institucional
                    </span>
                    <p className="mt-0.5 text-[11px] text-slate-700">
                      {ev.institutionalLearning}
                    </p>
                  </div>
                </div>

                {/* Material Proof Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                  <div className="flex items-center gap-2 text-[11px]">
                    <FileCheck className="h-4 w-4 text-emerald-700 shrink-0" />
                    <span>
                      <strong>Entregável Material ({ev.materialType}):</strong>{' '}
                      {ev.materialReference}
                    </span>
                  </div>
                  {ev.pm2AuditOpinion ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                      <ShieldCheck className="h-3 w-3" />
                      Auditado PM-2
                    </span>
                  ) : null}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
