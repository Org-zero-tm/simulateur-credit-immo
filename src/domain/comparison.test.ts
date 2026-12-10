import { describe, expect, it } from 'vitest';
import { compareDurations } from './comparison';

describe('compareDurations', () => {
  it('compares monthly payment, total credit cost and debt ratio for 15, 20 and 25 years', () => {
    const result = compareDurations({
      price: 250_000,
      downPayment: 50_000,
      annualRatePercent: 3.6,
      annualInsuranceRatePercent: 0.3,
      monthlyIncome: 5_000,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.value).toEqual([
      { years: 15, monthlyPayment: 1_489.61, totalCost: 68_129.05, debtRatio: 29.79 },
      { years: 20, monthlyPayment: 1_220.22, totalCost: 92_853.77, debtRatio: 24.4 },
      { years: 25, monthlyPayment: 1_062.01, totalCost: 118_600.75, debtRatio: 21.24 },
    ]);
  });

  it('returns a validation error for an invalid income or loan input', () => {
    expect(compareDurations({
      price: 250_000,
      downPayment: 50_000,
      annualRatePercent: 3.6,
      annualInsuranceRatePercent: 0,
      monthlyIncome: 0,
    })).toEqual({ ok: false, error: { code: 'invalid-monthly-income' } });

    expect(compareDurations({
      price: 250_000,
      downPayment: 250_000,
      annualRatePercent: 3.6,
      annualInsuranceRatePercent: 0,
      monthlyIncome: 5_000,
    })).toEqual({
      ok: false,
      error: { code: 'invalid-down-payment' },
    });
  });
});
