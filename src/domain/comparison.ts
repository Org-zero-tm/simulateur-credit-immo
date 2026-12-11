import { checkHcsf, debtRatio } from './hcsf';
import { computeLoan, type LoanInput } from './loan';

export interface ComparisonInput extends Omit<LoanInput, 'years'> {
  monthlyIncome: number;
}

export interface DurationComparison {
  years: number;
  monthlyPayment: number;
  totalCreditCost: number;
  debtRatio: number;
  warnings: string[];
}

export function compareDurations(input: ComparisonInput): DurationComparison[] {
  return [15, 20, 25].map((years) => {
    const result = computeLoan({ ...input, years });
    if (!result.ok) {
      throw new RangeError(`Invalid loan input: ${result.error.code}`);
    }

    const { monthlyPayment, totalInterest, totalInsurance } = result.value;
    return {
      years,
      monthlyPayment,
      totalCreditCost: Math.round((totalInterest + totalInsurance) * 100) / 100,
      debtRatio: debtRatio(monthlyPayment, input.monthlyIncome),
      warnings: checkHcsf(monthlyPayment, input.monthlyIncome, years),
    };
  });
}
