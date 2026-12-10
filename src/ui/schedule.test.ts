import { describe, expect, it } from 'vitest';
import { renderApp } from '../app';
import type { LoanScheduleEntry } from '../domain/loan';
import { attachSchedule } from './schedule';

function publish(container: HTMLElement, entries: LoanScheduleEntry[] | null): void {
  container.dispatchEvent(new CustomEvent('loan-schedule-change', { bubbles: true, detail: entries }));
}

describe('amortization schedule', () => {
  it('renders accessible yearly tables with French amounts and cent-accurate totals', () => {
    const container = document.createElement('div');
    attachSchedule(container);
    const entries = Array.from({ length: 25 }, (_, index) => ({
      month: index + 1,
      payment: 1000.01,
      interest: 0.1,
      insurance: 0.1,
      principal: 999.81,
      remainingBalance: 24000.09 - index * 100,
    }));

    publish(container, entries);

    const years = container.querySelectorAll('details');
    expect(years).toHaveLength(3);
    expect(years[0].open).toBe(true);
    expect(years[1].open).toBe(false);
    expect(years[2].querySelector('summary')?.textContent).toBe('Année 3');
    const tables = container.querySelectorAll('table');
    expect(tables[0].querySelector('caption')?.textContent).toBe('Tableau d’amortissement — année 1');
    expect(Array.from(tables[0].querySelectorAll<HTMLTableCellElement>('thead th'), (th) => [th.textContent, th.scope])).toEqual([
      ['Mois', 'col'],
      ['Mensualité', 'col'],
      ['Intérêts', 'col'],
      ['Assurance', 'col'],
      ['Capital remboursé', 'col'],
      ['Capital restant dû', 'col'],
    ]);
    expect(Array.from(tables, (table) => table.querySelectorAll('tbody tr').length)).toEqual([12, 12, 1]);
    const firstRow = tables[0].querySelector<HTMLTableRowElement>('tbody tr')!;
    expect(firstRow.querySelector('th')?.scope).toBe('row');
    expect(Array.from(firstRow.cells, (cell) => cell.textContent)).toEqual([
      '1', '1 000,01 €', '0,10 €', '0,10 €', '999,81 €', '24 000,09 €',
    ]);
    expect(Array.from(tables[0].querySelector<HTMLTableRowElement>('tfoot tr')!.cells, (cell) => cell.textContent)).toEqual([
      'Total annuel', '12 000,12 €', '1,20 €', '1,20 €', '11 997,72 €', '22 900,09 €',
    ]);
    expect(tables[2].querySelector('tbody th')?.textContent).toBe('25');
    expect(tables[0].closest('[role="region"]')?.getAttribute('tabindex')).toBe('0');
  });

  it('replaces prior schedules and clears them for null or empty entries', () => {
    const container = document.createElement('div');
    attachSchedule(container);
    const entry = { month: 1, payment: 10, interest: 0, insurance: 0, principal: 10, remainingBalance: 0 };
    publish(container, [entry, { ...entry, month: 2 }]);
    publish(container, [entry]);
    expect(container.querySelectorAll('tbody tr')).toHaveLength(1);
    publish(container, null);
    expect(container.childElementCount).toBe(0);
    publish(container, [entry]);
    publish(container, []);
    expect(container.childElementCount).toBe(0);
  });

  it('renders a 20-year simulation and clears its schedule when the form changes', () => {
    const root = document.createElement('main');
    renderApp(root);
    for (const [name, value] of Object.entries({
      price: '240000', downPayment: '40000', monthlyIncome: '5000',
      years: '20', annualRatePercent: '0', annualInsuranceRatePercent: '0.3',
    })) {
      root.querySelector<HTMLInputElement>(`[name="${name}"]`)!.value = value;
    }
    root.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    const schedule = root.querySelector('#schedule')!;
    expect(schedule.querySelectorAll('details')).toHaveLength(20);
    expect(schedule.querySelectorAll('tbody tr')).toHaveLength(240);
    expect(schedule.querySelector<HTMLTableRowElement>('tbody tr')!.cells[3].textContent).toBe('50,00 €');
    expect(schedule.querySelector<HTMLTableRowElement>('tfoot tr')!.cells[3].textContent).toBe('600,00 €');
    root.querySelector<HTMLInputElement>('[name="price"]')!.dispatchEvent(new Event('input'));
    expect(schedule.childElementCount).toBe(0);
  });
});
