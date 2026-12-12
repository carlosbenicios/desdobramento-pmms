'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  BookOpen,
  Building2,
  ClipboardEdit,
  Database,
  FileText,
  GitBranch,
  Menu,
  RotateCcw,
  Sparkles,
  Trash2,
  UserCircle2,
  X,
} from 'lucide-react';
import { useStrategicData } from '@/components/providers/StrategicDataProvider';
import { ROLE_META, SIMULATED_USERS } from '@/lib/domain/org-hierarchy';
import { PORTARIA_METADATA } from '@/lib/domain/portaria-002-2025';

const NAV_ITEMS = [
  {
    href: '/',
    label: 'Dashboard',
    subtitle: 'Mapa e Painel',
    icon: BarChart3,
    badgeKey: 'progress' as const,
  },
  {
    href: '/comandos',
    label: 'Por Comando',
    subtitle: 'Comandos e OPMs',
    icon: Building2,
    badgeKey: 'commands' as const,
  },
  {
    href: '/desdobramento',
    label: 'Desdobramento',
    subtitle: 'Planos, 5W2H e Evid.',
    icon: GitBranch,
    badgeKey: 'workflow' as const,
  },
  {
    href: '/insercao',
    label: 'Inserção de Dados',
    subtitle: 'Lançar Indicadores',
    icon: ClipboardEdit,
    badgeKey: 'measured' as const,
  },
  {
    href: '/relatorios',
    label: 'Relatórios',
    subtitle: 'Parciais e PDF',
    icon: FileText,
    badgeKey: 'reports' as const,
  },
  {
    href: '/fontes',
    label: 'Fontes',
    subtitle: 'Fichas PDCL e Bases',
    icon: BookOpen,
    badgeKey: 'sources' as const,
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    state,
    activeCycle,
    activeUser,
    summary,
    verificationStats,
    workflowStats,
    setActiveCycle,
    setActiveUser,
    resetToEmpty,
    loadDemoData,
    isHydrated,
  } = useStrategicData();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleConfirmClear = () => {
    if (
      window.confirm(
        'Deseja limpar todos os lançamentos e iniciar uma base em branco para inserção real?'
      )
    ) {
      resetToEmpty();
    }
  };

  const renderBadge = (
    key: 'progress' | 'commands' | 'workflow' | 'measured' | 'reports' | 'sources'
  ) => {
    if (!isHydrated) return null;
    if (key === 'progress') {
      return (
        <span className="tabular-nums shrink-0 whitespace-nowrap rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
          {summary.overallProgress}%
        </span>
      );
    }
    if (key === 'commands') {
      return (
        <span className="shrink-0 whitespace-nowrap rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-medium text-slate-300">
          13 GC
        </span>
      );
    }
    if (key === 'workflow') {
      return workflowStats.totalPendingActions > 0 ? (
        <span
          className="tabular-nums shrink-0 whitespace-nowrap rounded-md bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-200"
          title="Pendências de aprovação/homologação no fluxo Ida e Volta"
        >
          {workflowStats.totalPendingActions} pend.
        </span>
      ) : (
        <span className="shrink-0 whitespace-nowrap rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-medium text-slate-300">
          5W2H
        </span>
      );
    }
    if (key === 'measured') {
      return (
        <span
          className="tabular-nums shrink-0 whitespace-nowrap rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-slate-200"
          title={
            verificationStats.pendingCount > 0
              ? `${verificationStats.pendingCount} medição(ões) aguardando verificação PM-2/DPE`
              : undefined
          }
        >
          {summary.measuredIndicators}/{summary.totalIndicators}
        </span>
      );
    }
    if (key === 'reports') {
      return (
        <span className="shrink-0 whitespace-nowrap rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-medium text-slate-300">
          PDF
        </span>
      );
    }
    return (
      <span className="shrink-0 whitespace-nowrap rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-medium text-slate-300">
        18 OEs
      </span>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0B1F3A] text-white">
      {/* Institutional Brand & Cycle Switcher */}
      <div className="border-b border-white/10 px-5 py-4 space-y-3">
        <div className="flex items-center gap-3.5">
          <Image
            src="/brasao-pmms.png"
            alt="Brasão da Polícia Militar de Mato Grosso do Sul"
            width={48}
            height={56}
            priority
            className="h-12 w-auto shrink-0 object-contain drop-shadow-sm"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#D9B052]">
              PMMS
            </p>
            <select
              aria-label="Selecionar ciclo estratégico"
              value={activeCycle.id}
              onChange={(e) => setActiveCycle(e.target.value)}
              className="mt-1 w-full cursor-pointer truncate rounded-lg border border-white/15 bg-white/10 px-2 py-1 text-xs font-bold text-white transition hover:bg-white/15 focus:border-[#D9B052] focus:outline-none"
            >
              {state.cycles.map((cycle) => (
                <option
                  key={cycle.id}
                  value={cycle.id}
                  className="bg-[#0B1F3A] text-white"
                >
                  {cycle.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* PoC RBAC Role & Unit Switcher */}
        <div className="rounded-xl bg-white/[0.06] px-2.5 py-2 ring-1 ring-white/10">
          <div className="flex items-center justify-between gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
            <span className="inline-flex items-center gap-1">
              <UserCircle2 className="h-3 w-3 text-[#D9B052]" />
              Perfil PoC
            </span>
            <span className="truncate text-[#D9B052]">
              {ROLE_META[activeUser.role].shortLabel}
            </span>
          </div>
          <select
            aria-label="Selecionar perfil e unidade PoC"
            value={activeUser.id}
            onChange={(e) => setActiveUser(e.target.value)}
            className="mt-1 w-full cursor-pointer truncate rounded-md border border-white/15 bg-[#071426]/80 px-2 py-1 text-[11px] font-semibold text-white focus:border-[#D9B052] focus:outline-none"
          >
            {SIMULATED_USERS.map((u) => (
              <option
                key={u.id}
                value={u.id}
                className="bg-[#0B1F3A] text-white"
              >
                {u.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1.5 px-3 py-4" aria-label="Menu principal">
        <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
          Menus do Sistema
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className={`group flex items-center justify-between gap-2 rounded-xl px-2.5 py-2.5 transition-all ${
                isActive
                  ? 'bg-white/15 text-white shadow-sm ring-1 ring-white/15'
                  : 'text-slate-300 hover:bg-white/[0.07] hover:text-white'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                    isActive
                      ? 'bg-[#C89B3C] text-[#071426]'
                      : 'bg-white/[0.07] text-slate-300 group-hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-semibold leading-tight">
                    {item.label}
                  </div>
                  <div className="truncate text-[11px] text-slate-400 group-hover:text-slate-300">
                    {item.subtitle}
                  </div>
                </div>
              </div>
              {renderBadge(item.badgeKey)}
            </Link>
          );
        })}
      </nav>

      {/* Data Mode & Controls */}
      <div className="border-t border-white/10 p-4">
        <div className="rounded-xl bg-white/[0.06] p-3 ring-1 ring-white/10">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-200">
              <Database className="h-3.5 w-3.5 text-[#D9B052]" />
              Modo de Operação
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                state.isDemoData
                  ? 'bg-amber-400/20 text-amber-200'
                  : 'bg-emerald-400/20 text-emerald-200'
              }`}
            >
              {state.isDemoData ? 'Demonstração' : 'Base Manual'}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
            Persistência local ativa. Arquitetura pronta para integração futura
            com bases de dados.
          </p>
          <div className="mt-3 flex gap-2">
            {state.isDemoData ? (
              <button
                type="button"
                onClick={handleConfirmClear}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#C89B3C] px-2.5 py-1.5 text-[11px] font-semibold text-[#071426] transition hover:bg-[#D9B052] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Iniciar Base Real
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={loadDemoData}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 transition hover:bg-white/15 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  Simulação
                </button>
                <button
                  type="button"
                  onClick={handleConfirmClear}
                  className="flex items-center justify-center gap-1 rounded-lg bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition hover:bg-red-500/20 hover:text-red-200 cursor-pointer"
                  title="Zerar medições"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        </div>
        <p className="mt-3 text-center text-[10px] text-slate-500">
          {PORTARIA_METADATA.publication}
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f3f5f9]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[288px] shadow-xl lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-[#0B1F3A] px-4 py-3 text-white lg:hidden">
        <div className="flex items-center gap-2.5">
          <Image
            src="/brasao-pmms.png"
            alt="Brasão da PMMS"
            width={32}
            height={38}
            priority
            className="h-9 w-auto shrink-0 object-contain"
          />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D9B052] leading-tight">
              PMMS
            </p>
            <p className="text-xs font-bold leading-tight text-white">
              {activeCycle.name}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="rounded-lg bg-white/10 p-2 text-white hover:bg-white/20"
          aria-label="Abrir menu"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 z-50 w-[288px] shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      ) : null}

      {/* Main Content */}
      <div className="lg:pl-[288px]">
        {isHydrated && state.isDemoData ? (
          <div className="border-b border-amber-200 bg-amber-50/95 px-4 py-2.5 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  <strong>Modo Demonstração:</strong> exibindo dados simulados
                  (1º ao 3º Tri/2026) para validação visual. Ao iniciar o uso
                  real, limpe a base ou edite qualquer indicador no menu{' '}
                  <strong>Inserção de Dados</strong>.
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href="/insercao"
                  className="rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 shadow-2xs ring-1 ring-amber-300 transition hover:bg-amber-100"
                >
                  Ir para Inserção
                </Link>
                <button
                  type="button"
                  onClick={handleConfirmClear}
                  className="rounded-md bg-amber-900 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-amber-800 cursor-pointer"
                >
                  Limpar para Base Real
                </button>
              </div>
            </div>
          </div>
        ) : null}

        <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
