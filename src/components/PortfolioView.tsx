import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { MortgageInput } from '../types/mortgage';
import {
  calculateMortgageAnalytics,
  exportMortgagesCSV,
  formatEUR,
  formatPct,
  parseMortgagesCSV,
} from '../utils/mortgageMath';

interface PortfolioViewProps {
  mortgages: MortgageInput[];
  activeId: string;
  onActivate: (id: string) => void;
  onSelect: (id: string) => void;
  onCreateNew: () => void;
  onRename: (id: string, newName: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onRestorePresets: () => void;
  onImportMortgages: (imported: MortgageInput[]) => void;
}

export const PortfolioView: React.FC<PortfolioViewProps> = ({
  mortgages,
  activeId,
  onActivate,
  onSelect,
  onCreateNew,
  onRename,
  onDuplicate,
  onDelete,
  onRestorePresets,
  onImportMortgages,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [importFeedback, setImportFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleTriggerImport = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const { mortgages: parsed, errors } = parseMortgagesCSV(text);
      if (parsed.length === 0) {
        setImportFeedback({
          type: 'error',
          message:
            errors[0] || 'Nessun mutuo valido trovato nel file CSV selezionato.',
        });
        return;
      }
      onImportMortgages(parsed);
      const countLabel =
        parsed.length === 1
          ? '1 mutuo importato'
          : `${parsed.length} mutui importati`;
      const warnSuffix =
        errors.length > 0 ? ` (${errors.length} righe ignorate)` : '';
      setImportFeedback({
        type: 'success',
        message: `${countLabel} da "${file.name}"${warnSuffix}.`,
      });
    } catch {
      setImportFeedback({
        type: 'error',
        message: 'Impossibile leggere il file CSV selezionato.',
      });
    }
  };
  const totals = mortgages.reduce(
    (acc, m) => {
      const a = calculateMortgageAnalytics(m);
      return {
        totalLoan: acc.totalLoan + m.loanAmount,
        totalMonthly: acc.totalMonthly + a.firstInstallment,
        totalInterest: acc.totalInterest + a.totalInterest,
      };
    },
    { totalLoan: 0, totalMonthly: 0, totalInterest: 0 }
  );

  return (
    <div className="flex flex-col gap-6">
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={handleFileChange}
        aria-label="Seleziona file CSV mutui da importare"
      />

      <div className="pb-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Portafoglio Mutui e Scenari
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Gestisci preventivi bancari, mutui attivi ed esporta o importa configurazioni in formato CSV
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleTriggerImport}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            Importa CSV
          </button>
          <button
            type="button"
            onClick={() => exportMortgagesCSV(mortgages)}
            disabled={mortgages.length === 0}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Esporta CSV
          </button>
          <button
            type="button"
            onClick={onRestorePresets}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Ripristina Esempi
          </button>
          <button
            type="button"
            onClick={onCreateNew}
            className="px-3.5 py-2 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Nuova Simulazione
          </button>
        </div>
      </div>

      {importFeedback && (
        <div
          className={`px-4 py-3 rounded-lg border flex items-center justify-between gap-3 text-xs ${
            importFeedback.type === 'success'
              ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300'
              : 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/70 text-rose-800 dark:text-rose-300'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {importFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span className="truncate font-medium">{importFeedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setImportFeedback(null)}
            className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
            aria-label="Chiudi avviso"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {mortgages.length === 0 ? (
        <div className="p-12 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center flex flex-col items-center gap-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Nessun mutuo presente nel portafoglio
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
            Crea una nuova simulazione per analizzare rata, TAEG, piano di ammortamento ed estinzione anticipata, importa un file CSV o carica gli esempi predefiniti.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
            <button
              type="button"
              onClick={onCreateNew}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors cursor-pointer"
            >
              Crea Primo Mutuo
            </button>
            <button
              type="button"
              onClick={handleTriggerImport}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Importa da CSV
            </button>
            <button
              type="button"
              onClick={onRestorePresets}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Carica Esempi
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Aggregate Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
              <span className="text-xs text-slate-500 dark:text-slate-400 block">
                Esposizione Totale Scenari ({mortgages.length})
              </span>
              <span className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums mt-1 block">
                {formatEUR(totals.totalLoan)}
              </span>
            </div>
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
              <span className="text-xs text-slate-500 dark:text-slate-400 block">
                Somma Rate Iniziali
              </span>
              <span className="font-mono text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mt-1 block">
                {formatEUR(totals.totalMonthly, 2)}/mese
              </span>
            </div>
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
              <span className="text-xs text-slate-500 dark:text-slate-400 block">
                Interessi Aggregati Stimati
              </span>
              <span className="font-mono text-xl font-bold text-amber-600 dark:text-amber-400 tabular-nums mt-1 block">
                {formatEUR(totals.totalInterest)}
              </span>
            </div>
          </div>

          {/* Portfolio Cards List */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {mortgages.map((m) => {
              const a = calculateMortgageAnalytics(m);
              const isActive = m.id === activeId;
              const isEditing = editingId === m.id;
              const isConfirmingDelete = confirmDeleteId === m.id;
              return (
                <div
                  key={m.id}
                  onClick={() => onActivate(m.id)}
                  className={`p-5 rounded-xl border transition-colors flex flex-col justify-between gap-4 cursor-pointer ${
                    isActive
                      ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-500/60 dark:border-emerald-500/50'
                      : 'bg-white dark:bg-slate-900/70 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="truncate">
                        {m.bankName} · {m.rateType} · {m.durationYears}a
                      </span>
                      {isActive && (
                        <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                          Attivo
                        </span>
                      )}
                    </div>
                    {isEditing ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          onRename(m.id, draftName);
                          setEditingId(null);
                        }}
                        className="mt-1.5 flex items-center gap-1.5"
                      >
                        <input
                          type="text"
                          autoFocus
                          value={draftName}
                          onChange={(e) => setDraftName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                              setEditingId(null);
                            }
                          }}
                          aria-label="Rinomina mutuo"
                          className="flex-1 min-w-0 px-2.5 py-1 text-sm font-semibold rounded-lg border border-emerald-500 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none"
                        />
                        <button
                          type="submit"
                          title="Salva nome"
                          aria-label="Salva nome"
                          className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer shrink-0"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          title="Annulla"
                          aria-label="Annulla"
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    ) : (
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <h3 className="text-base font-semibold text-slate-900 dark:text-white truncate">
                          {m.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteId(null);
                            setEditingId(m.id);
                            setDraftName(m.name);
                          }}
                          title="Rinomina scenario"
                          aria-label={`Rinomina ${m.name}`}
                          className="p-1 rounded text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block">
                          Capitale
                        </span>
                        <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                          {formatEUR(m.loanAmount)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block">
                          Rata Mensile
                        </span>
                        <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {formatEUR(a.firstInstallment, 2)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block">
                          TAN / TAEG
                        </span>
                        <span className="font-mono font-medium text-slate-800 dark:text-slate-200 tabular-nums">
                          {formatPct(m.tan)} / {formatPct(a.taeg)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block">
                          LTV / DTI
                        </span>
                        <span className="font-mono font-medium text-slate-800 dark:text-slate-200 tabular-nums">
                          {formatPct(a.ltv, 0)} / {formatPct(a.dtiRatio, 1)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    {isConfirmingDelete ? (
                      <div className="w-full flex items-center justify-between gap-2 text-xs">
                        <span className="text-rose-600 dark:text-rose-400 font-medium">
                          Eliminare questo mutuo?
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onDelete(m.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-500 text-white font-medium cursor-pointer whitespace-nowrap"
                          >
                            Conferma
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                          >
                            Annulla
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onSelect(m.id)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                            isActive
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-900 dark:bg-slate-800 text-white hover:bg-slate-800 dark:hover:bg-slate-700'
                          }`}
                        >
                          {isActive ? 'Apri Panoramica' : 'Analizza Mutuo'}
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              exportMortgagesCSV(
                                [m],
                                `${m.name.toLowerCase().replace(/[^a-z0-9]+/gi, '_')}_mutuo.csv`
                              )
                            }
                            title="Esporta mutuo CSV"
                            aria-label={`Esporta ${m.name} in CSV`}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              setEditingId(m.id);
                              setDraftName(m.name);
                            }}
                            title="Rinomina scenario"
                            aria-label={`Rinomina ${m.name}`}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicate(m.id)}
                            title="Duplica scenario"
                            aria-label={`Duplica ${m.name}`}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setConfirmDeleteId(m.id);
                            }}
                            title="Elimina scenario"
                            aria-label={`Elimina ${m.name}`}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
