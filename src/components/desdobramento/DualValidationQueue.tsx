'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useStrategicData } from '@/components/providers/StrategicDataProvider';
import { getOrgUnit, ROLE_META } from '@/lib/domain/org-hierarchy';
import { INDICATOR_MAP, OBJECTIVE_MAP } from '@/lib/domain/portaria-002-2025';

export function DualValidationQueue() {
  const {
    activeUser,
    cycleActionPlans,
    cycleEvidenceReports,
    validateEvidenceLevel1,
    homologateEvidenceLevel2,
    addPm2AuditOpinion,
  } = useStrategicData();

  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [pm2OpinionById, setPm2OpinionById] = useState<Record<string, string>>(
    {}
  );
  const [banner, setBanner] = useState<string | null>(null);

  const awaitingN1 = cycleEvidenceReports.filter(
    (e) => e.status === 'em_validacao_n1'
  );
  const awaitingN2 = cycleEvidenceReports.filter(
    (e) => e.status === 'em_homologacao_n2'
  );
  const homologated = cycleEvidenceReports.filter(
    (e) => e.status === 'homologado'
  );

  const canValidateN1 =
    activeUser.role === 'gestor_tatico' || activeUser.role === 'dpe_admin';
  const canHomologateN2 = activeUser.role === 'dpe_admin';
  const canAuditPm2 =
    activeUser.role === 'pm2_auditor' || activeUser.role === 'dpe_admin';

  return (
    <div className="space-y-6">
      {/* Flow Diagram Strip */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#0B1F3A]">
              Fluxo Ascendente (&ldquo;Volta com os Resultados&rdquo;) — Dupla Validação + Auditoria PM-2
            </h2>
            <p className="text-[11px] text-slate-500">
              Perfil ativo:{' '}
              <strong>{ROLE_META[activeUser.role].label}</strong> — alterne o
              perfil no menu lateral para simular cada nível de alçada.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
            <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-amber-900 ring-1 ring-amber-200">
              1. Nível 1 — Gestor OE ({awaitingN1.length})
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
            <span className="rounded-lg bg-sky-50 px-2.5 py-1 text-sky-900 ring-1 ring-sky-200">
              2. Nível 2 — Homologação DPE ({awaitingN2.length})
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
            <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-emerald-900 ring-1 ring-emerald-200">
              3. Mapa &amp; Indicadores Atualizados ({homologated.length})
            </span>
          </div>
        </div>
      </div>

      {banner ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
          <Sparkles className="h-4 w-4 text-emerald-600 shrink-0" />
          {banner}
        </div>
      ) : null}

      {/* STAGE 1 — VALIDAÇÃO NÍVEL 1 (GESTOR DO OE) */}
      <section className="overflow-hidden rounded-2xl border border-amber-200/90 bg-white shadow-2xs">
        <div className="flex items-center justify-between border-b border-amber-200 bg-amber-50/70 px-5 py-3.5">
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-950">
              Volta — Passo 2: Validação Nível 1 (Gestor Tático / &ldquo;Dono do OE&rdquo;)
            </h3>
            <p className="text-[11px] text-amber-900/80">
              Conferência hierárquica da entrega material antes da remessa à DPE.
            </p>
          </div>
          <span className="tabular-nums rounded-full bg-amber-200/80 px-2.5 py-0.5 text-xs font-extrabold text-amber-950">
            {awaitingN1.length} pendente(s)
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {awaitingN1.length === 0 ? (
            <p className="p-5 text-center text-xs text-slate-500">
              Nenhum Relatório de Evidências aguardando Validação Nível 1.
            </p>
          ) : (
            awaitingN1.map((ev) => {
              const oe = OBJECTIVE_MAP.get(ev.objectiveId);
              const unit = getOrgUnit(ev.unitId);
              const owner = getOrgUnit(ev.ownerUnitId);
              const ap = cycleActionPlans.find((a) => a.id === ev.actionPlanId);
              const ph = ap?.phases.find((p) => p.id === ev.phaseId);

              return (
                <div key={ev.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#0B1F3A]">
                        {ev.docCode}
                      </span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-[#0B1F3A]">
                        {oe?.code} → {ev.ieCode} → {ap?.docCode}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Executor: <strong>{unit?.code}</strong> • Gestor OE:{' '}
                        <strong>{owner?.code}</strong>
                      </span>
                    </div>
                    {ph ? (
                      <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-900 ring-1 ring-amber-200">
                        {ph.title} (Peso {ph.weightPercent}%)
                      </span>
                    ) : null}
                  </div>

                  <p className="text-xs text-slate-700">{ev.executionSummary}</p>
                  <p className="text-[11px] font-semibold text-slate-600">
                    Lastro ({ev.materialType}):{' '}
                    <span className="text-slate-900">{ev.materialReference}</span>
                  </p>

                  {canValidateN1 ? (
                    <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center">
                      <input
                        type="text"
                        value={notesById[ev.id] ?? ''}
                        onChange={(e) =>
                          setNotesById((prev) => ({
                            ...prev,
                            [ev.id]: e.target.value,
                          }))
                        }
                        placeholder="Parecer da 1ª validação (Gestor do OE)..."
                        className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 focus:bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          validateEvidenceLevel1(
                            ev.id,
                            'aprovar',
                            notesById[ev.id]
                          );
                          setBanner(
                            `${ev.docCode} validado em 1º Nível e encaminhado para Homologação Nível 2 (DPE).`
                          );
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-sky-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Validar Nível 1 → Enviar à DPE
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          validateEvidenceLevel1(
                            ev.id,
                            'devolver',
                            notesById[ev.id] ||
                              'Complementar comprovante documental.'
                          );
                          setBanner(`${ev.docCode} devolvido ao Executor.`);
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Devolver
                      </button>
                    </div>
                  ) : (
                    <p className="text-[11px] font-semibold text-amber-800">
                      Alçada de 1º Nível: alterne para <strong>Gestor Tático</strong> ou{' '}
                      <strong>DPE Admin</strong> no menu lateral para validar.
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* STAGE 2 — HOMOLOGAÇÃO NÍVEL 2 (DPE) */}
      <section className="overflow-hidden rounded-2xl border border-sky-200/90 bg-white shadow-2xs">
        <div className="flex items-center justify-between border-b border-sky-200 bg-sky-50/70 px-5 py-3.5">
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-sky-950">
              Volta — Passo 3: Homologação Metodológica Final (Nível 2 — DPE)
            </h3>
            <p className="text-[11px] text-sky-900/80">
              Ao homologar, o sistema atualiza automaticamente o avanço físico
              (Regra A), o indicador numérico verificado (Regra B) e o Mapa Estratégico.
            </p>
          </div>
          <span className="tabular-nums rounded-full bg-sky-200/80 px-2.5 py-0.5 text-xs font-extrabold text-sky-950">
            {awaitingN2.length} pendente(s)
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {awaitingN2.length === 0 ? (
            <p className="p-5 text-center text-xs text-slate-500">
              Nenhum Relatório de Evidências aguardando Homologação Final (Nível 2 — DPE).
            </p>
          ) : (
            awaitingN2.map((ev) => {
              const oe = OBJECTIVE_MAP.get(ev.objectiveId);
              const ind = ev.indicatorId
                ? INDICATOR_MAP.get(ev.indicatorId)
                : undefined;
              const ap = cycleActionPlans.find((a) => a.id === ev.actionPlanId);
              const ph = ap?.phases.find((p) => p.id === ev.phaseId);

              return (
                <div key={ev.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#0B1F3A]">
                        {ev.docCode}
                      </span>
                      <span className="rounded bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-900">
                        {oe?.code} → {ev.ieCode}
                        {ind ? ` → ${ind.code}` : ''}
                      </span>
                      {ev.numericValue !== undefined && ind ? (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800 ring-1 ring-emerald-200">
                          Atualizará {ind.code} para {ev.numericValue} {ind.unit} ({ev.period})
                        </span>
                      ) : null}
                    </div>
                    {ph ? (
                      <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-900 ring-1 ring-sky-200">
                        +{ph.weightPercent}% no 5W2H
                      </span>
                    ) : null}
                  </div>

                  <p className="text-xs text-slate-700">{ev.executionSummary}</p>
                  <p className="text-[11px] text-slate-600">
                    <strong>Lastro ({ev.materialType}):</strong> {ev.materialReference} •{' '}
                    <strong>Validado N1 por:</strong> {ev.validatedN1By}
                    {ev.validatedN1Notes ? ` ("${ev.validatedN1Notes}")` : ''}
                  </p>

                  {canHomologateN2 ? (
                    <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center">
                      <input
                        type="text"
                        value={notesById[ev.id] ?? ''}
                        onChange={(e) =>
                          setNotesById((prev) => ({
                            ...prev,
                            [ev.id]: e.target.value,
                          }))
                        }
                        placeholder="Despacho de homologação DPE (Nível 2)..."
                        className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 focus:bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          homologateEvidenceLevel2(
                            ev.id,
                            'homologar',
                            notesById[ev.id]
                          );
                          setBanner(
                            `${ev.docCode} HOMOLOGADO pela DPE! Fases 5W2H, Indicador e Mapa Estratégico atualizados automaticamente.`
                          );
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Homologar Nível 2 (Oficializar no Painel)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          homologateEvidenceLevel2(
                            ev.id,
                            'devolver',
                            notesById[ev.id] ||
                              'Inconsistência metodológica identificada pela DPE.'
                          );
                          setBanner(`${ev.docCode} devolvido pela DPE.`);
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Devolver
                      </button>
                    </div>
                  ) : (
                    <p className="text-[11px] font-semibold text-sky-800">
                      Homologação exclusiva do perfil <strong>DPE (Admin)</strong>.
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* STAGE 3 — RASTREABILIDADE BIDIRECIONAL & PARECER TÉCNICO PM-2 */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0B1F3A]">
              Auditoria de Lastro Documental (PM-2) &amp; Trilha de Rastreabilidade Bidirecional
            </h3>
            <p className="text-[11px] text-slate-500">
              Navegue da evidência homologada até o Objetivo Estratégico no Mapa
              e registre parecer técnico da PM-2.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 ring-1 ring-emerald-200">
            <Eye className="h-3 w-3" />
            {cycleEvidenceReports.length} evidência(s) rastreada(s)
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {cycleEvidenceReports.map((ev) => {
            const oe = OBJECTIVE_MAP.get(ev.objectiveId);
            const ap = cycleActionPlans.find((a) => a.id === ev.actionPlanId);
            return (
              <div key={ev.id} className="p-4 space-y-2.5">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="rounded bg-[#0B1F3A] px-2 py-0.5 font-bold text-[#D9B052]">
                    Mapa Estratégico
                  </span>
                  <ArrowRight className="h-3 w-3 text-slate-400" />
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-bold text-slate-800">
                    {oe?.code}
                  </span>
                  <ArrowRight className="h-3 w-3 text-slate-400" />
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-bold text-slate-800">
                    {ev.ieCode}
                  </span>
                  <ArrowRight className="h-3 w-3 text-slate-400" />
                  <span className="rounded bg-indigo-50 px-2 py-0.5 font-mono font-bold text-indigo-800">
                    {ap?.docCode}
                  </span>
                  <ArrowRight className="h-3 w-3 text-slate-400" />
                  <span className="rounded bg-emerald-50 px-2 py-0.5 font-mono font-bold text-emerald-800">
                    {ev.docCode}
                  </span>
                </div>

                {/* Trail entries */}
                <div className="flex flex-wrap gap-2">
                  {ev.validationTrail.map((entry, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1 text-[10px] text-slate-700"
                    >
                      <strong className="text-[#0B1F3A]">
                        {entry.step === 'submissao'
                          ? 'Submissão'
                          : entry.step === 'validacao_n1'
                          ? 'Validação N1'
                          : entry.step === 'homologacao_n2'
                          ? 'Homologação N2'
                          : entry.step === 'parecer_pm2'
                          ? 'Parecer PM-2'
                          : 'Devolução'}
                      </strong>{' '}
                      ({entry.unitName}): {entry.actorName}
                      {entry.notes ? ` — "${entry.notes}"` : ''}
                    </div>
                  ))}
                </div>

                {/* PM-2 Audit Opinion Input */}
                {canAuditPm2 ? (
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      value={pm2OpinionById[ev.id] ?? ''}
                      onChange={(e) =>
                        setPm2OpinionById((prev) => ({
                          ...prev,
                          [ev.id]: e.target.value,
                        }))
                      }
                      placeholder={
                        ev.pm2AuditOpinion
                          ? `Parecer PM-2 atual: ${ev.pm2AuditOpinion}`
                          : 'Registrar Parecer Técnico de Auditoria (PM-2)...'
                      }
                      className="flex-1 rounded-lg border border-amber-200 bg-amber-50/40 px-3 py-1.5 text-xs text-slate-900 focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!pm2OpinionById[ev.id]?.trim()) return;
                        addPm2AuditOpinion(ev.id, pm2OpinionById[ev.id]);
                        setPm2OpinionById((prev) => ({ ...prev, [ev.id]: '' }));
                        setBanner(`Parecer Técnico da PM-2 registrado em ${ev.docCode}.`);
                      }}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 cursor-pointer"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Registrar Parecer PM-2
                    </button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
