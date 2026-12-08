'use client';

import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { STATUS_META, type DashboardSummary } from '@/lib/domain/calculations';
import type { BscPerspective, EvaluationStatus } from '@/lib/domain/types';

interface DashboardChartsProps {
  summary: DashboardSummary;
  selectedPerspective: BscPerspective | 'all';
  onSelectPerspective: (p: BscPerspective | 'all') => void;
  selectedStatus: EvaluationStatus | 'all';
  onSelectStatus: (s: EvaluationStatus | 'all') => void;
}

export function DashboardCharts({
  summary,
  selectedPerspective,
  onSelectPerspective,
  selectedStatus,
  onSelectStatus,
}: DashboardChartsProps) {
  const statusData: Array<{
    key: EvaluationStatus;
    name: string;
    value: number;
    color: string;
  }> = [
    {
      key: 'achieved',
      name: STATUS_META.achieved.label,
      value: summary.achievedCount,
      color: STATUS_META.achieved.color,
    },
    {
      key: 'on_track',
      name: STATUS_META.on_track.label,
      value: summary.onTrackCount,
      color: STATUS_META.on_track.color,
    },
    {
      key: 'warning',
      name: STATUS_META.warning.label,
      value: summary.warningCount,
      color: STATUS_META.warning.color,
    },
    {
      key: 'critical',
      name: STATUS_META.critical.label,
      value: summary.criticalCount,
      color: STATUS_META.critical.color,
    },
    {
      key: 'pending',
      name: STATUS_META.pending.label,
      value: summary.pendingCount,
      color: STATUS_META.pending.color,
    },
  ];

  const nonZeroStatusData = statusData.filter((d) => d.value > 0);

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      {/* Desempenho por Perspectiva BSC */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs xl:col-span-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Desempenho por Perspectiva (BSC)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Progresso médio dos indicadores por eixo estratégico (clique para filtrar)
            </p>
          </div>
          {selectedPerspective !== 'all' ? (
            <button
              type="button"
              onClick={() => onSelectPerspective('all')}
              className="text-xs font-semibold text-sky-700 hover:underline cursor-pointer"
            >
              Limpar filtro
            </button>
          ) : null}
        </div>

        <div className="mt-4 h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={summary.perspectiveBreakdown}
              layout="vertical"
              margin={{ top: 4, right: 24, left: 4, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                horizontal={false}
                stroke="#e2e8f0"
              />
              <XAxis
                type="number"
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="shortLabel"
                width={126}
                tick={{ fontSize: 12, fill: '#334155', fontWeight: 500 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: '#f8fafc' }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const item = payload[0].payload as DashboardSummary['perspectiveBreakdown'][number];
                  return (
                    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg">
                      <p className="font-bold text-slate-900">{item.label}</p>
                      <p className="mt-1 text-slate-600">
                        Progresso médio:{' '}
                        <strong className="tabular-nums text-slate-900">
                          {item.averageProgress}%
                        </strong>
                      </p>
                      <p className="text-slate-600">
                        Metas atingidas:{' '}
                        <strong className="tabular-nums text-emerald-700">
                          {item.achievedCount}/{item.totalCount}
                        </strong>
                      </p>
                      <p className="text-slate-500">
                        {item.objectivesCount} Objetivos Estratégicos
                      </p>
                    </div>
                  );
                }}
              />
              <Bar
                dataKey="averageProgress"
                radius={[0, 8, 8, 0]}
                barSize={26}
                className="cursor-pointer"
                onClick={(barData) => {
                  const p = barData?.perspective as BscPerspective | undefined;
                  if (!p) return;
                  onSelectPerspective(selectedPerspective === p ? 'all' : p);
                }}
              >
                {summary.perspectiveBreakdown.map((entry) => {
                  const isDimmed =
                    selectedPerspective !== 'all' &&
                    selectedPerspective !== entry.perspective;
                  return (
                    <Cell
                      key={entry.perspective}
                      fill={entry.color}
                      fillOpacity={isDimmed ? 0.3 : 1}
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Distribuição de Status */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs xl:col-span-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Situação dos 35 Indicadores
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Distribuição consolidada das metas da Portaria
            </p>
          </div>
          {selectedStatus !== 'all' ? (
            <button
              type="button"
              onClick={() => onSelectStatus('all')}
              className="text-xs font-semibold text-sky-700 hover:underline cursor-pointer"
            >
              Todos
            </button>
          ) : null}
        </div>

        <div className="mt-3 grid grid-cols-1 items-center gap-3 sm:grid-cols-2">
          <div className="relative h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={nonZeroStatusData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={82}
                  paddingAngle={2.5}
                  stroke="none"
                >
                  {nonZeroStatusData.map((entry) => (
                    <Cell
                      key={entry.key}
                      fill={entry.color}
                      fillOpacity={
                        selectedStatus === 'all' || selectedStatus === entry.key
                          ? 1
                          : 0.28
                      }
                      className="cursor-pointer"
                      onClick={() =>
                        onSelectStatus(
                          selectedStatus === entry.key ? 'all' : entry.key
                        )
                      }
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number, name: string) => [
                    `${value} indicador(es)`,
                    name,
                  ]}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="tabular-nums text-2xl font-extrabold text-slate-900">
                {summary.overallProgress}%
              </span>
              <span className="text-[11px] font-medium text-slate-500">
                Índice Geral
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            {statusData.map((item) => {
              const isSelected = selectedStatus === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() =>
                    onSelectStatus(isSelected ? 'all' : item.key)
                  }
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900 text-white'
                      : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="font-medium">{item.name}</span>
                  </span>
                  <span className="tabular-nums font-bold">{item.value}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Evolução Histórica */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs xl:col-span-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Evolução no Biênio
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Índice médio consolidado por período
          </p>
        </div>

        <div className="mt-4 h-[200px] w-full">
          {summary.periodEvolution.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={summary.periodEvolution}
                margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="pmmsAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0B1F3A" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0B1F3A" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const pt = payload[0].payload as DashboardSummary['periodEvolution'][number];
                    return (
                      <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg">
                        <p className="font-bold text-slate-900">{pt.label}</p>
                        <p className="mt-1 text-slate-700">
                          Progresso médio:{' '}
                          <strong className="tabular-nums">
                            {pt.averageProgress}%
                          </strong>
                        </p>
                        <p className="text-emerald-700">
                          Metas atingidas:{' '}
                          <strong className="tabular-nums">
                            {pt.achievedCount}/{pt.measuredCount}
                          </strong>
                        </p>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="averageProgress"
                  stroke="#0B1F3A"
                  strokeWidth={2.5}
                  fill="url(#pmmsAreaGrad)"
                  dot={{ r: 4, fill: '#C89B3C', stroke: '#0B1F3A', strokeWidth: 2 }}
                  activeDot={{ r: 6 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center">
              <p className="text-xs font-semibold text-slate-600">
                Sem série histórica lançada
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Lance medições no menu Inserção Manual para acompanhar a curva
                de evolução.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
