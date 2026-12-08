'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  BookOpen,
  ClipboardEdit,
  Database,
  Menu,
  RotateCcw,
  Shield,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useStrategicData } from '@/components/providers/StrategicDataProvider';
import { PORTARIA_METADATA } from '@/lib/domain/portaria-002-2025';

const NAV_ITEMS = [
  {
    href: '/',
    label: 'Dashboard',
    subtitle: 'Acompanhamento',
    icon: BarChart3,
    badgeKey: 'progress' as const,
  },
  {
    href: '/insercao',
    label: 'Inserção Manual',
    subtitle: 'Lançar Indicadores',
    icon: ClipboardEdit,
    badgeKey: 'measured' as const,
  },
  {
    href: '/fontes',
    label: 'Portaria e Fontes',
    subtitle: 'Catálogo e Bases',
    icon: BookOpen,
    badgeKey: 'sources' as const,
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { state, summary, resetToEmpty, loadDemoData, isHydrated } =
    useStrategicData();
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

  const renderBadge = (key: 'progress' | 'measured' | 'sources') => {
    if (!isHydrated) return null;
    if (key === 'progress') {
      return (
        <span className="tabular-nums rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
          {summary.overallProgress}%
        </span>
      );
    }
    if (key === 'measured') {
      return (
        <span className="tabular-nums rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-slate-200">
          {summary.measuredIndicators}/{summary.totalIndicators}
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
      {/* Institutional Brand */}
      <div className="border-b border-white/10 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#C89B3C] to-[#9E7625] shadow-sm ring-1 ring-amber-300/30">
            <Shield className="h-5 w-5 text-[#071426]" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D9B052]">
              PMMS • Governança
            </p>
            <h1 className="truncate text-sm font-bold tracking-tight text-white">
              DDE 2026–2027
            </h1>
          </div>
        </div>
        <p className="mt-3 rounded-lg bg-white/[0.05] px-2.5 py-1.5 text-[11px] leading-snug text-slate-300 ring-1 ring-white/10">
          Portaria Normativa Nº 002/GABCMTG/2025
        </p>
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
              className={`group flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-all ${
                isActive
                  ? 'bg-white/15 text-white shadow-sm ring-1 ring-white/15'
                  : 'text-slate-300 hover:bg-white/[0.07] hover:text-white'
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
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
                  <div className="truncate text-sm font-semibold leading-tight">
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
            Persistência local ativa. Arquitetura pronta para integração com
            bases institucionais (SIGO, COPOM, SGP, DOF).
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
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[272px] shadow-xl lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-[#0B1F3A] px-4 py-3 text-white lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#C89B3C]">
            <Shield className="h-4 w-4 text-[#071426]" />
          </div>
          <div>
            <p className="text-xs font-bold leading-tight">PMMS • DDE 2026–2027</p>
            <p className="text-[10px] text-slate-300">Portaria 002/GABCMTG/2025</p>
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
          <div className="fixed inset-y-0 left-0 z-50 w-[272px] shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      ) : null}

      {/* Main Content */}
      <div className="lg:pl-[272px]">
        {isHydrated && state.isDemoData ? (
          <div className="border-b border-amber-200 bg-amber-50/95 px-4 py-2.5 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  <strong>Modo Demonstração:</strong> exibindo dados simulados
                  (1º ao 3º Tri/2026) para validação visual. Ao iniciar o uso
                  real, limpe a base ou edite qualquer indicador no menu{' '}
                  <strong>Inserção Manual</strong>.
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
