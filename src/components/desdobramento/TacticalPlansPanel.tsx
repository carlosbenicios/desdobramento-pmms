'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CornerDownRight,
  Download,
  FileCheck2,
  Gauge,
  Loader2,
  Lock,
  Plus,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Target,
  Trash2,
} from 'lucide-react';
import { useStrategicData } from '@/components/providers/StrategicDataProvider';
import {
  evaluatePlanIndicatorProgress,
  formatNumber,
} from '@/lib/domain/calculations';
import { getOrgUnit, PMMS_ORG_UNITS } from '@/lib/domain/org-hierarchy';
import {
  INDICATOR_MAP,
  OBJECTIVE_MAP,
  STRATEGIC_OBJECTIVES,
} from '@/lib/domain/portaria-002-2025';
import type {
  ExecutionMethod,
  PlanIndicator,
  PlanKind,
  PlanStatus,
  TacticalPlan,
} from '@/lib/domain/types';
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

interface DraftAssignmentConfig {
  actionTitle: string;
  executionMethod: ExecutionMethod;
  unitId: string;
  name: string;
}

interface DraftPlanIndicator {
  code: string;
  name: string;
  unit: string;
  targetValue: string;
  currentValue: string;
  baselineValue: string;
  polarity: 'maior_melhor' | 'menor_melhor';
}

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
    addPlanIndicator,
    updatePlanIndicatorValue,
    submitTacticalPlanForHomologation,
    homologateTacticalPlan,
  } = useStrategicData();

  const sectoralPlans = useMemo(
    () => cycleTacticalPlans.filter((p) => p.kind === 'setorial'),
    [cycleTacticalPlans]
  );

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [kindFilter, setKindFilter] = useState<'all' | PlanKind>('all');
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
  const [title, setTitle] = useState('');

  // Setorial mode: PEI OE -> IE selection
  const [selectedOeId, setSelectedOeId] = useState('OE-01');
  const [ieScope, setIeScope] = useState<'dde' | 'all'>('dde');
  const [selectedIeCodes, setSelectedIeCodes] = useState<string[]>(['OE1.IE1']);

  // Operacional mode: Parent Sectoral Plan -> Sectoral Action cascading
  const [parentSectoralPlanId, setParentSectoralPlanId] = useState<string>(
    sectoralPlans[0]?.id || ''
  );
  const [selectedParentAssignmentIds, setSelectedParentAssignmentIds] =
    useState<string[]>(
      sectoralPlans[0]?.assignments[0]
        ? [sectoralPlans[0].assignments[0].id]
        : []
    );

  // Per-item action configuration (keyed by ieCode for setorial, or parentAssignmentId for operacional)
  const [configByKey, setConfigByKey] = useState<
    Record<string, DraftAssignmentConfig>
  >({});

  // Own plan indicators builder during creation
  const [draftIndicators, setDraftIndicators] = useState<DraftPlanIndicator[]>([
    {
      code: '',
      name: '',
      unit: '%',
      targetValue: '100',
      currentValue: '',
      baselineValue: '0',
      polarity: 'maior_melhor',
    },
  ]);

  // Inline indicator value drafts & quick-add indicator per existing plan card
  const [indicatorDraftValues, setIndicatorDraftValues] = useState<
    Record<string, string>
  >({});
  const [addIndPlanId, setAddIndPlanId] = useState<string | null>(null);
  const [quickInd, setQuickInd] = useState<DraftPlanIndicator>({
    code: '',
    name: '',
    unit: '%',
    targetValue: '100',
    currentValue: '',
    baselineValue: '0',
    polarity: 'maior_melhor',
  });

  const [formMsg, setFormMsg] = useState<string | null>(null);
  const [homologNotesByPlan, setHomologNotesByPlan] = useState<
    Record<string, string>
  >({});
  const [pdfBusyId, setPdfBusyId] = useState<string | null>(null);

  const canCreatePlan =
    activeUser.role === 'gestor_tatico' || activeUser.role === 'dpe_admin';
  const canHomologate = activeUser.role === 'dpe_admin';
  const canUpdateIndicators = activeUser.role !== 'pm2_auditor';

  const selectedOe =
    STRATEGIC_OBJECTIVES.find((o) => o.id === selectedOeId) ??
    STRATEGIC_OBJECTIVES[0];

  const visibleOeInitiatives = useMemo(() => {
    if (ieScope === 'all') return selectedOe.initiatives;
    return selectedOe.initiatives.filter((ie) => ie.inDde2026 !== false);
  }, [selectedOe, ieScope]);

  const activeParentSectoralPlan =
    sectoralPlans.find((p) => p.id === parentSectoralPlanId) ??
    sectoralPlans[0];

  const sectoralUnitGroups = useMemo(() => {
    const diretorias = PMMS_ORG_UNITS.filter(
      (u) => u.organogramGroup === 'direcao_setorial'
    );
    const grandesComandos = PMMS_ORG_UNITS.filter((u) => u.isGrandeComando);
    const apoio = PMMS_ORG_UNITS.filter((u) => u.organogramGroup === 'apoio');
    return [
      { label: `Órgãos de Direção Setorial (${diretorias.length} Diretorias)`, units: diretorias },
      { label: `Grandes Comandos (${grandesComandos.length})`, units: grandesComandos },
      { label: `Órgãos de Apoio (${apoio.length})`, units: apoio },
    ];
  }, []);

  const operationalUnitGroups = useMemo(() => {
    const grandesComandos = PMMS_ORG_UNITS.filter((u) => u.isGrandeComando);
    const groups = grandesComandos.map((gc) => ({
      label: `${gc.code} — ${gc.name}`,
      units: PMMS_ORG_UNITS.filter(
        (u) => u.level === 'operacional' && u.parentId === gc.id
      ),
    }));
    const ensinoUnits = PMMS_ORG_UNITS.filter(
      (u) => u.id === 'APM' || u.parentId === 'APM'
    );
    groups.push({
      label: 'DEIP — Unidades de Ensino (APM / ISPM / CEFAP / CTPM)',
      units: ensinoUnits,
    });
    return groups.filter((g) => g.units.length > 0);
  }, []);

  const executorUnits = useMemo(
    () =>
      PMMS_ORG_UNITS.filter(
        (u) => u.level === 'operacional' || u.level === 'setorial'
      ),
    []
  );

  const planById = useMemo(() => {
    const map = new Map<string, TacticalPlan>();
    for (const p of cycleTacticalPlans) map.set(p.id, p);
    return map;
  }, [cycleTacticalPlans]);

  const displayedPlans = useMemo(() => {
    if (kindFilter === 'all') return cycleTacticalPlans;
    return cycleTacticalPlans.filter((p) => p.kind === kindFilter);
  }, [cycleTacticalPlans, kindFilter]);

  const getDraftConfig = (key: string): DraftAssignmentConfig =>
    configByKey[key] ?? {
      actionTitle: '',
      executionMethod: '5w2h',
      unitId: kind === 'setorial' ? unitId : '1BPM',
      name: '',
    };

  const patchDraftConfig = (
    key: string,
    patch: Partial<DraftAssignmentConfig>
  ) => {
    setConfigByKey((prev) => {
      const current = prev[key] ?? {
        actionTitle: '',
        executionMethod: '5w2h' as ExecutionMethod,
        unitId: kind === 'setorial' ? unitId : '1BPM',
        name: '',
      };
      return { ...prev, [key]: { ...current, ...patch } };
    });
  };

  const handleToggleIe = (ieCode: string) => {
    setSelectedIeCodes((prev) =>
      prev.includes(ieCode)
        ? prev.filter((c) => c !== ieCode)
        : [...prev, ieCode]
    );
  };

  const handleToggleParentAssignment = (asgnId: string) => {
    setSelectedParentAssignmentIds((prev) =>
      prev.includes(asgnId)
        ? prev.filter((id) => id !== asgnId)
        : [...prev, asgnId]
    );
  };

  const handleChangeOe = (oeId: string) => {
    setSelectedOeId(oeId);
    const oe = OBJECTIVE_MAP.get(oeId);
    const firstDde =
      oe?.initiatives.find((i) => i.inDde2026 !== false) ?? oe?.initiatives[0];
    setSelectedIeCodes(firstDde ? [firstDde.code] : []);
  };

  const handleChangeParentSectoral = (planId: string) => {
    setParentSectoralPlanId(planId);
    const found = sectoralPlans.find((p) => p.id === planId);
    setSelectedParentAssignmentIds(
      found?.assignments[0] ? [found.assignments[0].id] : []
    );
  };

  const handleCreatePlan = (submitImmediately: boolean) => {
    const unit = getOrgUnit(unitId);
    const unitCode = unit?.code ?? unitId;

    // Build own plan indicators (ignore blank rows)
    const validPlanIndicators: Array<Omit<PlanIndicator, 'id'>> =
      draftIndicators
        .filter((d) => d.name.trim().length > 0)
        .map((d, idx) => ({
          code:
            d.code.trim() ||
            `${kind === 'setorial' ? 'IS' : 'IO'}-${unitCode.replace(/\s+/g, '').slice(0, 6)}-${String(
              idx + 1
            ).padStart(2, '0')}`,
          name: d.name.trim(),
          unit: d.unit.trim() || '%',
          targetValue: Number(d.targetValue) || 100,
          currentValue:
            d.currentValue.trim() !== '' ? Number(d.currentValue) : undefined,
          baselineValue:
            d.baselineValue.trim() !== '' ? Number(d.baselineValue) : 0,
          polarity: d.polarity,
        }));

    if (kind === 'operacional' && activeParentSectoralPlan) {
      if (selectedParentAssignmentIds.length === 0) {
        setFormMsg(
          'Selecione ao menos uma Ação Setorial do Plano Setorial de origem para desdobrar no Plano Operacional.'
        );
        return;
      }

      const chosenParentAsgns = activeParentSectoralPlan.assignments.filter(
        (a) => selectedParentAssignmentIds.includes(a.id)
      );

      const assignments = chosenParentAsgns.map((parentAsgn, idx) => {
        const cfg = getDraftConfig(parentAsgn.id);
        const execUnitId = cfg.unitId || unitId;
        return {
          actionCode: `AO-${unitCode.replace(/\s+/g, '').slice(0, 6)}-${String(
            idx + 1
          ).padStart(2, '0')}`,
          actionTitle:
            cfg.actionTitle.trim() ||
            `Ação Operacional ${unitCode} vinculada à ${parentAsgn.actionCode}`,
          objectiveId: parentAsgn.objectiveId,
          ieCode: parentAsgn.ieCode,
          indicatorId: parentAsgn.indicatorId,
          parentPlanId: activeParentSectoralPlan.id,
          parentAssignmentId: parentAsgn.id,
          executionMethod: cfg.executionMethod,
          executorUnitId: execUnitId,
          executorName: cfg.name.trim() || 'Executor OPM',
        };
      });

      const firstOe = OBJECTIVE_MAP.get(chosenParentAsgns[0].objectiveId);
      const autoTitle =
        title.trim() ||
        `Plano Operacional — ${unitCode} (${firstOe?.code ?? 'PEI'} via ${
          getOrgUnit(activeParentSectoralPlan.unitId)?.code ?? 'Setorial'
        })`;

      const created = createTacticalPlan({
        kind: 'operacional',
        unitId,
        title: autoTitle,
        parentSectoralPlanId: activeParentSectoralPlan.id,
        planIndicators: validPlanIndicators,
        assignments,
        submitImmediately,
      });

      setTitle('');
      setShowCreateForm(false);
      setFormMsg(
        `${created.docCode} (Plano Operacional vinculado a ${activeParentSectoralPlan.docCode}) criado com sucesso${
          submitImmediately ? ' e submetido à homologação DPE' : ' como rascunho'
        }.`
      );
      return;
    }

    // Setorial mode (or Operational fallback when no Sectoral Plan exists yet)
    if (selectedIeCodes.length === 0) {
      setFormMsg(
        'Selecione ao menos uma Iniciativa Estratégica no rol taxativo.'
      );
      return;
    }

    const autoTitle =
      title.trim() ||
      `${kind === 'setorial' ? 'Plano Setorial' : 'Plano Operacional'} — ${unitCode} (${
        selectedOe.code
      })`;

    const assignments = selectedIeCodes.map((ieCode, idx) => {
      const ieCfg = state.initiativeConfigs?.[ieCode];
      const ieObj = selectedOe.initiatives.find((i) => i.code === ieCode);
      const cfg = getDraftConfig(ieCode);
      const execUnitId = cfg.unitId || unitId;
      return {
        actionCode: `${kind === 'setorial' ? 'AS' : 'AO'}-${unitCode
          .replace(/\s+/g, '')
          .slice(0, 6)}-${String(idx + 1).padStart(2, '0')}`,
        actionTitle:
          cfg.actionTitle.trim() ||
          `${kind === 'setorial' ? 'Ação Setorial' : 'Ação Operacional'} ${unitCode} — ${
            ieObj?.description.slice(0, 70) || ieCode
          }`,
        objectiveId: selectedOe.id,
        ieCode,
        indicatorId: ieCfg?.linkedIndicatorId ?? selectedOe.indicators[0]?.id,
        executionMethod: cfg.executionMethod,
        executorUnitId: execUnitId,
        executorName: cfg.name.trim() || 'Executor OPM',
      };
    });

    const created = createTacticalPlan({
      kind,
      unitId,
      title: autoTitle,
      planIndicators: validPlanIndicators,
      assignments,
      submitImmediately,
    });

    setTitle('');
    setShowCreateForm(false);
    setFormMsg(
      `${created.docCode} criado com sucesso${
        submitImmediately ? ' e submetido à homologação DPE' : ' como rascunho'
      }.`
    );
  };

  const handleSaveQuickIndicator = (plan: TacticalPlan) => {
    if (!quickInd.name.trim()) return;
    const unitCode = (getOrgUnit(plan.unitId)?.code ?? plan.unitId)
      .replace(/\s+/g, '')
      .slice(0, 6);
    const nextIdx = (plan.planIndicators?.length ?? 0) + 1;
    addPlanIndicator(plan.id, {
      code:
        quickInd.code.trim() ||
        `${plan.kind === 'setorial' ? 'IS' : 'IO'}-${unitCode}-${String(
          nextIdx
        ).padStart(2, '0')}`,
      name: quickInd.name.trim(),
      unit: quickInd.unit.trim() || '%',
      targetValue: Number(quickInd.targetValue) || 100,
      currentValue:
        quickInd.currentValue.trim() !== ''
          ? Number(quickInd.currentValue)
          : undefined,
      baselineValue:
        quickInd.baselineValue.trim() !== ''
          ? Number(quickInd.baselineValue)
          : 0,
      polarity: quickInd.polarity,
    });
    setQuickInd({
      code: '',
      name: '',
      unit: '%',
      targetValue: '100',
      currentValue: '',
      baselineValue: '0',
      polarity: 'maior_melhor',
    });
    setAddIndPlanId(null);
    setFormMsg(`Indicador adicionado ao plano ${plan.docCode}.`);
  };

  const handleExportPlanPdf = async (plan: TacticalPlan) => {
    setPdfBusyId(plan.id);
    try {
      const unit = getOrgUnit(plan.unitId);
      const parentPlan = plan.parentSectoralPlanId
        ? planById.get(plan.parentSectoralPlanId)
        : undefined;
      await downloadOfficialPdf({
        docKind:
          plan.kind === 'setorial' ? 'plano_setorial' : 'plano_operacional',
        docCode: plan.docCode,
        docTypeLabel:
          plan.kind === 'setorial'
            ? 'PLANO SETORIAL (DIRETORIA / COMANDO)'
            : 'PLANO OPERACIONAL (UNIDADE OPERACIONAL — OPM)',
        title: plan.title,
        unitHeader: unit?.headerTitle || activeUserUnit.headerTitle,
        cycleName: activeCycle.name,
        statusLabel: PLAN_STATUS_META[plan.status].label,
        metadata: [
          {
            label: 'Unidade Gestora',
            value: unit ? `${unit.code} — ${unit.name}` : plan.unitId,
          },
          {
            label: 'Instrumento / Vínculo',
            value:
              plan.kind === 'setorial'
                ? 'Plano Setorial (interligado às IEs do PEI)'
                : `Plano Operacional${
                    parentPlan ? ` (vinculado a ${parentPlan.docCode})` : ''
                  }`,
          },
          { label: 'Elaborado por', value: plan.createdBy },
          {
            label: 'Homologação DPE',
            value: plan.homologatedBy
              ? `${plan.homologatedBy} (${new Date(
                  plan.homologatedAt || ''
                ).toLocaleDateString('pt-BR')})`
              : 'Pendente de Homologação',
          },
        ],
        sections: [
          ...(plan.planIndicators && plan.planIndicators.length > 0
            ? [
                {
                  heading:
                    plan.kind === 'setorial'
                      ? 'Indicadores Setoriais do Plano'
                      : 'Indicadores Operacionais do Plano',
                  table: {
                    headers: [
                      'Código',
                      'Indicador',
                      'Base',
                      'Atual',
                      'Meta',
                      'Atingimento',
                    ],
                    colWidths: [14, 42, 10, 11, 11, 12],
                    rows: plan.planIndicators.map((ind) => [
                      ind.code,
                      ind.name,
                      ind.baselineValue !== undefined
                        ? `${ind.baselineValue} ${ind.unit}`
                        : '-',
                      ind.currentValue !== undefined
                        ? `${ind.currentValue} ${ind.unit}`
                        : 'Sem medição',
                      `${ind.targetValue} ${ind.unit}`,
                      `${evaluatePlanIndicatorProgress(ind)}%`,
                    ]),
                  },
                },
              ]
            : []),
          {
            heading:
              plan.kind === 'setorial'
                ? 'Ações Setoriais Interligadas às Iniciativas do PEI (Rol Taxativo)'
                : 'Ações Operacionais Interligadas às Ações Setoriais e ao PEI',
            table: {
              headers: [
                'Ação / Método',
                'Descrição da Ação & Vínculo',
                'OE / IE (PEI)',
                'Executor Designado',
              ],
              colWidths: [15, 39, 22, 24],
              rows: plan.assignments.map((a) => {
                const oe = OBJECTIVE_MAP.get(a.objectiveId);
                const execUnit = getOrgUnit(a.executorUnitId);
                const pPlan = a.parentPlanId
                  ? planById.get(a.parentPlanId)
                  : undefined;
                const pAsgn = pPlan?.assignments.find(
                  (pa) => pa.id === a.parentAssignmentId
                );
                return [
                  `${a.actionCode}\n[${(a.executionMethod || '5w2h').toUpperCase()}]`,
                  `${a.actionTitle}${
                    pAsgn ? `\n↳ Ação Setorial: ${pAsgn.actionCode}` : ''
                  }`,
                  `${oe?.code || a.objectiveId} • ${a.ieCode}`,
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
            notes: 'Alinhamento vertical validado em rol taxativo.',
          },
          ...(plan.homologatedBy
            ? [
                {
                  step:
                    plan.status === 'homologado'
                      ? 'Homologação DPE'
                      : 'Devolução DPE',
                  actor: plan.homologatedBy,
                  unit: 'DPE',
                  timestamp: new Date(
                    plan.homologatedAt || plan.createdAt
                  ).toLocaleString('pt-BR'),
                  notes:
                    plan.homologationNotes || 'Baseline pactuada e congelada.',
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
              Desdobramento em Cascata (PEI → Plano Setorial → Plano Operacional)
            </p>
            <p className="mt-0.5 text-[11px] text-sky-900/90">
              Cada <strong>Plano Setorial</strong> possui indicadores próprios e ações
              interligadas às IEs do PEI; cada <strong>Plano Operacional</strong>{' '}
              possui indicadores próprios e ações interligadas às{' '}
              <strong>Ações Setoriais</strong>, com execução via{' '}
              <strong>5W2H ou OKR</strong> após homologação pela DPE.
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

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs shadow-2xs">
          {(
            [
              {
                id: 'all' as const,
                label: `Todos os Planos (${cycleTacticalPlans.length})`,
              },
              {
                id: 'setorial' as const,
                label: `Setoriais (${sectoralPlans.length})`,
              },
              {
                id: 'operacional' as const,
                label: `Operacionais (${
                  cycleTacticalPlans.length - sectoralPlans.length
                })`,
              },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setKindFilter(f.id)}
              className={`rounded-lg px-3 py-1.5 font-semibold transition cursor-pointer ${
                kindFilter === f.id
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {formMsg ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
          {formMsg}
        </div>
      ) : null}

      {/* Create Plan Form (Setorial -> PEI IEs OR Operacional -> Ações Setoriais) */}
      {showCreateForm ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-[#0B1F3A]">
              Elaborar Novo{' '}
              {kind === 'setorial'
                ? 'Plano Setorial (Ligado às IEs do PEI)'
                : 'Plano Operacional (Ligado às Ações Setoriais)'}
            </h3>
            <span className="text-[11px] font-semibold text-slate-500">
              Cabeçalho automático: {getOrgUnit(unitId)?.headerTitle}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="md:col-span-3">
              <label className="block text-[11px] font-bold text-slate-600">
                Tipo de Plano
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
                <option value="setorial">
                  Plano Setorial (Diretoria / Comando de Área)
                </option>
                <option value="operacional">
                  Plano Operacional (OPM)
                </option>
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
                {(kind === 'setorial'
                  ? sectoralUnitGroups
                  : operationalUnitGroups
                ).map((grp) => (
                  <optgroup key={grp.label} label={grp.label}>
                    {grp.units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.code} — {u.name}
                      </option>
                    ))}
                  </optgroup>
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
                placeholder={`Ex: ${
                  kind === 'setorial' ? 'Plano Setorial' : 'Plano Operacional'
                } ${getOrgUnit(unitId)?.code ?? ''}`}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              />
            </div>
          </div>

          {/* STEP 1: Cascade Link Selection */}
          {kind === 'operacional' && activeParentSectoralPlan ? (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <label className="text-xs font-bold text-[#0B1F3A]">
                  1. Selecione o Plano Setorial de Origem para interligar as Ações Operacionais:
                </label>
                <select
                  value={activeParentSectoralPlan.id}
                  onChange={(e) => handleChangeParentSectoral(e.target.value)}
                  className="rounded-lg border border-indigo-300 bg-white px-3 py-1.5 text-xs font-bold text-[#0B1F3A]"
                >
                  {sectoralPlans.map((sp) => (
                    <option key={sp.id} value={sp.id}>
                      {sp.docCode} — {getOrgUnit(sp.unitId)?.code}: {sp.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2.5">
                {activeParentSectoralPlan.assignments.map((parentAsgn) => {
                  const checked = selectedParentAssignmentIds.includes(
                    parentAsgn.id
                  );
                  const oe = OBJECTIVE_MAP.get(parentAsgn.objectiveId);
                  const cfg = getDraftConfig(parentAsgn.id);
                  return (
                    <div
                      key={parentAsgn.id}
                      className={`rounded-xl border p-3 transition ${
                        checked
                          ? 'border-[#0B1F3A] bg-white shadow-2xs'
                          : 'border-slate-200 bg-white/70'
                      }`}
                    >
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            handleToggleParentAssignment(parentAsgn.id)
                          }
                          className="mt-0.5 h-4 w-4 rounded accent-[#0B1F3A]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded bg-sky-700 px-1.5 py-0.5 text-[10px] font-bold text-white">
                              Ação Setorial {parentAsgn.actionCode}
                            </span>
                            <span className="rounded bg-[#0B1F3A] px-1.5 py-0.5 text-[10px] font-bold text-[#D9B052]">
                              {oe?.code} • {parentAsgn.ieCode}
                            </span>
                          </div>
                          <p className="mt-1 text-xs font-semibold text-slate-900">
                            {parentAsgn.actionTitle}
                          </p>
                        </div>
                      </label>

                      {checked ? (
                        <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-slate-100 pt-2.5 md:grid-cols-12">
                          <div className="md:col-span-5">
                            <label className="block text-[10px] font-bold uppercase text-slate-500">
                              Ação Operacional da OPM (interligada à {parentAsgn.actionCode})
                            </label>
                            <input
                              type="text"
                              value={cfg.actionTitle}
                              onChange={(e) =>
                                patchDraftConfig(parentAsgn.id, {
                                  actionTitle: e.target.value,
                                })
                              }
                              placeholder="Descreva a ação operacional local da OPM..."
                              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                            />
                          </div>
                          <div className="md:col-span-2">
                            <label className="block text-[10px] font-bold uppercase text-slate-500">
                              Execução
                            </label>
                            <div className="mt-1 grid grid-cols-2 rounded-lg border border-slate-300 bg-slate-50 p-0.5 text-[11px]">
                              {(['5w2h', 'okr'] as const).map((m) => (
                                <button
                                  key={m}
                                  type="button"
                                  onClick={() =>
                                    patchDraftConfig(parentAsgn.id, {
                                      executionMethod: m,
                                    })
                                  }
                                  className={`rounded-md py-1 font-bold uppercase transition cursor-pointer ${
                                    cfg.executionMethod === m
                                      ? m === 'okr'
                                        ? 'bg-violet-700 text-white'
                                        : 'bg-[#0B1F3A] text-[#D9B052]'
                                      : 'text-slate-600'
                                  }`}
                                >
                                  {m}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="md:col-span-3">
                            <label className="block text-[10px] font-bold uppercase text-slate-500">
                              Subunidade / Seção Executora
                            </label>
                            <select
                              value={cfg.unitId}
                              onChange={(e) =>
                                patchDraftConfig(parentAsgn.id, {
                                  unitId: e.target.value,
                                })
                              }
                              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800"
                            >
                              {executorUnits.map((u) => (
                                <option key={u.id} value={u.id}>
                                  {u.code} — {u.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="md:col-span-2">
                            <label className="block text-[10px] font-bold uppercase text-slate-500">
                              Responsável Direto
                            </label>
                            <input
                              type="text"
                              value={cfg.name}
                              onChange={(e) =>
                                patchDraftConfig(parentAsgn.id, {
                                  name: e.target.value,
                                })
                              }
                              placeholder="Executor / Responsável"
                              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900"
                            />
                          </div>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex flex-col justify-between gap-2 lg:flex-row lg:items-center">
                <label className="text-xs font-bold text-[#0B1F3A]">
                  1. Selecione o Objetivo Estratégico (OE) e as Iniciativas Estratégicas (IEs) do PEI:
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setIeScope('dde')}
                      className={`rounded-md px-2 py-1 font-semibold cursor-pointer ${
                        ieScope === 'dde'
                          ? 'bg-[#0B1F3A] text-white'
                          : 'text-slate-600'
                      }`}
                    >
                      DDE 2026–2027
                    </button>
                    <button
                      type="button"
                      onClick={() => setIeScope('all')}
                      className={`rounded-md px-2 py-1 font-semibold cursor-pointer ${
                        ieScope === 'all'
                          ? 'bg-[#0B1F3A] text-[#D9B052]'
                          : 'text-slate-600'
                      }`}
                    >
                      PEI Completo ({selectedOe.initiatives.length})
                    </button>
                  </div>
                  <select
                    value={selectedOeId}
                    onChange={(e) => handleChangeOe(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-[#0B1F3A]"
                  >
                    {STRATEGIC_OBJECTIVES.map((oe) => (
                      <option key={oe.id} value={oe.id}>
                        {oe.code} — {oe.title.slice(0, 60)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                {visibleOeInitiatives.map((ie) => {
                  const checked = selectedIeCodes.includes(ie.code);
                  const ieCfg = state.initiativeConfigs?.[ie.code];
                  const ind = ieCfg?.linkedIndicatorId
                    ? INDICATOR_MAP.get(ieCfg.linkedIndicatorId)
                    : selectedOe.indicators[0];
                  const cfg = getDraftConfig(ie.code);
                  const isDde = ie.inDde2026 !== false;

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
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded bg-[#0B1F3A] px-1.5 py-0.5 text-[10px] font-bold text-[#D9B052]">
                              {ie.code}
                            </span>
                            <span
                              className={`rounded-full border px-1.5 py-0.2 text-[9px] font-bold ${
                                isDde
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                  : 'border-sky-200 bg-sky-50 text-sky-800'
                              }`}
                            >
                              {isDde ? 'DDE 2026–2027' : 'PEI Completo'}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                              <Lock className="h-2.5 w-2.5" />
                              Peso {ieCfg?.weightPercent ?? 0}%
                            </span>
                          </div>
                          <p className="mt-1 text-xs font-semibold text-slate-900">
                            {ie.description}
                          </p>
                          {ind ? (
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              Indicador estratégico: <strong>{ind.code}</strong> —{' '}
                              {ind.metaLabel}
                            </p>
                          ) : null}
                        </div>
                      </label>

                      {checked ? (
                        <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-slate-100 pt-2.5 md:grid-cols-12">
                          <div className="md:col-span-5">
                            <label className="block text-[10px] font-bold uppercase text-slate-500">
                              Ação Setorial (interligada à {ie.code})
                            </label>
                            <input
                              type="text"
                              value={cfg.actionTitle}
                              onChange={(e) =>
                                patchDraftConfig(ie.code, {
                                  actionTitle: e.target.value,
                                })
                              }
                              placeholder="Descreva a ação setorial da Diretoria / Comando..."
                              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                            />
                          </div>
                          <div className="md:col-span-2">
                            <label className="block text-[10px] font-bold uppercase text-slate-500">
                              Execução
                            </label>
                            <div className="mt-1 grid grid-cols-2 rounded-lg border border-slate-300 bg-slate-50 p-0.5 text-[11px]">
                              {(['5w2h', 'okr'] as const).map((m) => (
                                <button
                                  key={m}
                                  type="button"
                                  onClick={() =>
                                    patchDraftConfig(ie.code, {
                                      executionMethod: m,
                                    })
                                  }
                                  className={`rounded-md py-1 font-bold uppercase transition cursor-pointer ${
                                    cfg.executionMethod === m
                                      ? m === 'okr'
                                        ? 'bg-violet-700 text-white'
                                        : 'bg-[#0B1F3A] text-[#D9B052]'
                                      : 'text-slate-600'
                                  }`}
                                >
                                  {m}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="md:col-span-3">
                            <label className="block text-[10px] font-bold uppercase text-slate-500">
                              Unidade Executora
                            </label>
                            <select
                              value={cfg.unitId}
                              onChange={(e) =>
                                patchDraftConfig(ie.code, {
                                  unitId: e.target.value,
                                })
                              }
                              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800"
                            >
                              {executorUnits.map((u) => (
                                <option key={u.id} value={u.id}>
                                  {u.code} — {u.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="md:col-span-2">
                            <label className="block text-[10px] font-bold uppercase text-slate-500">
                              Responsável Direto
                            </label>
                            <input
                              type="text"
                              value={cfg.name}
                              onChange={(e) =>
                                patchDraftConfig(ie.code, {
                                  name: e.target.value,
                                })
                              }
                              placeholder="Executor / Responsável"
                              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900"
                            />
                          </div>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 2: Own Plan Indicators (Setoriais ou Operacionais) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-[#0B1F3A]">
                <Gauge className="h-3.5 w-3.5 text-[#C89B3C]" />
                2. Indicadores Próprios do{' '}
                {kind === 'setorial' ? 'Plano Setorial' : 'Plano Operacional'}{' '}
                (opcional)
              </span>
              <button
                type="button"
                onClick={() =>
                  setDraftIndicators((prev) => [
                    ...prev,
                    {
                      code: '',
                      name: '',
                      unit: '%',
                      targetValue: '100',
                      currentValue: '',
                      baselineValue: '0',
                      polarity: 'maior_melhor',
                    },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                Indicador
              </button>
            </div>

            {draftIndicators.map((ind, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-white p-2.5 md:grid-cols-12 md:items-center"
              >
                <div className="md:col-span-2">
                  <input
                    type="text"
                    value={ind.code}
                    onChange={(e) =>
                      setDraftIndicators((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, code: e.target.value } : item
                        )
                      )
                    }
                    placeholder={kind === 'setorial' ? 'IS-01' : 'IO-01'}
                    className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-semibold text-slate-800"
                  />
                </div>
                <div className="md:col-span-4">
                  <input
                    type="text"
                    value={ind.name}
                    onChange={(e) =>
                      setDraftIndicators((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, name: e.target.value } : item
                        )
                      )
                    }
                    placeholder="Nome do indicador setorial ou operacional..."
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800"
                  />
                </div>
                <div className="md:col-span-1">
                  <input
                    type="text"
                    value={ind.unit}
                    onChange={(e) =>
                      setDraftIndicators((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, unit: e.target.value } : item
                        )
                      )
                    }
                    placeholder="Unid."
                    className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs text-slate-700"
                  />
                </div>
                <div className="md:col-span-2">
                  <input
                    type="number"
                    value={ind.targetValue}
                    onChange={(e) =>
                      setDraftIndicators((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, targetValue: e.target.value }
                            : item
                        )
                      )
                    }
                    placeholder="Meta"
                    className="tabular-nums w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-bold text-[#0B1F3A]"
                  />
                </div>
                <div className="md:col-span-2">
                  <select
                    value={ind.polarity}
                    onChange={(e) =>
                      setDraftIndicators((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? {
                                ...item,
                                polarity: e.target.value as
                                  | 'maior_melhor'
                                  | 'menor_melhor',
                              }
                            : item
                        )
                      )
                    }
                    className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs text-slate-700"
                  >
                    <option value="maior_melhor">↑ Maior melhor</option>
                    <option value="menor_melhor">↓ Menor melhor</option>
                  </select>
                </div>
                <div className="text-right md:col-span-1">
                  {draftIndicators.length > 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setDraftIndicators((prev) =>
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
        {displayedPlans.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <FileCheck2 className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-bold text-slate-800">
              Nenhum plano encontrado neste filtro
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Utilize o botão acima (perfil Gestor Tático ou DPE) para iniciar o
              desdobramento.
            </p>
          </div>
        ) : (
          displayedPlans.map((plan) => {
            const unit = getOrgUnit(plan.unitId);
            const statusMeta = PLAN_STATUS_META[plan.status];
            const parentPlan = plan.parentSectoralPlanId
              ? planById.get(plan.parentSectoralPlanId)
              : undefined;
            const parentUnit = parentPlan
              ? getOrgUnit(parentPlan.unitId)
              : undefined;
            const indicators = plan.planIndicators ?? [];

            return (
              <article
                key={plan.id}
                className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs"
              >
                <div className="flex flex-col justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4 lg:flex-row lg:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
                          plan.kind === 'setorial'
                            ? 'bg-[#0B1F3A] text-[#D9B052]'
                            : 'bg-indigo-700 text-white'
                        }`}
                      >
                        {plan.kind === 'setorial'
                          ? 'PLANO SETORIAL'
                          : 'PLANO OPERACIONAL'}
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
                      {parentPlan ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-800">
                          <CornerDownRight className="h-3 w-3" />
                          Vinculado ao {parentPlan.docCode} ({parentUnit?.code})
                        </span>
                      ) : null}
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
                        Criar 5W2H / OKR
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
                      PDF Oficial
                    </button>
                  </div>
                </div>

                {/* Own Indicators of the Sectoral / Operational Plan */}
                <div className="border-b border-slate-100 bg-slate-50/40 px-5 py-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#0B1F3A]">
                      <Gauge className="h-3.5 w-3.5 text-[#C89B3C]" />
                      {plan.kind === 'setorial'
                        ? `Indicadores Setoriais (${indicators.length})`
                        : `Indicadores Operacionais (${indicators.length})`}
                    </span>
                    {canUpdateIndicators ? (
                      <button
                        type="button"
                        onClick={() =>
                          setAddIndPlanId((prev) =>
                            prev === plan.id ? null : plan.id
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                        {addIndPlanId === plan.id
                          ? 'Fechar'
                          : 'Adicionar Indicador'}
                      </button>
                    ) : null}
                  </div>

                  {addIndPlanId === plan.id ? (
                    <div className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-white p-3 md:grid-cols-12 md:items-center">
                      <input
                        type="text"
                        value={quickInd.code}
                        onChange={(e) =>
                          setQuickInd((p) => ({ ...p, code: e.target.value }))
                        }
                        placeholder="Código (auto)"
                        className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs md:col-span-2"
                      />
                      <input
                        type="text"
                        value={quickInd.name}
                        onChange={(e) =>
                          setQuickInd((p) => ({ ...p, name: e.target.value }))
                        }
                        placeholder="Nome do indicador *"
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs md:col-span-4"
                      />
                      <input
                        type="text"
                        value={quickInd.unit}
                        onChange={(e) =>
                          setQuickInd((p) => ({ ...p, unit: e.target.value }))
                        }
                        placeholder="Unid."
                        className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs md:col-span-1"
                      />
                      <input
                        type="number"
                        value={quickInd.targetValue}
                        onChange={(e) =>
                          setQuickInd((p) => ({
                            ...p,
                            targetValue: e.target.value,
                          }))
                        }
                        placeholder="Meta"
                        className="tabular-nums rounded-lg border border-slate-300 px-2 py-1.5 text-xs md:col-span-2"
                      />
                      <select
                        value={quickInd.polarity}
                        onChange={(e) =>
                          setQuickInd((p) => ({
                            ...p,
                            polarity: e.target.value as
                              | 'maior_melhor'
                              | 'menor_melhor',
                          }))
                        }
                        className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs md:col-span-2"
                      >
                        <option value="maior_melhor">↑ Maior melhor</option>
                        <option value="menor_melhor">↓ Menor melhor</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleSaveQuickIndicator(plan)}
                        className="rounded-lg bg-[#0B1F3A] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#102A4C] md:col-span-1 cursor-pointer"
                      >
                        Salvar
                      </button>
                    </div>
                  ) : null}

                  {indicators.length === 0 ? (
                    <p className="text-[11px] italic text-slate-500">
                      Nenhum indicador próprio cadastrado neste plano ainda.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                      {indicators.map((ind) => {
                        const pct = evaluatePlanIndicatorProgress(ind);
                        const draftKey = `${plan.id}::${ind.id}`;
                        const draftVal =
                          indicatorDraftValues[draftKey] ??
                          (ind.currentValue !== undefined
                            ? String(ind.currentValue)
                            : '');

                        return (
                          <div
                            key={ind.id}
                            className="rounded-xl border border-slate-200 bg-white p-3 space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-extrabold text-[#0B1F3A]">
                                    {ind.code}
                                  </span>
                                  <span className="text-[10px] font-semibold text-slate-500">
                                    {ind.polarity === 'menor_melhor'
                                      ? '↓ Menor melhor'
                                      : '↑ Maior melhor'}
                                  </span>
                                </div>
                                <p className="mt-1 text-xs font-bold text-slate-900">
                                  {ind.name}
                                </p>
                              </div>
                              <span
                                className={`tabular-nums rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                                  pct >= 85
                                    ? 'bg-emerald-50 text-emerald-800'
                                    : pct >= 50
                                    ? 'bg-sky-50 text-sky-800'
                                    : 'bg-amber-50 text-amber-800'
                                }`}
                              >
                                {pct}%
                              </span>
                            </div>

                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  pct >= 85
                                    ? 'bg-emerald-500'
                                    : pct >= 50
                                    ? 'bg-sky-600'
                                    : 'bg-amber-500'
                                }`}
                                style={{ width: `${Math.min(100, pct)}%` }}
                              />
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                              <span>
                                Base:{' '}
                                <strong className="tabular-nums text-slate-800">
                                  {ind.baselineValue !== undefined
                                    ? `${formatNumber(ind.baselineValue)} ${ind.unit}`
                                    : '—'}
                                </strong>{' '}
                                • Meta:{' '}
                                <strong className="tabular-nums text-[#0B1F3A]">
                                  {formatNumber(ind.targetValue)} {ind.unit}
                                </strong>
                              </span>

                              {canUpdateIndicators ? (
                                <div className="flex items-center gap-1">
                                  <input
                                    type="number"
                                    step="any"
                                    aria-label={`Valor atual de ${ind.code}`}
                                    value={draftVal}
                                    onChange={(e) =>
                                      setIndicatorDraftValues((prev) => ({
                                        ...prev,
                                        [draftKey]: e.target.value,
                                      }))
                                    }
                                    placeholder="Atual"
                                    className="tabular-nums w-20 rounded-md border border-slate-300 bg-slate-50 px-2 py-0.5 text-right text-xs font-bold text-[#0B1F3A]"
                                  />
                                  <span className="text-[10px] font-semibold text-slate-500">
                                    {ind.unit}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const parsed =
                                        draftVal.trim() === ''
                                          ? undefined
                                          : Number(draftVal);
                                      if (
                                        parsed !== undefined &&
                                        Number.isNaN(parsed)
                                      ) {
                                        return;
                                      }
                                      updatePlanIndicatorValue(
                                        plan.id,
                                        ind.id,
                                        parsed
                                      );
                                      setFormMsg(
                                        `Indicador ${ind.code} atualizado para ${
                                          parsed ?? 'sem medição'
                                        } ${ind.unit}.`
                                      );
                                    }}
                                    className="rounded-md bg-[#0B1F3A] px-2 py-0.5 text-[10px] font-bold text-white hover:bg-[#102A4C] cursor-pointer"
                                  >
                                    Atualizar
                                  </button>
                                </div>
                              ) : (
                                <span className="tabular-nums font-bold text-[#0B1F3A]">
                                  Atual:{' '}
                                  {ind.currentValue !== undefined
                                    ? `${formatNumber(ind.currentValue)} ${ind.unit}`
                                    : '—'}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Actions & Vertical Links */}
                <div className="divide-y divide-slate-100 px-5 py-2">
                  {plan.assignments.map((a) => {
                    const oe = OBJECTIVE_MAP.get(a.objectiveId);
                    const ie = oe?.initiatives.find((i) => i.code === a.ieCode);
                    const ind = a.indicatorId
                      ? INDICATOR_MAP.get(a.indicatorId)
                      : undefined;
                    const execUnit = getOrgUnit(a.executorUnitId);
                    const pPlan = a.parentPlanId
                      ? planById.get(a.parentPlanId)
                      : undefined;
                    const pAsgn = pPlan?.assignments.find(
                      (pa) => pa.id === a.parentAssignmentId
                    );
                    const method = a.executionMethod || '5w2h';

                    return (
                      <div
                        key={a.id}
                        className="flex flex-col justify-between gap-2.5 py-3 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded bg-[#0B1F3A] px-1.5 py-0.5 text-[10px] font-extrabold text-[#D9B052]">
                              {a.actionCode}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.2 text-[10px] font-extrabold uppercase ${
                                method === 'okr'
                                  ? 'border-violet-200 bg-violet-50 text-violet-800'
                                  : 'border-indigo-200 bg-indigo-50 text-indigo-800'
                              }`}
                            >
                              <Target className="h-2.5 w-2.5" />
                              Execução via {method}
                            </span>
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-[#0B1F3A]">
                              {oe?.code} • {a.ieCode}
                            </span>
                            {ind ? (
                              <span className="text-[11px] font-semibold text-slate-500">
                                {ind.code}
                              </span>
                            ) : null}
                          </div>

                          <p className="text-xs font-bold text-slate-900">
                            {a.actionTitle}
                          </p>

                          {pAsgn ? (
                            <p className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-900">
                              <CornerDownRight className="h-3 w-3 shrink-0 text-sky-700" />
                              <span>
                                Interligada à Ação Setorial{' '}
                                <strong>{pAsgn.actionCode}</strong>:{' '}
                                {pAsgn.actionTitle}
                              </span>
                            </p>
                          ) : ie ? (
                            <p className="text-[11px] text-slate-500">
                              Iniciativa do PEI ({a.ieCode}): {ie.description}
                            </p>
                          ) : null}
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
                    <strong>
                      {plan.status === 'homologado'
                        ? 'Homologado por'
                        : 'Despacho DPE'}
                      :
                    </strong>{' '}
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
