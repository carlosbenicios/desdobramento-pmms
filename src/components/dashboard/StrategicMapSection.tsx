'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  Building2,
  Compass,
  Download,
  FileCheck2,
  GitBranch,
  Image as ImageIcon,
  Layers,
  Loader2,
  Map as MapIcon,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useStrategicData } from '@/components/providers/StrategicDataProvider';
import { STATUS_META } from '@/lib/domain/calculations';
import {
  getDescendantUnitIds,
  getOrgUnit,
  getUnitHierarchyPath,
  ROLE_META,
} from '@/lib/domain/org-hierarchy';
import {
  PEI_IDENTITY,
  PERSPECTIVE_META,
  PERSPECTIVE_ORDER,
} from '@/lib/domain/portaria-002-2025';
import type { ObjectiveEvaluation } from '@/lib/domain/types';
import { downloadOfficialPdf } from '@/lib/pdf/download-pdf';

interface StrategicMapSectionProps {
  evaluations: ObjectiveEvaluation[];
  onOpenObjectiveDrillDown: (objectiveId: string) => void;
}

export function StrategicMapSection({
  evaluations,
  onOpenObjectiveDrillDown,
}: StrategicMapSectionProps) {
  const {
    state,
    activeCycle,
    activeUser,
    activeUserUnit,
    cycleTacticalPlans,
    cycleActionPlans,
    cycleEvidenceReports,
    updateStrategicMap,
  } = useStrategicData();

  const fileRef = useRef<HTMLInputElement | null>(null);
  const [viewMode, setViewMode] = useState<'interativo' | 'imagem'>('interativo');
  const [exportingPdf, setExportingPdf] = useState(false);

  const roleMeta = ROLE_META[activeUser.role];
  const unitPath = useMemo(
    () => getUnitHierarchyPath(activeUserUnit.id),
    [activeUserUnit.id]
  );

  const visibleUnitIds = useMemo(() => {
    if (activeUser.role === 'dpe_admin' || activeUser.role === 'pm2_auditor') {
      return null; // Global
    }
    return new Set(getDescendantUnitIds(activeUserUnit.id));
  }, [activeUser.role, activeUserUnit.id]);

  const contextStats = useMemo(() => {
    const myPlans = visibleUnitIds
      ? cycleTacticalPlans.filter(
          (p) =>
            visibleUnitIds.has(p.unitId) ||
            p.assignments.some((a) => visibleUnitIds.has(a.executorUnitId))
        )
      : cycleTacticalPlans;

    const myActionPlans = visibleUnitIds
      ? cycleActionPlans.filter(
          (a) =>
            visibleUnitIds.has(a.unitId) || visibleUnitIds.has(a.ownerUnitId)
        )
      : cycleActionPlans;

    const myEvidences = visibleUnitIds
      ? cycleEvidenceReports.filter(
          (e) =>
            visibleUnitIds.has(e.unitId) || visibleUnitIds.has(e.ownerUnitId)
        )
      : cycleEvidenceReports;

    const pendingForMe =
      activeUser.role === 'dpe_admin'
        ? myPlans.filter((p) => p.status === 'aguardando_homologacao').length +
          myEvidences.filter((e) => e.status === 'em_homologacao_n2').length
        : activeUser.role === 'gestor_tatico'
        ? myActionPlans.filter((a) => a.status === 'aguardando_validacao_gestor')
            .length +
          myEvidences.filter((e) => e.status === 'em_validacao_n1').length
        : activeUser.role === 'pm2_auditor'
        ? myEvidences.filter((e) => !e.pm2AuditOpinion).length
        : myActionPlans.filter((a) => a.status === 'em_execucao').length;

    return {
      myPlansCount: myPlans.length,
      homologatedPlansCount: myPlans.filter((p) => p.status === 'homologado')
        .length,
      myActionsCount: myActionPlans.length,
      myEvidencesCount: myEvidences.length,
      homologatedEvidencesCount: myEvidences.filter(
        (e) => e.status === 'homologado'
      ).length,
      pendingForMe,
    };
  }, [
    visibleUnitIds,
    cycleTacticalPlans,
    cycleActionPlans,
    cycleEvidenceReports,
    activeUser.role,
  ]);

  const handleUploadMapImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      window.alert('Selecione uma imagem de até 3 MB (PNG, JPG ou WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateStrategicMap({
          imageDataUrl: reader.result,
          uploadedAt: new Date().toISOString(),
          uploadedBy: activeUser.rankAndName,
        });
        setViewMode('imagem');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleExportMapPdf = async () => {
    setExportingPdf(true);
    try {
      await downloadOfficialPdf({
        docKind: 'mapa_estrategico',
        docCode: `PMMS-MAPA-${activeCycle.id}`,
        docTypeLabel: 'DOCUMENTO 1 — MAPA ESTRATÉGICO INSTITUCIONAL',
        title: `Mapa Estratégico Consolidado — ${activeCycle.name}`,
        unitHeader: activeUserUnit.headerTitle,
        cycleName: activeCycle.name,
        statusLabel: 'VIGENTE — VISÃO CONSOLIDADA',
        metadata: [
          { label: 'Ciclo Estratégico', value: activeCycle.name },
          { label: 'Referência Normativa', value: activeCycle.normativeRef },
          { label: 'Emitido por', value: activeUser.rankAndName },
          { label: 'Perfil / Unidade', value: `${roleMeta.label} (${activeUserUnit.code})` },
        ],
        sections: [
          {
            heading: `Identidade Organizacional — ${PEI_IDENTITY.edition}`,
            paragraphs: [
              `Missão: ${PEI_IDENTITY.mission}`,
              `Propósito: ${PEI_IDENTITY.purpose}`,
              `Visão de Futuro: ${PEI_IDENTITY.vision}`,
              `Valores (${PEI_IDENTITY.values.length}): ${PEI_IDENTITY.values.join(' • ')}`,
            ],
          },
          ...PERSPECTIVE_ORDER.map((persp) => {
            const objs = evaluations.filter(
              (o) => o.objective.perspective === persp
            );
            return {
              heading: `Perspectiva BSC: ${PERSPECTIVE_META[persp].label}`,
              table: {
                headers: ['OE', 'Objetivo Estratégico', 'Unidade Titular', 'Progresso', 'Situação'],
                colWidths: [10, 48, 16, 12, 14],
                rows: objs.map((o) => {
                  const ownerId = state.objectiveGovernance?.[o.objective.id]?.ownerUnitId;
                  return [
                    o.objective.code,
                    o.objective.title,
                    getOrgUnit(ownerId)?.code || 'DPE',
                    `${o.averageProgress}%`,
                    STATUS_META[o.overallStatus].shortLabel,
                  ];
                }),
              },
            };
          }),
        ],
        filename: `PMMS_Doc1_Mapa_Estrategico_${activeCycle.id}.pdf`,
      });
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* BLOCO SUPERIOR UNIVERSAL: Doc 1 — Mapa Estratégico Institucional */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-[#0B1F3A] to-[#13325C] px-5 py-4 text-white sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-[#C89B3C] px-2 py-0.5 text-[10px] font-extrabold text-[#071426]">
                <MapIcon className="h-3 w-3" />
                DOC 1 — MAPA ESTRATÉGICO
              </span>
              <span className="text-[11px] text-slate-300">
                Clique em qualquer OE para abrir o Drill-Down em 5 Níveis
              </span>
            </div>
            <h2 className="mt-1 text-base font-bold tracking-tight">
              {state.strategicMap?.title || 'Mapa Estratégico Institucional — PMMS'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg bg-white/10 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setViewMode('interativo')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition cursor-pointer ${
                  viewMode === 'interativo'
                    ? 'bg-white text-[#0B1F3A]'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                <Layers className="h-3 w-3" />
                Mapa Interativo
              </button>
              <button
                type="button"
                onClick={() => setViewMode('imagem')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition cursor-pointer ${
                  viewMode === 'imagem'
                    ? 'bg-white text-[#0B1F3A]'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                <ImageIcon className="h-3 w-3" />
                Diagrama Oficial
              </button>
            </div>

            {activeUser.role === 'dpe_admin' ? (
              <>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleUploadMapImage}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/20 cursor-pointer"
                >
                  <Upload className="h-3 w-3 text-[#D9B052]" />
                  Upload Imagem
                </button>
              </>
            ) : null}

            <button
              type="button"
              disabled={exportingPdf}
              onClick={handleExportMapPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#C89B3C] px-2.5 py-1.5 text-[11px] font-bold text-[#071426] transition hover:bg-[#D9B052] disabled:opacity-60 cursor-pointer"
            >
              {exportingPdf ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Download className="h-3 w-3" />
              )}
              PDF Oficial
            </button>
          </div>
        </div>

        {viewMode === 'imagem' ? (
          <div className="p-5">
            {state.strategicMap?.imageDataUrl ? (
              <div className="space-y-2 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={state.strategicMap.imageDataUrl}
                  alt="Mapa Estratégico Institucional da PMMS"
                  className="mx-auto max-h-[460px] rounded-xl border border-slate-200 object-contain shadow-xs"
                />
                <p className="text-[11px] text-slate-500">
                  Diagrama oficial carregado por{' '}
                  <strong>{state.strategicMap.uploadedBy || 'DPE'}</strong>.
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                <ImageIcon className="mx-auto h-8 w-8 text-slate-400" />
                <p className="mt-2 text-xs font-bold text-slate-700">
                  Nenhuma imagem externa do Mapa Estratégico carregada ainda
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Com o perfil <strong>Administrador Estratégico (DPE)</strong>,
                  clique em <em>Upload Imagem</em> para anexar o diagrama oficial
                  do PEI/PMMS (PNG/JPG), ou utilize a aba{' '}
                  <strong>Mapa Interativo</strong> com botões clicáveis dos 18 OEs.
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3 p-4 sm:p-5">
            {/* Visão de Futuro — Topo do Mapa Estratégico (PEI PMMS) */}
            <div className="rounded-xl border border-[#C89B3C]/40 bg-gradient-to-r from-amber-50/90 via-white to-amber-50/60 px-4 py-3">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-md bg-[#0B1F3A] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#D9B052]">
                  <Sparkles className="h-3 w-3" />
                  Visão de Futuro
                </span>
                <p className="text-xs font-medium leading-relaxed text-slate-800">
                  {PEI_IDENTITY.vision}
                </p>
              </div>
            </div>

            {PERSPECTIVE_ORDER.map((persp) => {
              const meta = PERSPECTIVE_META[persp];
              const objs = evaluations.filter(
                (o) => o.objective.perspective === persp
              );
              if (objs.length === 0) return null;

              return (
                <div
                  key={persp}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider"
                      style={{ color: meta.accentColor }}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: meta.accentColor }}
                      />
                      {meta.label}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500">
                      {objs.length} OE(s)
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                    {objs.map((o) => {
                      const statusMeta = STATUS_META[o.overallStatus];
                      const ownerId =
                        state.objectiveGovernance?.[o.objective.id]?.ownerUnitId;
                      const ownerCode = getOrgUnit(ownerId)?.code || 'DPE';
                      return (
                        <button
                          key={o.objective.id}
                          type="button"
                          onClick={() => onOpenObjectiveDrillDown(o.objective.id)}
                          className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-2.5 text-left shadow-2xs transition hover:border-[#0B1F3A] hover:shadow-sm cursor-pointer"
                          title="Abrir Drill-Down em 5 Níveis deste OE"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="rounded bg-[#0B1F3A] px-1.5 py-0.5 text-[10px] font-extrabold text-[#D9B052]">
                                {o.objective.code}
                              </span>
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-600">
                                {ownerCode}
                              </span>
                              <span
                                className="ml-auto h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-white"
                                style={{ backgroundColor: statusMeta.color }}
                                title={statusMeta.label}
                              />
                            </div>
                            <p className="mt-1.5 line-clamp-2 text-[11px] font-semibold leading-snug text-slate-800 group-hover:text-[#0B1F3A]">
                              {o.objective.title}
                            </p>
                          </div>
                          <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-1.5 text-[10px]">
                            <span className="font-medium text-slate-500">
                              {o.achievedCount}/{o.totalCount} metas
                            </span>
                            <span className="tabular-nums font-extrabold text-[#0B1F3A]">
                              {o.averageProgress}%
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Identidade Organizacional — Base do Mapa Estratégico (Missão, Propósito e 10 Valores) */}
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5 lg:grid-cols-12">
              <div className="space-y-2 lg:col-span-5">
                <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                  <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0B1F3A]">
                    <Compass className="h-3 w-3 text-[#C89B3C]" />
                    Missão Institucional
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-700">
                    {PEI_IDENTITY.mission}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                  <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0B1F3A]">
                    <ShieldCheck className="h-3 w-3 text-[#C89B3C]" />
                    Propósito
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-700">
                    {PEI_IDENTITY.purpose}
                  </p>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-3 lg:col-span-7">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0B1F3A]">
                      <Award className="h-3.5 w-3.5 text-[#C89B3C]" />
                      Valores Institucionais ({PEI_IDENTITY.values.length})
                    </p>
                    <span className="text-[10px] font-medium text-slate-400">
                      {PEI_IDENTITY.edition}
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {PEI_IDENTITY.values.map((val) => (
                      <span
                        key={val}
                        className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-[#0B1F3A]"
                      >
                        {val}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* BLOCO INFERIOR CONTEXTUAL: Unidade Logada + Pendências de Aprovação */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${roleMeta.badgeClass}`}
              >
                <ShieldCheck className="h-3 w-3" />
                {roleMeta.label}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                <Building2 className="h-3.5 w-3.5 text-[#C89B3C]" />
                {unitPath.map((u) => u.code).join(' → ')}
              </span>
            </div>
            <p className="mt-1.5 text-xs font-bold text-slate-900">
              Ambiente Contextual: {activeUserUnit.headerTitle}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {roleMeta.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center">
              <p className="tabular-nums text-base font-extrabold text-[#0B1F3A]">
                {contextStats.homologatedPlansCount}/{contextStats.myPlansCount}
              </p>
              <p className="text-[10px] font-semibold text-slate-500">
                Planos Homolog.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center">
              <p className="tabular-nums text-base font-extrabold text-sky-700">
                {contextStats.myActionsCount}
              </p>
              <p className="text-[10px] font-semibold text-slate-500">
                5W2H / OKR
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center">
              <p className="tabular-nums text-base font-extrabold text-emerald-700">
                {contextStats.homologatedEvidencesCount}/
                {contextStats.myEvidencesCount}
              </p>
              <p className="text-[10px] font-semibold text-slate-500">
                Evid. Homolog.
              </p>
            </div>
            <Link
              href="/desdobramento"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0B1F3A] px-3.5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#102A4C]"
            >
              <GitBranch className="h-3.5 w-3.5 text-[#D9B052]" />
              Desdobramento
              {contextStats.pendingForMe > 0 ? (
                <span className="tabular-nums rounded-full bg-amber-400 px-1.5 py-0.2 text-[10px] font-extrabold text-[#071426]">
                  {contextStats.pendingForMe}
                </span>
              ) : null}
            </Link>
            <Link
              href="/relatorios"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <FileCheck2 className="h-3.5 w-3.5 text-[#0B1F3A]" />
              PDFs
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
