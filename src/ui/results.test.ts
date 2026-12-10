import { describe, expect, it } from 'vitest';
import { renderApp } from '../app';

function simulate(
  income: string,
  years: string,
  price = '120000',
  insuranceRate = '0',
): HTMLElement {
  const root = document.createElement('main');
  renderApp(root);
  const values: Record<string, string> = {
    price,
    downPayment: '0',
    monthlyIncome: income,
    years,
    annualRatePercent: '0',
    annualInsuranceRatePercent: insuranceRate,
  };
  for (const [name, value] of Object.entries(values)) {
    root.querySelector<HTMLInputElement>(`[name="${name}"]`)!.value = value;
  }
  root.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
  return root;
}

describe('simulation results', () => {
  it('shows French-formatted results without a warning within both limits', () => {
    const root = simulate('2000', '25');
    const values = Array.from(root.querySelectorAll('dd'), (element) => element.textContent);
    const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
    expect(values).toEqual([
      euros.format(400),
      euros.format(0),
      euros.format(0),
      euros.format(0),
      '20 %',
    ]);
    expect(root.querySelector('.warning')).toBeNull();
  });

  it('includes borrower insurance in the payment, total credit cost and debt ratio', () => {
    const root = simulate('1000', '25', '120000', '0.5');
    const values = Array.from(root.querySelectorAll('dd'), (element) => element.textContent);
    const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });

    expect(values).toEqual([
      euros.format(450),
      euros.format(50),
      euros.format(15_000),
      euros.format(15_000),
      '45 %',
    ]);
    expect(root.querySelector('.warning')?.textContent).toContain('35 %');
  });

  it('announces both HCSF violations in text, and removes obsolete warnings', () => {
    const root = simulate('500', '30');
    const warning = root.querySelector('.warning');
    expect(warning?.textContent).toContain('Attention');
    expect(warning?.textContent).toContain('35 %');
    expect(warning?.textContent).toContain('25 ans');
    expect(warning?.closest('[aria-live="polite"]')).not.toBeNull();
    root.querySelector<HTMLInputElement>('[name="monthlyIncome"]')!.value = '5000';
    root.querySelector<HTMLInputElement>('[name="years"]')!.value = '25';
    root.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(root.querySelector('.warning')).toBeNull();
  });

  it('does not warn at exactly 35% and 25 years', () => {
    const root = simulate('1000', '25', '105000');
    expect(root.textContent).toContain('35 %');
    expect(root.querySelector('.warning')).toBeNull();
  });
});
