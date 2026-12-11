import { describe, expect, it } from 'vitest';
import { compareDurations } from './comparison';
import { computeLoan } from './loan';

describe('compareDurations', () => {
  it('compares the same insured loan at 15, 20 and 25 years', () => {
    expect(compareDurations({
      price: 200_000,
      downPayment: 20_000,
      annualRatePercent: 0,
      annualInsuranceRatePercent: 0.6,
      monthlyIncome: 3_000,
    })).toEqual([
      {
        years: 15, monthlyPayment: 1_090, totalCreditCost: 16_200,
        debtRatio: 36.33, warnings: ['Le taux d’endettement dépasse 35 %.'],
      },
      {
        years: 20, monthlyPayment: 840, totalCreditCost: 21_600,
        debtRatio: 28, warnings: [],
      },
      {
        years: 25, monthlyPayment: 690, totalCreditCost: 27_000,
        debtRatio: 23, warnings: [],
      },
    ]);
  });

  it('includes interest and insurance in the credit cost and respects the 35% boundary', () => {
    const input = {
      price: 250_000, downPayment: 50_000, annualRatePercent: 3.6,
      annualInsuranceRatePercent: 0.3, monthlyIncome: 5_000,
    };
    const comparisons = compareDurations(input);
    for (const comparison of comparisons) {
      const loan = computeLoan({ ...input, years: comparison.years });
      expect(loan.ok).toBe(true);
      if (!loan.ok) throw new Error('Expected a valid loan');
      expect(comparison.monthlyPayment).toBe(loan.value.monthlyPayment);
      expect(comparison.totalCreditCost).toBeCloseTo(
        loan.value.totalInterest + loan.value.totalInsurance, 2,
      );
      expect(loan.value.totalInterest).toBeGreaterThan(0);
      expect(loan.value.totalInsurance).toBeGreaterThan(0);
    }

    const boundary = compareDurations({
      price: 105_000, downPayment: 0, annualRatePercent: 0,
      annualInsuranceRatePercent: 0, monthlyIncome: 1_000,
    });
    expect(boundary[2].debtRatio).toBe(35);
    expect(boundary[2].warnings).toEqual([]);
    expect(boundary[1].warnings).toContain('Le taux d’endettement dépasse 35 %.');
  });

  it('rejects invalid loan inputs and income rather than returning a partial comparison', () => {
    const input = {
      price: 100_000, downPayment: 0, annualRatePercent: 0,
      annualInsuranceRatePercent: 0, monthlyIncome: 1_000,
    };
    expect(() => compareDurations({ ...input, downPayment: 100_000 }))
      .toThrow('invalid-down-payment');
    expect(() => compareDurations({ ...input, monthlyIncome: 0 }))
      .toThrow(RangeError);
  });
});
