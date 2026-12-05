import type {
  AmortizationRow,
  AnnualSummaryRow,
  MortgageAnalytics,
  MortgageInput,
  StressTestPoint,
  SurrogaAnalysis,
  SurrogaOfferInput,
} from '../types/mortgage';

const ITALIAN_MONTHS = [
  'Gen',
  'Feb',
  'Mar',
  'Apr',
  'Mag',
  'Giu',
  'Lug',
  'Ago',
  'Set',
  'Ott',
  'Nov',
  'Dic',
];

export function formatEUR(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '€ 0';
  return new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatPct(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '0,00%';
  return `${value.toLocaleString('it-IT', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}%`;
}

export function formatMonthDate(startDate: string, monthOffset: number): {
  dateLabel: string;
  calendarYear: number;
} {
  const [yStr, mStr] = startDate.split('-');
  const startYear = Number.parseInt(yStr || '2026', 10) || 2026;
  const startMonth = (Number.parseInt(mStr || '1', 10) || 1) - 1;
  const totalMonths = startYear * 12 + startMonth + (monthOffset - 1);
  const year = Math.floor(totalMonths / 12);
  const monthIdx = ((totalMonths % 12) + 12) % 12;
  return {
    dateLabel: `${ITALIAN_MONTHS[monthIdx]} ${year}`,
    calendarYear: year,
  };
}

function getEffectiveRateForMonth(input: MortgageInput, month: number): number {
  const shockPct = input.rateShockBps / 100;
  if (input.rateType === 'fisso') {
    return Math.max(0, input.tan);
  }
  if (input.rateType === 'variabile') {
    return Math.max(0, input.tan + shockPct);
  }
  const fixedMonths = (input.fixedYearsForMixed ?? 5) * 12;
  if (month <= fixedMonths) {
    return Math.max(0, input.tan);
  }
  const postFixedBase = input.variableTanAfterFixed ?? input.tan;
  return Math.max(0, postFixedBase + shockPct);
}

function pmt(principal: number, monthlyRate: number, remainingMonths: number): number {
  if (remainingMonths <= 0) return principal;
  if (monthlyRate <= 0) return principal / remainingMonths;
  const factor = Math.pow(1 + monthlyRate, remainingMonths);
  return (principal * (monthlyRate * factor)) / (factor - 1);
}

function runAmortizationPass(
  input: MortgageInput,
  includeExtras: boolean,
  baselineRef?: AmortizationRow[]
): AmortizationRow[] {
  const totalMonths = Math.max(1, Math.round(input.durationYears * 12));
  const rows: AmortizationRow[] = [];
  let balance = Math.max(0, input.loanAmount);
  let cumulativeInterest = 0;
  let cumulativePrincipal = 0;
  const recurringFee = Math.max(0, input.monthlyIncassoFee) + Math.max(0, input.monthlyInsurance);

  const lumpMap = new Map<number, number>();
  if (includeExtras) {
    for (const lp of input.lumpSumPayments) {
      if (lp.month >= 1 && lp.amount > 0) {
        lumpMap.set(lp.month, (lumpMap.get(lp.month) ?? 0) + lp.amount);
      }
    }
  }

  let fixedItalianPrincipal = balance / totalMonths;
  let prevRate = -1;
  let currentFrenchPayment = 0;

  for (let m = 1; m <= totalMonths && balance > 0.005; m++) {
    const annualRatePct = getEffectiveRateForMonth(input, m);
    const monthlyRate = annualRatePct / 100 / 12;
    const remainingMonths = totalMonths - m + 1;
    const openingBalance = balance;
    const interest = openingBalance * monthlyRate;

    let scheduledPrincipal = 0;
    let scheduledInstallment = 0;

    if (input.amortizationType === 'italiana') {
      if (includeExtras && input.prepaymentStrategy === 'riduzione_rata' && m > 1) {
        fixedItalianPrincipal = openingBalance / remainingMonths;
      }
      scheduledPrincipal = Math.min(openingBalance, fixedItalianPrincipal);
      scheduledInstallment = scheduledPrincipal + interest;
    } else {
      // Francese
      const rateChanged = Math.abs(annualRatePct - prevRate) > 1e-9;
      if (
        m === 1 ||
        rateChanged ||
        (includeExtras && input.prepaymentStrategy === 'riduzione_rata')
      ) {
        currentFrenchPayment = pmt(openingBalance, monthlyRate, remainingMonths);
      }
      scheduledInstallment = Math.min(openingBalance + interest, currentFrenchPayment);
      scheduledPrincipal = Math.max(0, scheduledInstallment - interest);
    }

    prevRate = annualRatePct;

    let extraPayment = 0;
    if (includeExtras) {
      const monthlyExtra = Math.max(0, input.extraMonthlyPayment);
      const lumpExtra = lumpMap.get(m) ?? 0;
      const desiredExtra = monthlyExtra + lumpExtra;
      const remainingAfterScheduled = Math.max(0, openingBalance - scheduledPrincipal);
      extraPayment = Math.min(remainingAfterScheduled, desiredExtra);
    }

    const totalPrincipalPaid = Math.min(openingBalance, scheduledPrincipal + extraPayment);
    const closingBalance = Math.max(0, openingBalance - totalPrincipalPaid);

    cumulativeInterest += interest;
    cumulativePrincipal += totalPrincipalPaid;

    const { dateLabel, calendarYear } = formatMonthDate(input.startDate, m);
    const baselineBalance = baselineRef?.[m - 1]?.closingBalance ?? closingBalance;

    rows.push({
      month: m,
      yearIndex: Math.ceil(m / 12),
      calendarYear,
      dateLabel,
      rateApplied: annualRatePct,
      openingBalance,
      scheduledInstallment,
      principal: scheduledPrincipal,
      interest,
      extraPayment,
      fees: recurringFee,
      totalOutflow: scheduledInstallment + extraPayment + recurringFee,
      closingBalance,
      cumulativeInterest,
      cumulativePrincipal,
      baselineClosingBalance: baselineBalance,
    });

    balance = closingBalance;
  }

  return rows;
}

/**
 * Computes exact European TAEG (APR) solving:
 * LoanAmount - UpfrontFees = Sum_{t=1..N} Outflow_t / (1 + r_m)^t
 * TAEG = ((1 + r_m)^12 - 1) * 100
 */
export function computeTaegIRR(
  netDisbursed: number,
  monthlyOutflows: number[]
): number {
  if (netDisbursed <= 0 || monthlyOutflows.length === 0) return 0;

  const npv = (monthlyRate: number): number => {
    let sum = -netDisbursed;
    let discount = 1;
    const step = 1 + monthlyRate;
    for (let i = 0; i < monthlyOutflows.length; i++) {
      discount *= step;
      sum += monthlyOutflows[i] / discount;
    }
    return sum;
  };

  let low = 0.0;
  let high = 0.1; // 10% monthly ~ 213% annual
  for (let iter = 0; iter < 64; iter++) {
    const mid = (low + high) / 2;
    const val = npv(mid);
    if (Math.abs(val) < 1e-6) {
      low = mid;
      break;
    }
    if (val > 0) {
      low = mid;
    } else {
      high = mid;
    }
  }
  const rMonth = (low + high) / 2;
  return (Math.pow(1 + rMonth, 12) - 1) * 100;
}

export function calculateMortgageAnalytics(input: MortgageInput): MortgageAnalytics {
  const baselineSchedule = runAmortizationPass(input, false);
  const hasExtras =
    input.extraMonthlyPayment > 0 ||
    input.lumpSumPayments.some((lp) => lp.amount > 0);
  const schedule = hasExtras
    ? runAmortizationPass(input, true, baselineSchedule)
    : baselineSchedule;

  const impostaSostitutivaRate = input.isPrimaCasa ? 0.0025 : 0.02;
  const impostaSostitutiva = input.loanAmount * impostaSostitutivaRate;
  const totalUpfrontFees =
    Math.max(0, input.istruttoriaFee) +
    Math.max(0, input.periziaFee) +
    impostaSostitutiva;

  const totalRecurringFees = schedule.reduce((acc, row) => acc + row.fees, 0);
  const totalInterest = schedule.reduce((acc, row) => acc + row.interest, 0);
  const baselineTotalInterest = baselineSchedule.reduce(
    (acc, row) => acc + row.interest,
    0
  );

  // Annual summary + Italian 19% mortgage interest tax credit (max 4,000 EUR/yr base)
  const annualMap = new Map<number, AnnualSummaryRow>();
  for (const row of schedule) {
    const existing = annualMap.get(row.yearIndex);
    if (!existing) {
      annualMap.set(row.yearIndex, {
        yearIndex: row.yearIndex,
        calendarYear: row.calendarYear,
        principalPaid: row.principal,
        interestPaid: row.interest,
        extraPaid: row.extraPayment,
        feesPaid: row.fees,
        totalOutflow: row.totalOutflow,
        endingBalance: row.closingBalance,
        baselineEndingBalance: row.baselineClosingBalance,
        taxCredit: 0,
      });
    } else {
      existing.principalPaid += row.principal;
      existing.interestPaid += row.interest;
      existing.extraPaid += row.extraPayment;
      existing.feesPaid += row.fees;
      existing.totalOutflow += row.totalOutflow;
      existing.endingBalance = row.closingBalance;
      existing.baselineEndingBalance = row.baselineClosingBalance;
    }
  }

  let totalTaxDeduction = 0;
  const annualSummary = Array.from(annualMap.values()).map((yr) => {
    const eligibleInterest =
      input.taxDeductibleInterests && input.isPrimaCasa
        ? Math.min(4000, yr.interestPaid)
        : 0;
    const taxCredit = eligibleInterest * 0.19;
    totalTaxDeduction += taxCredit;
    return { ...yr, taxCredit };
  });

  const firstInstallment = schedule[0]?.scheduledInstallment ?? 0;
  const maxInstallment = schedule.reduce(
    (max, r) => (r.scheduledInstallment > max ? r.scheduledInstallment : max),
    0
  );
  const avgInstallment =
    schedule.length > 0
      ? schedule.reduce((acc, r) => acc + r.scheduledInstallment, 0) / schedule.length
      : 0;

  const ltv =
    input.propertyValue > 0 ? (input.loanAmount / input.propertyValue) * 100 : 0;
  const dtiRatio =
    input.netMonthlyIncome > 0
      ? (firstInstallment / input.netMonthlyIncome) * 100
      : 0;

  const netDisbursed = Math.max(1, input.loanAmount - totalUpfrontFees);
  // Standard TAEG computed on contractual scheduled cash flows + recurring fees
  const contractualOutflows = baselineSchedule.map(
    (r) => r.scheduledInstallment + r.fees
  );
  const taeg = computeTaegIRR(netDisbursed, contractualOutflows);

  const crossoverRow = schedule.find((r) => r.principal >= r.interest);
  const halfDebtRow = schedule.find(
    (r) => r.closingBalance <= input.loanAmount / 2
  );

  const totalCostGross =
    input.loanAmount + totalInterest + totalUpfrontFees + totalRecurringFees;
  const totalCostNetTax = totalCostGross - totalTaxDeduction;

  return {
    schedule,
    annualSummary,
    baselineSchedule,
    firstInstallment,
    maxInstallment,
    avgInstallment,
    totalInterest,
    baselineTotalInterest,
    interestSaved: Math.max(0, baselineTotalInterest - totalInterest),
    monthsSaved: Math.max(0, baselineSchedule.length - schedule.length),
    effectiveMonths: schedule.length,
    totalUpfrontFees,
    totalRecurringFees,
    totalTaxDeduction,
    totalCostGross,
    totalCostNetTax,
    ltv,
    dtiRatio,
    taeg,
    crossoverMonth: crossoverRow?.month ?? null,
    halfDebtMonth: halfDebtRow?.month ?? null,
  };
}

export function calculateSurrogaAnalysis(
  current: MortgageInput,
  offer: SurrogaOfferInput
): SurrogaAnalysis {
  const currentAnalytics = calculateMortgageAnalytics(current);
  const schedule = currentAnalytics.baselineSchedule;
  const clampedElapsed = Math.max(
    0,
    Math.min(schedule.length - 1, Math.floor(offer.elapsedMonths))
  );

  const remainingRows = schedule.slice(clampedElapsed);
  const remainingBalance =
    clampedElapsed === 0
      ? current.loanAmount
      : schedule[clampedElapsed - 1]?.closingBalance ?? current.loanAmount;

  const oldRemainingInterest = remainingRows.reduce((s, r) => s + r.interest, 0);
  const oldRemainingFees = remainingRows.reduce((s, r) => s + r.fees, 0);
  const oldRemainingTotalCost =
    remainingBalance + oldRemainingInterest + oldRemainingFees;
  const oldCurrentInstallment = remainingRows[0]?.scheduledInstallment ?? 0;

  // Surroga per Legge Bersani: 0 spese istruttoria, 0 perizia, 0 imposta sostitutiva
  const surrogaInput: MortgageInput = {
    ...current,
    id: 'surroga-sim',
    name: `Surroga ${offer.newBankName}`,
    bankName: offer.newBankName,
    loanAmount: remainingBalance,
    durationYears: offer.newDurationYears,
    rateType: 'fisso',
    tan: offer.newTan,
    istruttoriaFee: 0,
    periziaFee: 0,
    monthlyIncassoFee: offer.newMonthlyIncassoFee,
    monthlyInsurance: offer.newMonthlyInsurance,
    extraMonthlyPayment: 0,
    lumpSumPayments: [],
    rateShockBps: 0,
  };

  // For surroga no imposta sostitutiva is charged again
  const surrogaSchedule = runAmortizationPass(surrogaInput, false);
  const newTotalInterest = surrogaSchedule.reduce((s, r) => s + r.interest, 0);
  const newTotalFees = surrogaSchedule.reduce((s, r) => s + r.fees, 0);
  const newTotalCost = remainingBalance + newTotalInterest + newTotalFees;
  const newInstallment = surrogaSchedule[0]?.scheduledInstallment ?? 0;
  const newTaeg = computeTaegIRR(
    remainingBalance,
    surrogaSchedule.map((r) => r.scheduledInstallment + r.fees)
  );

  const netSavings = oldRemainingTotalCost - newTotalCost;

  return {
    remainingBalanceAtSwitch: remainingBalance,
    oldRemainingMonths: remainingRows.length,
    oldCurrentInstallment,
    oldRemainingInterest,
    oldRemainingTotalCost,
    newInstallment,
    newTotalInterest,
    newTotalCost,
    newTaeg,
    monthlyDelta: newInstallment - oldCurrentInstallment,
    netSavings,
    isConvenient: netSavings > 0,
  };
}

export function generateStressTestPoints(input: MortgageInput): StressTestPoint[] {
  const shocks = [-150, -100, -50, 0, 50, 100, 150, 200, 300];
  const baseInput: MortgageInput = { ...input, rateShockBps: 0 };
  const baseAnalytics = calculateMortgageAnalytics(baseInput);

  return shocks.map((bps) => {
    const shockedTan = Math.max(0.1, input.tan + bps / 100);
    // For sensitivity analysis we test the shocked rate directly on the schedule
    const simInput: MortgageInput = {
      ...input,
      tan: input.rateType === 'misto' ? input.tan : shockedTan,
      variableTanAfterFixed:
        input.rateType === 'misto'
          ? Math.max(0.1, (input.variableTanAfterFixed ?? input.tan) + bps / 100)
          : input.variableTanAfterFixed,
      rateShockBps: 0,
    };
    const analytics = calculateMortgageAnalytics(simInput);
    const installment =
      input.rateType === 'misto'
        ? analytics.maxInstallment
        : analytics.firstInstallment;
    const baseInstallment =
      input.rateType === 'misto'
        ? baseAnalytics.maxInstallment
        : baseAnalytics.firstInstallment;

    return {
      bps,
      label: bps === 0 ? 'Base' : `${bps > 0 ? '+' : ''}${bps} bps`,
      effectiveTan:
        input.rateType === 'misto'
          ? Math.max(0.1, (input.variableTanAfterFixed ?? input.tan) + bps / 100)
          : shockedTan,
      firstInstallment: installment,
      dtiRatio:
        input.netMonthlyIncome > 0
          ? (installment / input.netMonthlyIncome) * 100
          : 0,
      totalInterest: analytics.totalInterest,
      deltaMonthly: installment - baseInstallment,
    };
  });
}

export function exportScheduleCSV(
  mortgageName: string,
  schedule: AmortizationRow[]
): void {
  const headers = [
    'Mese',
    'Anno',
    'Data',
    'TAN (%)',
    'Capitale Iniziale (€)',
    'Rata Ordinaria (€)',
    'Quota Capitale (€)',
    'Quota Interessi (€)',
    'Estinzione Extra (€)',
    'Oneri Mensili (€)',
    'Uscita Totale (€)',
    'Capitale Residuo (€)',
  ];
  const rows = schedule.map((r) => [
    r.month,
    r.calendarYear,
    r.dateLabel,
    r.rateApplied.toFixed(2).replace('.', ','),
    r.openingBalance.toFixed(2).replace('.', ','),
    r.scheduledInstallment.toFixed(2).replace('.', ','),
    r.principal.toFixed(2).replace('.', ','),
    r.interest.toFixed(2).replace('.', ','),
    r.extraPayment.toFixed(2).replace('.', ','),
    r.fees.toFixed(2).replace('.', ','),
    r.totalOutflow.toFixed(2).replace('.', ','),
    r.closingBalance.toFixed(2).replace('.', ','),
  ]);

  const csvContent =
    '\uFEFF' +
    [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${mortgageName.toLowerCase().replace(/[^a-z0-9]+/gi, '_')}_ammortamento.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const PORTFOLIO_CSV_HEADERS = [
  'nome',
  'banca',
  'valore_immobile',
  'importo_mutuo',
  'durata_anni',
  'tipo_tasso',
  'ammortamento',
  'tan',
  'indice_riferimento',
  'anni_fisso_misto',
  'tan_variabile_misto',
  'data_inizio',
  'prima_casa',
  'istruttoria',
  'perizia',
  'incasso_mensile',
  'polizza_mensile',
  'reddito_mensile',
  'extra_mensile',
  'versamenti_extra',
  'strategia_estinzione',
  'shock_bps',
  'detrazione_irpef',
] as const;

function escapeCSVField(value: string | number | boolean, delimiter: string): string {
  const str = String(value);
  if (
    str.includes(delimiter) ||
    str.includes('"') ||
    str.includes('\n') ||
    str.includes('\r')
  ) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function formatDecimalIT(value: number): string {
  return Number.isFinite(value) ? String(value).replace('.', ',') : '0';
}

export function exportMortgagesCSV(
  mortgages: MortgageInput[],
  filename = 'loanlytics_portafoglio_mutui.csv'
): void {
  const delimiter = ';';
  const rows = mortgages.map((m) => {
    const lumpStr = m.lumpSumPayments
      .map((lp) => `${lp.month}:${lp.amount}:${(lp.label || '').replace(/[|:]/g, ' ')}`)
      .join('|');

    const values: (string | number | boolean)[] = [
      m.name,
      m.bankName,
      formatDecimalIT(m.propertyValue),
      formatDecimalIT(m.loanAmount),
      m.durationYears,
      m.rateType,
      m.amortizationType,
      formatDecimalIT(m.tan),
      m.referenceIndex || '',
      m.fixedYearsForMixed ?? 5,
      formatDecimalIT(m.variableTanAfterFixed ?? m.tan),
      m.startDate,
      m.isPrimaCasa ? 'si' : 'no',
      formatDecimalIT(m.istruttoriaFee),
      formatDecimalIT(m.periziaFee),
      formatDecimalIT(m.monthlyIncassoFee),
      formatDecimalIT(m.monthlyInsurance),
      formatDecimalIT(m.netMonthlyIncome),
      formatDecimalIT(m.extraMonthlyPayment),
      lumpStr,
      m.prepaymentStrategy,
      m.rateShockBps,
      m.taxDeductibleInterests ? 'si' : 'no',
    ];
    return values.map((v) => escapeCSVField(v, delimiter)).join(delimiter);
  });

  const csvContent =
    '\uFEFF' + [PORTFOLIO_CSV_HEADERS.join(delimiter), ...rows].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function parseCSVLines(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field.trim());
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) {
        rows.push(row);
      }
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some((cell) => cell !== '')) {
    rows.push(row);
  }
  return rows;
}

function parseFlexibleNumber(raw: string | undefined, fallback = 0): number {
  if (!raw) return fallback;
  const cleaned = raw.replace(/\s+/g, '').replace('€', '').replace('%', '');
  // Handle Italian 1.234,56 or simple 2,85 or 2.85
  const normalized =
    cleaned.includes(',') && cleaned.includes('.')
      ? cleaned.replace(/\./g, '').replace(',', '.')
      : cleaned.replace(',', '.');
  const n = Number(normalized);
  return Number.isFinite(n) ? n : fallback;
}

function parseBoolIT(raw: string | undefined, fallback: boolean): boolean {
  if (!raw) return fallback;
  const v = raw.trim().toLowerCase();
  if (['si', 'sì', 'true', '1', 'yes'].includes(v)) return true;
  if (['no', 'false', '0'].includes(v)) return false;
  return fallback;
}

export function parseMortgagesCSV(csvText: string): {
  mortgages: MortgageInput[];
  errors: string[];
} {
  const cleanText = csvText.replace(/^\uFEFF/, '').trim();
  if (!cleanText) {
    return { mortgages: [], errors: ['Il file CSV è vuoto.'] };
  }

  const firstLine = cleanText.split(/\r?\n/)[0] ?? '';
  const semicolonCount = (firstLine.match(/;/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;
  const delimiter = semicolonCount >= commaCount ? ';' : ',';

  const parsedRows = parseCSVLines(cleanText, delimiter);
  if (parsedRows.length < 2) {
    return {
      mortgages: [],
      errors: ['Il file CSV deve contenere l’intestazione e almeno una riga mutuo.'],
    };
  }

  const headerMap = new Map<string, number>();
  parsedRows[0].forEach((h, idx) => {
    headerMap.set(h.toLowerCase().trim(), idx);
  });

  if (!headerMap.has('importo_mutuo') && !headerMap.has('nome')) {
    return {
      mortgages: [],
      errors: [
        'Intestazioni CSV non riconosciute. Esporta prima un file CSV da LoanLytics per ottenere il tracciato corretto.',
      ],
    };
  }

  const getVal = (row: string[], key: string): string | undefined => {
    const idx = headerMap.get(key);
    return idx !== undefined ? row[idx] : undefined;
  };

  const mortgages: MortgageInput[] = [];
  const errors: string[] = [];
  const baseTs = Date.now();

  for (let r = 1; r < parsedRows.length; r++) {
    const row = parsedRows[r];
    const loanAmount = parseFlexibleNumber(getVal(row, 'importo_mutuo'), 0);
    const durationYears = Math.round(
      parseFlexibleNumber(getVal(row, 'durata_anni'), 20)
    );
    const tan = parseFlexibleNumber(getVal(row, 'tan'), -1);

    if (loanAmount <= 0 || durationYears <= 0 || tan < 0) {
      errors.push(`Riga ${r + 1} ignorata: importo, durata o TAN non validi.`);
      continue;
    }

    const propertyValue = Math.max(
      loanAmount,
      parseFlexibleNumber(getVal(row, 'valore_immobile'), Math.round(loanAmount * 1.25))
    );

    const rawRateType = (getVal(row, 'tipo_tasso') || 'fisso').toLowerCase();
    const rateType: MortgageInput['rateType'] =
      rawRateType === 'variabile' || rawRateType === 'misto'
        ? rawRateType
        : 'fisso';

    const rawAmort = (getVal(row, 'ammortamento') || 'francese').toLowerCase();
    const amortizationType: MortgageInput['amortizationType'] =
      rawAmort === 'italiana' ? 'italiana' : 'francese';

    const rawStrategy = (getVal(row, 'strategia_estinzione') || 'riduzione_durata').toLowerCase();
    const prepaymentStrategy: MortgageInput['prepaymentStrategy'] =
      rawStrategy === 'riduzione_rata' ? 'riduzione_rata' : 'riduzione_durata';

    const rawLumps = getVal(row, 'versamenti_extra') || '';
    const lumpSumPayments = rawLumps
      .split('|')
      .map((chunk, lIdx) => {
        const [mStr, aStr, ...lblParts] = chunk.split(':');
        const month = Math.round(parseFlexibleNumber(mStr, 0));
        const amount = Math.round(parseFlexibleNumber(aStr, 0));
        if (month <= 0 || amount <= 0) return null;
        return {
          id: `lp-imp-${baseTs}-${r}-${lIdx}`,
          month,
          amount,
          label: lblParts.join(':').trim() || 'Versamento extra',
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const isPrimaCasa = parseBoolIT(getVal(row, 'prima_casa'), true);

    mortgages.push({
      id: `mutuo-imp-${baseTs}-${r}`,
      name: getVal(row, 'nome')?.trim() || `Mutuo Importato #${r}`,
      bankName: getVal(row, 'banca')?.trim() || 'Banca',
      propertyValue,
      loanAmount,
      durationYears: Math.min(40, Math.max(1, durationYears)),
      rateType,
      amortizationType,
      tan,
      referenceIndex: getVal(row, 'indice_riferimento')?.trim() || '',
      fixedYearsForMixed: Math.max(
        1,
        Math.round(parseFlexibleNumber(getVal(row, 'anni_fisso_misto'), 5))
      ),
      variableTanAfterFixed: parseFlexibleNumber(
        getVal(row, 'tan_variabile_misto'),
        tan
      ),
      startDate: /^\d{4}-\d{2}$/.test(getVal(row, 'data_inizio') || '')
        ? (getVal(row, 'data_inizio') as string)
        : '2026-01',
      isPrimaCasa,
      istruttoriaFee: Math.max(0, parseFlexibleNumber(getVal(row, 'istruttoria'), 0)),
      periziaFee: Math.max(0, parseFlexibleNumber(getVal(row, 'perizia'), 0)),
      monthlyIncassoFee: Math.max(
        0,
        parseFlexibleNumber(getVal(row, 'incasso_mensile'), 0)
      ),
      monthlyInsurance: Math.max(
        0,
        parseFlexibleNumber(getVal(row, 'polizza_mensile'), 0)
      ),
      netMonthlyIncome: Math.max(
        500,
        parseFlexibleNumber(getVal(row, 'reddito_mensile'), 3500)
      ),
      extraMonthlyPayment: Math.max(
        0,
        parseFlexibleNumber(getVal(row, 'extra_mensile'), 0)
      ),
      lumpSumPayments,
      prepaymentStrategy,
      rateShockBps: Math.round(parseFlexibleNumber(getVal(row, 'shock_bps'), 0)),
      taxDeductibleInterests: parseBoolIT(
        getVal(row, 'detrazione_irpef'),
        isPrimaCasa
      ),
    });
  }

  return { mortgages, errors };
}
