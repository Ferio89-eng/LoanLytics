/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Briefcase,
  Check,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  SlidersHorizontal,
  Sun,
  Table2,
  Trash2,
  TrendingDown,
  X,
} from 'lucide-react';
import { AmortizationLedgerView } from './components/AmortizationLedgerView';
import { OverviewView } from './components/OverviewView';
import { PortfolioView } from './components/PortfolioView';
import { PrepaymentSurrogaView } from './components/PrepaymentSurrogaView';
import { SimulatorView } from './components/SimulatorView';
import { createBlankMortgage, PRESET_MORTGAGES } from './data/presets';
import type { MortgageInput } from './types/mortgage';
import { calculateMortgageAnalytics, formatEUR, formatPct } from './utils/mortgageMath';

type NavTab = 'overview' | 'simulator' | 'prepayment' | 'ledger' | 'portfolio';

const STORAGE_KEY = 'mutuopro_mortgages_v1';
const ACTIVE_ID_KEY = 'mutuopro_active_id_v1';
const THEME_KEY = 'mutuopro_theme_v1';
const SIDEBAR_KEY = 'mutuopro_sidebar_v1';

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof BarChart3 }[] = [
  { id: 'overview', label: 'Panoramica', icon: BarChart3 },
  { id: 'simulator', label: 'Parametri', icon: SlidersHorizontal },
  { id: 'prepayment', label: 'Surroga', icon: TrendingDown },
  { id: 'ledger', label: 'Piano Ammortamento', icon: Table2 },
  { id: 'portfolio', label: 'Portafoglio Mutui', icon: Briefcase },
];

