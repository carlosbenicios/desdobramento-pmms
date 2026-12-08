'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  BarChart3,
  ClipboardList,
  Search,
  Table2,
} from 'lucide-react';
import { useStrategicData } from '@/components/providers/StrategicDataProvider';
import { PERSPECTIVE_META } from '@/lib/domain/portaria-002-2025';
import { STATUS_META } from '@/lib/domain/calculations';
import { IndicatorEntryCard } from './IndicatorEntryCard';
import { BatchEntryTable } from './BatchEntryTable';

export function InsercaoView() {
  const searchParams = useSearchParams();
  const { objectiveEvaluations, summary, isHydrated } = useStrategicData();

  const initialOe = searchParams.get('oe') || 'OE-01';
  const highlightedInd = searchParams.get('ind') || '';

  const [mode, setMode] = useState<'guided' | 'batch'>('guided');
  const [selectedOeId, setSelectedOeId] = useState<string>(initialOe);
  const [oeSearch, setOeSearch] = useState('');

  useEffect(() => {
    const paramOe = searchParams.get('oe');
    if (paramOe) {
      setSelectedOeId(paramOe);
      setMode('guided');
    }
  }, [searchParams]);

  useEffect(() => {
    if (!highlightedInd || !isHydrated || mode !== 'guided') return;
    const el = document.getElementById(`entry-${highlightedInd}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightedInd, isHydrated, mode, selectedOeId]);

  const filteredOeList = objectiveEvaluations.filter((objEval) => {
    const q = oeSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      objEval.objective.code.toLowerCase().includes(q) ||
      objEval.objective.title.toLowerCase().includes(q) ||
      objEval.indicators.some((i) =>
        i.indicator.name.toLowerCase().includes(q)
      )
    );
  });

  const activeObjectiveEval =
    objectiveEvaluations.find((o) => o.objective.id === selectedOeId) ??
    objectiveEvaluations[0];

  if (!isHydrated) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-24 rounded-2xl bg-slate-200/70" />
        <div className="h-96 rounded-2xl bg-slate-200/70" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:p-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-[#C89B3C] px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-[#071426]">
              MENU DE INSERÇÃO MANUAL
            </span>
            <span className="tabular-nums text-xs font-semibold text-slate-500">
              {summary.measuredIndicators} de {summary.totalIndicators}{' '}
              indicadores com medição
            </span>
          </div>
          <h1 className="mt-2 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Lançamento de Indicadores e Linhas de Base
          </h1>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Registre medições periódicas manualmente. Todas as atualizações
            refletem imediatamente no Dashboard de Acompanhamento.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setMode('guided')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                mode === 'guided'
                  ? 'bg-white text-[#0B1F3A] shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5" />
              Por Objetivo (Guiado)
            </button>
            <button
              type="button"
              onClick={() => setMode('batch')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                mode === 'batch'
                  ? 'bg-white text-[#0B1F3A] shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              Em Lote (Planilha)
            </button>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <BarChart3 className="h-3.5 w-3.5 text-[#0B1F3A]" />
            Ver Dashboard
          </Link>
        </div>
      </header>

      {mode === 'batch' ? (
        <BatchEntryTable />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Rail: 18 Strategic Objectives Selector */}
          <aside className="lg:col-span-4 xl:col-span-3">
            <div className="sticky top-6 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
              <div className="border-b border-slate-100 p-3.5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Objetivos Estratégicos (18)
                </p>
                <div className="relative mt-2">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={oeSearch}
                    onChange={(e) => setOeSearch(e.target.value)}
                    placeholder="Filtrar OE ou indicador..."
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-2.5 pl-8 text-xs text-slate-800 focus:border-[#0B1F3A] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="max-h-[calc(100vh-220px)] divide-y divide-slate-100 overflow-y-auto">
                {filteredOeList.map((objEval) => {
                  const isActive =
                    objEval.objective.id === activeObjectiveEval.objective.id;
                  const statusColor =
                    STATUS_META[objEval.overallStatus].color;

                  return (
                    <button
                      key={objEval.objective.id}
                      type="button"
                      onClick={() => setSelectedOeId(objEval.objective.id)}
                      className={`flex w-full items-start gap-2.5 px-3.5 py-3 text-left transition cursor-pointer ${
                        isActive
                          ? 'bg-[#0B1F3A] text-white'
                          : 'hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <span
                        className="mt-1 h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: statusColor }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs font-extrabold ${
                              isActive ? 'text-[#D9B052]' : 'text-[#0B1F3A]'
                            }`}
                          >
                            {objEval.objective.code}
                          </span>
                          <span
                            className={`tabular-nums rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              isActive
                                ? 'bg-white/15 text-white'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {objEval.measuredCount}/{objEval.totalCount}
                          </span>
                        </div>
                        <p
                          className={`mt-0.5 line-clamp-2 text-[11px] leading-snug ${
                            isActive ? 'text-slate-200' : 'text-slate-600'
                          }`}
                        >
                          {objEval.objective.title}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Right Workspace: Selected OE Indicators */}
          <div className="space-y-5 lg:col-span-8 xl:col-span-9">
            {/* Selected OE Context Banner */}
            <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-r from-[#0B1F3A] to-[#13325C] p-5 text-white shadow-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-[#C89B3C] px-2.5 py-0.5 text-xs font-extrabold text-[#071426]">
                  {activeObjectiveEval.objective.code}
                </span>
                <span className="rounded-md bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-slate-100">
                  {
                    PERSPECTIVE_META[activeObjectiveEval.objective.perspective]
                      .label
                  }
                </span>
                <span className="tabular-nums ml-auto text-xs font-semibold text-amber-200">
                  Atingimento médio: {activeObjectiveEval.averageProgress}%
                </span>
              </div>
              <h2 className="mt-2.5 text-base font-bold leading-snug sm:text-lg">
                {activeObjectiveEval.objective.title}
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {activeObjectiveEval.objective.initiatives.map((ie) => (
                  <span
                    key={ie.code}
                    className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] text-slate-200 ring-1 ring-white/10"
                  >
                    <strong className="text-[#D9B052]">{ie.code}:</strong>{' '}
                    {ie.description}
                  </span>
                ))}
              </div>
            </div>

            {/* Indicator Entry Cards */}
            <div className="space-y-5">
              {activeObjectiveEval.indicators.map((indEval) => (
                <IndicatorEntryCard
                  key={indEval.indicator.id}
                  evaluation={indEval}
                  isHighlighted={highlightedInd === indEval.indicator.id}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
