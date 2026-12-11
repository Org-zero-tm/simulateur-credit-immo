import { describe, expect, it } from 'vitest';
import { renderApp } from '../app';
import { checkHcsf } from '../domain/hcsf';
import { renderComparison } from './comparison';

describe('duration comparison', () => {
  it('renders scoped headers, French values and textual HCSF warnings in each relevant column', () => {
    const container = document.createElement('section');
    renderComparison(container, [
      { years: 15, monthlyPayment: 350.01, totalCreditCost: 1234.56, debtRatio: 35.01, warnings: checkHcsf(350.1, 1000, 15) },
      { years: 25, monthlyPayment: 350, totalCreditCost: 0, debtRatio: 35, warnings: checkHcsf(350, 1000, 25) },
      { years: 30, monthlyPayment: 300, totalCreditCost: 2, debtRatio: 30, warnings: checkHcsf(300, 1000, 30) },
    ]);

    expect(container.querySelector('caption')?.textContent).toBe('Comparaison des durées de prêt');
    expect(Array.from(container.querySelectorAll<HTMLTableCellElement>('thead th'), (cell) => [cell.textContent, cell.scope]))
      .toEqual([['Durée', 'col'], ['15 ans', 'col'], ['25 ans', 'col'], ['30 ans', 'col']]);
    const rows = container.querySelectorAll<HTMLTableRowElement>('tbody tr');
    expect(Array.from(rows, (row) => row.querySelector('th')?.scope)).toEqual(['row', 'row', 'row']);
    expect(Array.from(rows[0].cells, (cell) => cell.textContent))
      .toEqual(['Mensualité assurance comprise', '350,01 €', '350,00 €', '300,00 €']);
    expect(rows[1].cells[1].textContent).toBe('1 234,56 €');
    expect(rows[2].cells[1].textContent).toContain('35,01 % — Le taux d’endettement dépasse 35 %.');
    expect(rows[2].cells[2].textContent).toBe('35 %');
    expect(rows[2].cells[3].textContent).toContain('La durée du prêt dépasse 25 ans.');
    expect(container.querySelector('[role="region"]')?.getAttribute('tabindex')).toBe('0');
  });

  it('shows comparisons only after a valid submission and clears them for every edited input', () => {
    const root = document.createElement('main');
    renderApp(root);
    const values: Record<string, string> = {
      price: '200000', downPayment: '20000', monthlyIncome: '3000',
      years: '20', annualRatePercent: '0', annualInsuranceRatePercent: '0.6',
    };
    for (const [name, value] of Object.entries(values)) {
      root.querySelector<HTMLInputElement>(`[name="${name}"]`)!.value = value;
    }
    const form = root.querySelector('form')!;
    const comparison = root.querySelector('#comparison')!;
    const submit = () => form.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(comparison.childElementCount).toBe(0);

    for (const name of Object.keys(values)) {
      submit();
      expect(comparison.querySelector('caption')).not.toBeNull();
      expect(comparison.querySelector('tbody tr')?.children[1].textContent).toBe('1 090,00 €');
      root.querySelector<HTMLInputElement>(`[name="${name}"]`)!
        .dispatchEvent(new Event('input', { bubbles: true }));
      expect(comparison.childElementCount).toBe(0);
    }
    submit();
    root.querySelector<HTMLInputElement>('[name="price"]')!.value = '';
    submit();
    expect(comparison.childElementCount).toBe(0);
  });

  it('uses the updated inputs when a simulation is recalculated', () => {
    const root = document.createElement('main');
    renderApp(root);
    const fill = (values: Record<string, string>) => {
      for (const [name, value] of Object.entries(values)) {
        const input = root.querySelector<HTMLInputElement>(`[name="${name}"]`)!;
        input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
    };
    const submit = () => root.querySelector('form')!
      .dispatchEvent(new Event('submit', { cancelable: true }));
    fill({
      price: '200000', downPayment: '20000', monthlyIncome: '3000',
      years: '20', annualRatePercent: '0', annualInsuranceRatePercent: '0.6',
    });
    submit();
    fill({
      price: '240000', downPayment: '40000', monthlyIncome: '4000',
      annualRatePercent: '3.6', annualInsuranceRatePercent: '0.3',
    });
    submit();

    const rows = root.querySelectorAll<HTMLTableRowElement>('#comparison tbody tr');
    const results = root.querySelectorAll('dd');
    expect(rows[0].cells[2].textContent).toBe(results[0].textContent);
    expect(rows[1].cells[2].textContent).toBe(results[3].textContent);
    expect(rows[2].cells[2].textContent).toBe(results[4].textContent);
    expect(rows[0].cells[2].textContent).not.toBe('840,00 €');
  });
});
