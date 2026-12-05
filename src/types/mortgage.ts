export type RateType = 'fisso' | 'variabile' | 'misto';
export type AmortizationType = 'francese' | 'italiana';
export type PrepaymentStrategy = 'riduzione_durata' | 'riduzione_rata';

export interface LumpSumPayment {
  id: string;
  month: number;
  amount: number;
  label?: string;
}

export interface MortgageInput {
  id: string;
  name: string;
  bankName: string;
  propertyValue: number;
  loanAmount: number;
  durationYears: number;
  rateType: RateType;
  amortizationType: AmortizationType;
  tan: number;
  referenceIndex: string;
  fixedYearsForMixed?: number;
  variableTanAfterFixed?: number;
  startDate: string; // YYYY-MM
  isPrimaCasa: boolean;
  istruttoriaFee: number;
  periziaFee: number;
  monthlyIncassoFee: number;
  monthlyInsurance: number;
  netMonthlyIncome: number;
  extraMonthlyPayment: number;
  lumpSumPayments: LumpSumPayment[];
  prepaymentStrategy: PrepaymentStrategy;
  rateShockBps: number;
  taxDeductibleInterests: boolean;
}

export interface AmortizationRow {
  month: number;
  yearIndex: number;
  calendarYear: number;
  dateLabel: string;
  rateApplied: number;
  openingBalance: number;
  scheduledInstallment: number;
  principal: number;
  interest: number;
  extraPayment: number;
  fees: number;
  totalOutflow: number;
  closingBalance: number;
  cumulativeInterest: number;
  cumulativePrincipal: number;
  baselineClosingBalance: number;
}

export interface AnnualSummaryRow {
  yearIndex: number;
  calendarYear: number;
  principalPaid: number;
  interestPaid: number;
  extraPaid: number;
  feesPaid: number;
  totalOutflow: number;
  endingBalance: number;
  baselineEndingBalance: number;
  taxCredit: number;
}

export interface MortgageAnalytics {
  schedule: AmortizationRow[];
  annualSummary: AnnualSummaryRow[];
  baselineSchedule: AmortizationRow[];
  firstInstallment: number;
  maxInstallment: number;
  avgInstallment: number;
  totalInterest: number;
  baselineTotalInterest: number;
  interestSaved: number;
  monthsSaved: number;
  effectiveMonths: number;
  totalUpfrontFees: number;
  totalRecurringFees: number;
  totalTaxDeduction: number;
  totalCostGross: number;
  totalCostNetTax: number;
  ltv: number;
  dtiRatio: number;
  taeg: number;
  crossoverMonth: number | null;
  halfDebtMonth: number | null;
}

export interface SurrogaOfferInput {
  newBankName: string;
  newTan: number;
  newDurationYears: number;
  newMonthlyIncassoFee: number;
  newMonthlyInsurance: number;
  elapsedMonths: number;
}

export interface SurrogaAnalysis {
  remainingBalanceAtSwitch: number;
  oldRemainingMonths: number;
  oldCurrentInstallment: number;
  oldRemainingInterest: number;
  oldRemainingTotalCost: number;
  newInstallment: number;
  newTotalInterest: number;
  newTotalCost: number;
  newTaeg: number;
  monthlyDelta: number;
  netSavings: number;
  isConvenient: boolean;
}

export interface StressTestPoint {
  bps: number;
  label: string;
  effectiveTan: number;
  firstInstallment: number;
  dtiRatio: number;
  totalInterest: number;
  deltaMonthly: number;
}
