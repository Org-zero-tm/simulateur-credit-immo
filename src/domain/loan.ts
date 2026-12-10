export interface LoanInput {
  price: number;
  downPayment: number;
  annualRatePercent: number;
  annualInsuranceRatePercent?: number;
  years: number;
}

export interface LoanScheduleEntry {
  month: number;
  payment: number;
  insurance: number;
  interest: number;
  principal: number;
  remainingBalance: number;
}

export interface LoanCalculation {
  borrowedAmount: number;
  monthlyPayment: number;
  monthlyInsurance: number;
  totalPaid: number;
  totalInterest: number;
  totalInsurance: number;
  schedule: LoanScheduleEntry[];
}

export type LoanInputErrorCode =
  | 'invalid-price'
  | 'invalid-down-payment'
  | 'invalid-annual-rate'
  | 'invalid-annual-insurance-rate'
  | 'invalid-duration';

export interface LoanInputError {
  code: LoanInputErrorCode;
}

export type LoanCalculationResult =
  | { ok: true; value: LoanCalculation }
  | { ok: false; error: LoanInputError };

const MAX_ANNUAL_RATE_PERCENT = 100;
const MAX_ANNUAL_INSURANCE_RATE_PERCENT = 5;
const MAX_YEARS = 50;
const CENT = 0.01;

function roundToCent(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export function computeLoan(input: LoanInput): LoanCalculationResult {
  const price = roundToCent(input.price);
  const downPayment = roundToCent(input.downPayment);

  if (!Number.isFinite(input.price) || price <= 0) {
    return { ok: false, error: { code: 'invalid-price' } };
  }

  if (
    !Number.isFinite(input.downPayment) ||
    downPayment < 0 ||
    downPayment >= price
  ) {
    return { ok: false, error: { code: 'invalid-down-payment' } };
  }

  if (
    !Number.isFinite(input.annualRatePercent) ||
    input.annualRatePercent < 0 ||
    input.annualRatePercent > MAX_ANNUAL_RATE_PERCENT
  ) {
    return { ok: false, error: { code: 'invalid-annual-rate' } };
  }

  const annualInsuranceRatePercent = input.annualInsuranceRatePercent ?? 0;
  if (
    !Number.isFinite(annualInsuranceRatePercent) ||
    annualInsuranceRatePercent < 0 ||
    annualInsuranceRatePercent > MAX_ANNUAL_INSURANCE_RATE_PERCENT
  ) {
    return { ok: false, error: { code: 'invalid-annual-insurance-rate' } };
  }

  if (
    !Number.isInteger(input.years) ||
    input.years < 1 ||
    input.years > MAX_YEARS
  ) {
    return { ok: false, error: { code: 'invalid-duration' } };
  }

  const borrowedAmount = roundToCent(price - downPayment);
  const months = input.years * 12;
  const monthlyRate = input.annualRatePercent / 1200;
  const monthlyInsurance = roundToCent(
    (borrowedAmount * annualInsuranceRatePercent) / 1200,
  );
  const calculatedPayment =
    monthlyRate === 0
      ? borrowedAmount / months
      : (borrowedAmount * monthlyRate) /
        (1 - (1 + monthlyRate) ** -months);
  const baseMonthlyPayment = Math.max(CENT, roundToCent(calculatedPayment));
  const monthlyPayment = roundToCent(baseMonthlyPayment + monthlyInsurance);

  let remainingBalance = borrowedAmount;
  let totalPaid = 0;
  let totalInterest = 0;
  let totalInsurance = 0;
  const schedule: LoanScheduleEntry[] = [];

  for (let month = 1; month <= months && remainingBalance > 0; month += 1) {
    const interest = roundToCent(remainingBalance * monthlyRate);
    const principal =
      month === months
        ? remainingBalance
        : Math.min(
            remainingBalance,
            roundToCent(baseMonthlyPayment - interest),
          );
    const payment = roundToCent(principal + interest + monthlyInsurance);
    remainingBalance = roundToCent(remainingBalance - principal);

    schedule.push({
      month,
      payment,
      insurance: monthlyInsurance,
      interest,
      principal,
      remainingBalance,
    });
    totalPaid = roundToCent(totalPaid + payment);
    totalInterest = roundToCent(totalInterest + interest);
    totalInsurance = roundToCent(totalInsurance + monthlyInsurance);
  }

  return {
    ok: true,
    value: {
      borrowedAmount,
      monthlyPayment,
      monthlyInsurance,
      totalPaid,
      totalInterest,
      totalInsurance,
      schedule,
    },
  };
}