export default function App() {
  const [mortgages, setMortgages] = useState<MortgageInput[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return PRESET_MORTGAGES;
  });

  const [activeId, setActiveId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(ACTIVE_ID_KEY);
      if (saved) return saved;
    } catch {
      // Ignore
    }
    return PRESET_MORTGAGES[0].id;
  });

  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(SIDEBAR_KEY);
      if (saved === 'false') return false;
    } catch {
      // Ignore
    }
    return true;
  });
  const [sidebarEditingId, setSidebarEditingId] = useState<string | null>(null);
  const [sidebarDraftName, setSidebarDraftName] = useState('');
  const [sidebarConfirmDeleteId, setSidebarConfirmDeleteId] = useState<string | null>(null);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'light') return false;
      if (saved === 'dark') return true;
    } catch {
      // Ignore
    }
    return true;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(mortgages));
    } catch {
      // Ignore
    }
  }, [mortgages]);

  useEffect(() => {
    try {
      localStorage.setItem(ACTIVE_ID_KEY, activeId);
    } catch {
      // Ignore
    }
  }, [activeId]);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_KEY, String(desktopSidebarOpen));
    } catch {
      // Ignore
    }
  }, [desktopSidebarOpen]);

  const activeMortgage = useMemo(() => {
    return mortgages.find((m) => m.id === activeId) ?? mortgages[0] ?? null;
  }, [mortgages, activeId]);

  const activeAnalytics = useMemo(() => {
    if (!activeMortgage) return null;
    return calculateMortgageAnalytics(activeMortgage);
  }, [activeMortgage]);

  const handleUpdateActive = (updated: MortgageInput) => {
    setMortgages((prev) =>
      prev.map((m) => (m.id === updated.id ? updated : m))
    );
  };

  const handleCreateNew = () => {
    const created = createBlankMortgage(mortgages.length + 1);
    setMortgages((prev) => [created, ...prev]);
    setActiveId(created.id);
    setActiveTab('simulator');
    setMobileMenuOpen(false);
  };

  const handleDuplicate = (id: string) => {
    const target = mortgages.find((m) => m.id === id);
    if (!target) return;
    const copy: MortgageInput = {
      ...target,
      id: `mutuo-${Date.now()}`,
      name: `${target.name} (Copia)`,
      lumpSumPayments: target.lumpSumPayments.map((lp) => ({ ...lp })),
    };
    setMortgages((prev) => [copy, ...prev]);
    setActiveId(copy.id);
  };

  const handleRename = (id: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setMortgages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, name: trimmed } : m))
    );
  };

  const handleDelete = (id: string) => {
    setMortgages((prev) => {
      const next = prev.filter((m) => m.id !== id);
      if (activeId === id) {
        setActiveId(next[0]?.id ?? '');
      }
      return next;
    });
    if (sidebarConfirmDeleteId === id) {
      setSidebarConfirmDeleteId(null);
    }
    if (sidebarEditingId === id) {
      setSidebarEditingId(null);
    }
  };

  const handleRestorePresets = () => {
    setMortgages(PRESET_MORTGAGES);
    setActiveId(PRESET_MORTGAGES[0].id);
    setActiveTab('overview');
  };

  const handleImportMortgages = (imported: MortgageInput[]) => {
    if (imported.length === 0) return;
    setMortgages((prev) => [...imported, ...prev]);
    setActiveId(imported[0].id);
  };

  const selectAndOpenOverview = (id: string) => {
    setActiveId(id);
    setActiveTab('overview');
    setMobileMenuOpen(false);
  };

  const activeNavLabel =
    NAV_ITEMS.find((item) => item.id === activeTab)?.label ?? 'Panoramica';

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between py-5 px-4">
      <div className="flex flex-col gap-6">
        {/* Brand Wordmark */}
        <div className="px-2 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setActiveTab('overview');
              setMobileMenuOpen(false);
            }}
            className="text-[20px] font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            LoanLytics
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
            aria-label="Chiudi menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex flex-col gap-1" aria-label="Navigazione principale">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isCurrent = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer text-left ${
                  isCurrent
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Quick Mortgage Switcher */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="px-2 mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Mutui in Analisi
            </span>
            <span className="font-mono text-[11px] text-slate-400 tabular-nums">
              {mortgages.length}
            </span>
          </div>
          <div className="flex flex-col gap-1 max-h-64 overflow-y-auto">
            {mortgages.map((m) => {
              const isSelected = activeMortgage?.id === m.id;
              const isEditing = sidebarEditingId === m.id;
              const isConfirmingDelete = sidebarConfirmDeleteId === m.id;

              if (isEditing) {
                return (
                  <form
                    key={m.id}
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleRename(m.id, sidebarDraftName);
                      setSidebarEditingId(null);
                    }}
                    className="px-2 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center gap-1"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={sidebarDraftName}
                      onChange={(e) => setSidebarDraftName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          setSidebarEditingId(null);
                        }
                      }}
                      aria-label="Nuovo nome mutuo"
                      className="flex-1 min-w-0 px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                    <button
                      type="submit"
                      title="Salva nome"
                      aria-label="Salva nome"
                      className="p-1 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 rounded cursor-pointer shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSidebarEditingId(null)}
                      title="Annulla"
                      aria-label="Annulla"
                      className="p-1 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white rounded cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </form>
                );
              }

              if (isConfirmingDelete) {
                return (
                  <div
                    key={m.id}
                    className="px-2.5 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-rose-700 dark:text-rose-300 font-medium truncate">
                      Eliminare?
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDelete(m.id)}
                        className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-medium cursor-pointer"
                      >
                        Elimina
                      </button>
                      <button
                        type="button"
                        onClick={() => setSidebarConfirmDeleteId(null)}
                        className="px-1.5 py-0.5 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 text-[11px] cursor-pointer"
                      >
                        No
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={m.id}
                  className={`group flex items-center justify-between gap-1 px-2.5 py-2 rounded-lg transition-colors ${
                    isSelected
                      ? 'bg-slate-100 dark:bg-slate-800/90 text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveId(m.id);
                      setMobileMenuOpen(false);
                    }}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <div className="text-xs font-medium truncate">{m.name}</div>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums mt-0.5 truncate">
                      {formatEUR(m.loanAmount)} · {formatPct(m.tan)} · {m.durationYears}a
                    </div>
                  </button>

                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSidebarConfirmDeleteId(null);
                        setSidebarEditingId(m.id);
                        setSidebarDraftName(m.name);
                      }}
                      title="Rinomina mutuo"
                      aria-label={`Rinomina ${m.name}`}
                      className="p-1 rounded text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSidebarEditingId(null);
                        setSidebarConfirmDeleteId(m.id);
                      }}
                      title="Elimina mutuo"
                      aria-label={`Elimina ${m.name}`}
                      className="p-1 rounded text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Quiet Utility */}
      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 px-2">
        <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-relaxed">
          Calcoli TAEG IRR conformi alle direttive europee sui mutui immobiliari. Dati salvati nel browser.
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      {desktopSidebarOpen && (
        <aside className="hidden lg:block w-[264px] shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E131D] sticky top-0 h-screen">
          {sidebarContent}
        </aside>
      )}

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full bg-white dark:bg-[#0E131D] border-r border-slate-200 dark:border-slate-800 z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (Contextual Breadcrumb + 2 clean controls max) */}
        <header className="sticky top-0 z-20 h-14 px-4 sm:px-6 lg:px-8 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0B0F17]/95 backdrop-blur-xs flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer shrink-0"
              aria-label="Apri menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setDesktopSidebarOpen((prev) => !prev)}
              className="hidden lg:inline-flex p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              title={
                desktopSidebarOpen
                  ? 'Nascondi menù laterale'
                  : 'Mostra menù laterale'
              }
              aria-label={
                desktopSidebarOpen
                  ? 'Nascondi menù laterale'
                  : 'Mostra menù laterale'
              }
            >
              {desktopSidebarOpen ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" />
              )}
            </button>

            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 truncate">
              <span className="font-medium text-slate-700 dark:text-slate-300 shrink-0">
                {activeNavLabel}
              </span>
              {activeMortgage && activeTab !== 'portfolio' && (
                <>
                  <span aria-hidden="true">/</span>
                  <span className="truncate text-slate-900 dark:text-slate-100 font-medium">
                    {activeMortgage.name}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              aria-label={isDark ? 'Passa a tema chiaro' : 'Passa a tema scuro'}
              title={isDark ? 'Tema chiaro' : 'Tema scuro'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleCreateNew}
              className="px-3.5 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Nuovo Mutuo
            </button>
          </div>
        </header>

        {/* Viewport Container */}
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {activeTab === 'portfolio' || !activeMortgage || !activeAnalytics ? (
            <PortfolioView
              mortgages={mortgages}
              activeId={activeMortgage?.id ?? ''}
              onActivate={(id) => setActiveId(id)}
              onSelect={selectAndOpenOverview}
              onCreateNew={handleCreateNew}
              onRename={handleRename}
              onDuplicate={handleDuplicate}
              onDelete={handleDelete}
              onRestorePresets={handleRestorePresets}
              onImportMortgages={handleImportMortgages}
            />
          ) : activeTab === 'overview' ? (
            <OverviewView
              mortgage={activeMortgage}
              analytics={activeAnalytics}
              onNavigate={setActiveTab}
              onRename={(newName) => handleRename(activeMortgage.id, newName)}
              onDelete={() => handleDelete(activeMortgage.id)}
            />
          ) : activeTab === 'simulator' ? (
            <SimulatorView
              mortgage={activeMortgage}
              allMortgages={mortgages}
              onChange={handleUpdateActive}
              onSelectMortgage={(id) => setActiveId(id)}
              onBackToOverview={() => setActiveTab('overview')}
            />
          ) : activeTab === 'prepayment' ? (
            <PrepaymentSurrogaView
              mortgage={activeMortgage}
              analytics={activeAnalytics}
              onChange={handleUpdateActive}
              onBackToOverview={() => setActiveTab('overview')}
            />
          ) : (
            <AmortizationLedgerView
              mortgage={activeMortgage}
              analytics={activeAnalytics}
              onBackToOverview={() => setActiveTab('overview')}
            />
          )}
        </main>
      </div>
    </div>
  );
}
