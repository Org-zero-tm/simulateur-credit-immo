import { describe, expect, it } from 'vitest';
import { computeLoan } from './loan';

describe('computeLoan', () => {
  it('calculates the payment and amortization for a standard loan', () => {
    const result = computeLoan({
      price: 250_000,
      downPayment: 50_000,
      annualRatePercent: 3.6,
      years: 20,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.value.borrowedAmount).toBe(200_000);
    expect(result.value.monthlyPayment).toBe(1_170.22);
    expect(result.value.schedule).toHaveLength(240);
    expect(result.value.schedule[0]).toEqual({
      month: 1,
      payment: 1_170.22,
      insurance: 0,
      interest: 600,
      principal: 570.22,
      remainingBalance: 199_429.78,
    });
    expect(result.value.schedule.at(-1)?.remainingBalance).toBe(0);
    expect(result.value.totalPaid).toBeCloseTo(
      result.value.schedule.reduce((sum, entry) => sum + entry.payment, 0),
      2,
    );
    expect(result.value.totalInterest).toBeCloseTo(
      result.value.schedule.reduce((sum, entry) => sum + entry.interest, 0),
      2,
    );
    expect(result.value.totalInsurance).toBe(0);
    expect(result.value.totalPaid).toBeCloseTo(
      result.value.borrowedAmount +
        result.value.totalInterest +
        result.value.totalInsurance,
      2,
    );
    expect(
      result.value.schedule.every((entry) =>
        [
          entry.payment,
          entry.insurance,
          entry.interest,
          entry.principal,
          entry.remainingBalance,
        ]
          .every(
            (amount) =>
              Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-8,
          ),
      ),
    ).toBe(true);
  });

  it('supports a zero-percent loan', () => {
    const result = computeLoan({
      price: 12_000,
      downPayment: 0,
      annualRatePercent: 0,
      years: 1,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.value.monthlyPayment).toBe(1_000);
    expect(result.value.monthlyInsurance).toBe(0);
    expect(result.value.totalPaid).toBe(12_000);
    expect(result.value.totalInterest).toBe(0);
    expect(result.value.totalInsurance).toBe(0);
    expect(result.value.schedule).toHaveLength(12);
    expect(result.value.schedule.at(-1)?.remainingBalance).toBe(0);
  });

  it('handles a near-zero positive interest rate without overflowing', () => {
    const result = computeLoan({
      price: 12_000,
      downPayment: 0,
      annualRatePercent: 1e-14,
      years: 1,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.value.monthlyPayment).toBe(1_000);
    expect(result.value.schedule).toHaveLength(12);
    expect(result.value.schedule.every((entry) => entry.payment === 1_000)).toBe(
      true,
    );
  });

  it('rounds a near-zero rate at an annuity half-cent boundary', () => {
    const result = computeLoan({
      price: 120.06,
      downPayment: 0,
      annualRatePercent: 1e-16,
      years: 1,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.value.monthlyPayment).toBe(10.01);
  });

  it('keeps the rounded annuity payment consistent with the schedule', () => {
    const result = computeLoan({
      price: 5,
      downPayment: 0,
      annualRatePercent: 99.6,
      years: 50,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.value.monthlyPayment).toBe(0.42);
    expect(result.value.schedule[0].payment).toBe(0.42);
  });

  it('does not round a genuine below-half annuity value up', () => {
    const result = computeLoan({
      price: 999_998_378.96,
      downPayment: 0,
      annualRatePercent: 3.6,
      years: 1,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.value.monthlyPayment).toBe(84_967_119.52);
  });

  it('rounds half-cent interest and insurance amounts half up', () => {
    const interest = computeLoan({
      price: 200_015,
      downPayment: 0,
      annualRatePercent: 3.6,
      years: 1,
    });
    const insuranceTenDollars = computeLoan({
      price: 24_180,
      downPayment: 0,
      annualRatePercent: 0,
      annualInsuranceRatePercent: 0.5,
      years: 1,
    });
    const insuranceFiveDollars = computeLoan({
      price: 10_200,
      downPayment: 0,
      annualRatePercent: 0,
      annualInsuranceRatePercent: 0.57,
      years: 1,
    });

    expect(interest.ok).toBe(true);
    expect(insuranceTenDollars.ok).toBe(true);
    expect(insuranceFiveDollars.ok).toBe(true);
    if (
      !interest.ok ||
      !insuranceTenDollars.ok ||
      !insuranceFiveDollars.ok
    ) {
      return;
    }

    expect(interest.value.schedule[0].interest).toBe(600.05);
    expect(insuranceTenDollars.value.monthlyInsurance).toBe(10.08);
    expect(insuranceFiveDollars.value.monthlyInsurance).toBe(4.85);
  });

  it('adds rounded constant insurance without changing the amortization', () => {
    const insured = computeLoan({
      price: 10_000,
      downPayment: 0,
      annualRatePercent: 0,
      annualInsuranceRatePercent: 0.5,
      years: 1,
    });
    const uninsured = computeLoan({
      price: 10_000,
      downPayment: 0,
      annualRatePercent: 0,
      years: 1,
    });

    expect(insured.ok).toBe(true);
    expect(uninsured.ok).toBe(true);
    if (!insured.ok || !uninsured.ok) return;

    expect(insured.value.monthlyInsurance).toBe(4.17);
    expect(insured.value.totalInsurance).toBe(50.04);
    expect(insured.value.monthlyPayment).toBe(837.5);
    expect(insured.value.schedule[0].insurance).toBe(4.17);
    expect(insured.value.schedule[0].payment).toBe(837.5);
    expect(
      insured.value.schedule.map(
        ({ interest, principal, remainingBalance }) => ({
          interest,
          principal,
          remainingBalance,
        }),
      ),
    ).toEqual(
      uninsured.value.schedule.map(
        ({ interest, principal, remainingBalance }) => ({
          interest,
          principal,
          remainingBalance,
        }),
      ),
    );
    expect(insured.value.schedule.at(-1)?.remainingBalance).toBe(0);
    expect(insured.value.totalPaid).toBe(10_050.04);
  });

  it('adjusts the final payment to clear a cent-rounded balance', () => {
    const result = computeLoan({
      price: 1_000,
      downPayment: 0,
      annualRatePercent: 4.25,
      years: 3,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const lastPayment = result.value.schedule.at(-1);
    expect(lastPayment?.remainingBalance).toBe(0);
    expect(lastPayment?.payment).not.toBe(result.value.monthlyPayment);
  });

  it.each([
    [{ price: 0, downPayment: 0, annualRatePercent: 3, years: 10 }, 'invalid-price'],
    [{ price: Number.NaN, downPayment: 0, annualRatePercent: 3, years: 10 }, 'invalid-price'],
    [{ price: 1e308, downPayment: 0, annualRatePercent: 3, years: 10 }, 'invalid-price'],
    [{ price: 1_000, downPayment: -1, annualRatePercent: 3, years: 10 }, 'invalid-down-payment'],
    [{ price: 1_000, downPayment: -0.001, annualRatePercent: 3, years: 10 }, 'invalid-down-payment'],
    [{ price: 1_000, downPayment: 1_000, annualRatePercent: 3, years: 10 }, 'invalid-down-payment'],
    [{ price: 1_000, downPayment: 0, annualRatePercent: -1, years: 10 }, 'invalid-annual-rate'],
    [{ price: 1_000, downPayment: 0, annualRatePercent: 101, years: 10 }, 'invalid-annual-rate'],
    [{ price: 1_000, downPayment: 0, annualRatePercent: 3, annualInsuranceRatePercent: -0.01, years: 10 }, 'invalid-annual-insurance-rate'],
    [{ price: 1_000, downPayment: 0, annualRatePercent: 3, annualInsuranceRatePercent: 5.01, years: 10 }, 'invalid-annual-insurance-rate'],
    [{ price: 1_000, downPayment: 0, annualRatePercent: 3, years: 0 }, 'invalid-duration'],
    [{ price: 1_000, downPayment: 0, annualRatePercent: 3, years: 51 }, 'invalid-duration'],
    [{ price: 1_000, downPayment: 0, annualRatePercent: 3, years: 1.5 }, 'invalid-duration'],
  ] as const)('returns a typed error for invalid input', (input, code) => {
    const result = computeLoan(input);

    expect(result).toEqual({ ok: false, error: { code } });
  });
});
