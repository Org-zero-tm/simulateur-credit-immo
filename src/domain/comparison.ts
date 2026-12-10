import { debtRatio } from './hcsf';
import {
  computeLoan,
  type LoanInputError,
} from './loan';

export interface LoanComparisonInput {
  price: number;
  downPayment: number;
  annualRatePercent: number;
  annualInsuranceRatePercent: number;
  monthlyIncome: number;
}

export interface DurationComparison {
  years: number;
  monthlyPayment: number;
  totalCost: number;
  debtRatio: number;
}

export type LoanComparisonResult =
  | { ok: true; value: DurationComparison[] }
  | {
      ok: false;
      error: LoanInputError | { code: 'invalid-monthly-income' };
    };

export const COMPARISON_DURATIONS = [15, 20, 25] as const;

function roundToCent(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export function compareDurations(
  input: LoanComparisonInput,
): LoanComparisonResult {
  if (!Number.isFinite(input.monthlyIncome) || input.monthlyIncome <= 0) {
    return { ok: false, error: { code: 'invalid-monthly-income' } };
  }

  const comparisons: DurationComparison[] = [];
  for (const years of COMPARISON_DURATIONS) {
    const result = computeLoan({ ...input, years });
    if (!result.ok) {
      return result;
    }

    comparisons.push({
      years,
      monthlyPayment: result.value.monthlyPayment,
      totalCost: roundToCent(
        result.value.totalInterest + result.value.totalInsurance,
      ),
      debtRatio: debtRatio(result.value.monthlyPayment, input.monthlyIncome),
    });
  }

  return { ok: true, value: comparisons };
}
