'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDownUp,
  BarChart3,
  Building2,
  ClipboardList,
  FileBadge2,
  FileCheck2,
  ShieldCheck,
} from 'lucide-react';
import { useStrategicData } from '@/components/providers/StrategicDataProvider';
import { ROLE_META } from '@/lib/domain/org-hierarchy';
import { TacticalPlansPanel } from './TacticalPlansPanel';
import { ActionPlans5W2HPanel } from './ActionPlans5W2HPanel';
import { EvidenceReportsPanel } from './EvidenceReportsPanel';
import { DualValidationQueue } from './DualValidationQueue';
import { VerticalAlignmentPanel } from './VerticalAlignmentPanel';
import { CommandMonitoringPanel } from '@/components/comandos/CommandMonitoringPanel';

type DesdobramentoTab =
  | 'planos'
  | '5w2h'
  | 'evidencias'
  | 'validacao'
  | 'alinhamento'
  | 'comandos';

export function DesdobramentoView() {
  const {
    activeCycle,
    activeUser,
    activeUserUnit,
    cycleTacticalPlans,
    cycleActionPlans,
    cycleEvidenceReports,
    workflowStats,
    isHydrated,
  } = useStrategicData();

  const [activeTab, setActiveTab] = useState<DesdobramentoTab>('planos');
  const [preselectedPlanId, setPreselectedPlanId] = useState<
    string | undefined
  >(undefined);
  const [preselectedActionId, setPreselectedActionId] = useState<
    string | undefined
  >(undefined);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    if (
      tabParam === 'planos' ||
      tabParam === '5w2h' ||
      tabParam === 'evidencias' ||
      tabParam === 'validacao' ||
      tabParam === 'alinhamento' ||
      tabParam === 'comandos'
    ) {
      setActiveTab(tabParam);
    }
  }, []);

  if (!isHydrated) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-28 rounded-2xl bg-slate-200/70" />
        <div className="h-96 rounded-2xl bg-slate-200/70" />
      </div>
    );
  }

  const roleMeta = ROLE_META[activeUser.role];

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#0B1F3A] px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-[#D9B052]">
                DESDOBRAMENTO &ldquo;IDA E VOLTA&rdquo;
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-[#0B1F3A]">
                {activeCycle.name}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${roleMeta.badgeClass}`}
              >
                {roleMeta.label} • {activeUserUnit.code}
              </span>
            </div>
            <h1 className="mt-2 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              Planos Setoriais/Operacionais, 5W2H / OKR e Alinhamento Vertical
            </h1>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              Fluxo bidirecional completo: PEI (94 IEs) → Planos Setoriais e
              Operacionais com indicadores próprios → Execução 5W2H ou OKR →
              Evidências → Validação N1/N2.
            </p>
          </div>

          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <BarChart3 className="h-3.5 w-3.5 text-[#0B1F3A]" />
            Voltar ao Mapa
          </Link>
        </div>

        {/* 5 Tabs */}
        <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={() => setActiveTab('planos')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
              activeTab === 'planos'
                ? 'bg-[#0B1F3A] text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <FileCheck2 className="h-3.5 w-3.5" />
            Planos ({cycleTacticalPlans.length})
            {workflowStats.plansAwaitingHomologation > 0 ? (
              <span className="tabular-nums rounded-full bg-amber-400 px-1.5 py-0.2 text-[10px] font-extrabold text-[#071426]">
                {workflowStats.plansAwaitingHomologation}
              </span>
            ) : null}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('5w2h')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
              activeTab === '5w2h'
                ? 'bg-[#0B1F3A] text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <ClipboardList className="h-3.5 w-3.5" />
            Execução 5W2H / OKR ({cycleActionPlans.length})
            {workflowStats.actionPlansAwaitingGestor > 0 ? (
              <span className="tabular-nums rounded-full bg-amber-400 px-1.5 py-0.2 text-[10px] font-extrabold text-[#071426]">
                {workflowStats.actionPlansAwaitingGestor}
              </span>
            ) : null}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('evidencias')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
              activeTab === 'evidencias'
                ? 'bg-[#0B1F3A] text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <FileBadge2 className="h-3.5 w-3.5" />
            Evidências ({cycleEvidenceReports.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('validacao')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
              activeTab === 'validacao'
                ? 'bg-[#0B1F3A] text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Dupla Validação N1/N2 &amp; PM-2
            {workflowStats.evidencesAwaitingN1 +
              workflowStats.evidencesAwaitingN2 >
            0 ? (
              <span className="tabular-nums rounded-full bg-amber-400 px-1.5 py-0.2 text-[10px] font-extrabold text-[#071426]">
                {workflowStats.evidencesAwaitingN1 +
                  workflowStats.evidencesAwaitingN2}
              </span>
            ) : null}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('alinhamento')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
              activeTab === 'alinhamento'
                ? 'bg-[#0B1F3A] text-[#D9B052] shadow-xs'
                : 'bg-amber-50 text-[#0B1F3A] ring-1 ring-amber-200 hover:bg-amber-100'
            }`}
          >
            <ArrowDownUp className="h-3.5 w-3.5" />
            Alinhamento Vertical
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('comandos')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
              activeTab === 'comandos'
                ? 'bg-[#0B1F3A] text-[#D9B052] shadow-xs'
                : 'bg-sky-50 text-[#0B1F3A] ring-1 ring-sky-200 hover:bg-sky-100'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            Por Comando
          </button>
        </div>
      </header>

      {activeTab === 'planos' ? (
        <TacticalPlansPanel
          onGoToActionPlan={(planId) => {
            setPreselectedPlanId(planId);
            setActiveTab('5w2h');
          }}
        />
      ) : activeTab === '5w2h' ? (
        <ActionPlans5W2HPanel
          initialPlanId={preselectedPlanId}
          onGoToEvidence={(actionPlanId) => {
            setPreselectedActionId(actionPlanId);
            setActiveTab('evidencias');
          }}
        />
      ) : activeTab === 'evidencias' ? (
        <EvidenceReportsPanel initialActionPlanId={preselectedActionId} />
      ) : activeTab === 'validacao' ? (
        <DualValidationQueue />
      ) : activeTab === 'alinhamento' ? (
        <VerticalAlignmentPanel
          onNavigateTab={(tab) => setActiveTab(tab)}
        />
      ) : (
        <CommandMonitoringPanel embedded />
      )}
    </div>
  );
}
