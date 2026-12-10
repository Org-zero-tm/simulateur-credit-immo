import { describe, expect, it } from 'vitest';
import { renderApp } from '../app';
import { renderComparison } from './comparison';

describe('renderComparison', () => {
  it('renders an accessible French table and flags debt ratios above 35% in text', () => {
    const container = document.createElement('div');
    renderComparison(container, {
      price: 120_000,
      downPayment: 0,
      annualRatePercent: 0,
      annualInsuranceRatePercent: 0,
      monthlyIncome: 500,
    });

    const table = container.querySelector('table')!;
    expect(table.querySelector('caption')?.textContent).toBe(
      'Comparaison des durées de remboursement',
    );
    expect(Array.from(table.querySelectorAll<HTMLTableCellElement>('thead th'), (header) => [
      header.scope,
      header.textContent,
    ])).toEqual([
      ['col', 'Critère'],
      ['col', '15 ans'],
      ['col', '20 ans'],
      ['col', '25 ans'],
    ]);
    expect(Array.from(table.querySelectorAll<HTMLTableCellElement>('tbody th'), (header) => header.scope))
      .toEqual(['row', 'row', 'row']);
    const euros = new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
    });
    expect(table.querySelector('tbody tr:nth-child(1) td')?.textContent)
      .toBe(euros.format(666.67));
    expect(table.querySelector('tbody tr:nth-child(3) td')?.textContent)
      .toContain('dépasse 35 %');
  });

  it('shows after a successful simulation and clears when an input changes', () => {
    const root = document.createElement('main');
    renderApp(root);
    const values: Record<string, string> = {
      price: '240000',
      downPayment: '40000',
      monthlyIncome: '5000',
      years: '20',
      annualRatePercent: '0',
      annualInsuranceRatePercent: '0',
    };
    for (const [name, value] of Object.entries(values)) {
      root.querySelector<HTMLInputElement>(`[name="${name}"]`)!.value = value;
    }
    root.querySelector('form')!.dispatchEvent(
      new Event('submit', { cancelable: true }),
    );

    expect(root.querySelector('#comparison table')).not.toBeNull();
    const input = root.querySelector<HTMLInputElement>('[name="price"]')!;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(root.querySelector('#comparison table')).toBeNull();
  });
});
