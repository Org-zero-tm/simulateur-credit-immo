import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '../app';
import type { LoanScheduleEntry } from '../domain/loan';

function setup(): HTMLElement {
  const root = document.createElement('main');
  document.body.append(root);
  renderApp(root);
  return root;
}

function fill(root: HTMLElement, values: Record<string, string>): void {
  for (const [name, value] of Object.entries(values)) {
    const input = root.querySelector<HTMLInputElement>(`input[name="${name}"]`)!;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

function submit(root: HTMLElement): void {
  root.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
}

const valid = {
  price: '240000',
  downPayment: '40000',
  monthlyIncome: '5000',
  years: '20',
  annualRatePercent: '0',
  annualInsuranceRatePercent: '0',
};

afterEach(() => {
  document.body.replaceChildren();
});

describe('simulation form', () => {
  it('associates French labels and live error descriptions with every input', () => {
    const root = setup();
    const inputs = root.querySelectorAll('input');
    expect(inputs).toHaveLength(6);
    expect(root.querySelector<HTMLInputElement>('#annualInsuranceRatePercent')?.value).toBe('0');
    expect(root.querySelector('label[for="annualInsuranceRatePercent"]')?.textContent)
      .toBe('Taux d’assurance emprunteur (% par an)');
    for (const input of inputs) {
      expect(root.querySelector(`label[for="${input.id}"]`)?.textContent).toBeTruthy();
      expect(root.querySelector(`#${input.getAttribute('aria-describedby')}`)?.getAttribute('aria-live')).toBe('polite');
    }
    submit(root);
    expect(root.querySelectorAll('[aria-invalid="true"]')).toHaveLength(5);
    expect(document.activeElement).toBe(inputs[0]);
    expect(root.querySelector('#price-error')?.textContent).toContain('Saisissez');
    expect(root.querySelector('[aria-live="polite"] h2')).toBeNull();
  });

  it('rejects invalid bounds, precision, duration and an excessive down payment', () => {
    const root = setup();
    fill(root, { ...valid, monthlyIncome: '0', years: '20.5', annualRatePercent: '101' });
    submit(root);
    expect(root.querySelectorAll('[aria-invalid="true"]')).toHaveLength(3);
    expect(root.querySelector('#monthlyIncome-error')?.textContent).toContain('revenu');
    fill(root, { ...valid, price: '240000.001' });
    submit(root);
    expect(root.querySelector('#price')?.getAttribute('aria-invalid')).toBe('true');
    fill(root, { ...valid, downPayment: '240000' });
    submit(root);
    expect(root.querySelector('#downPayment-error')?.textContent).toContain('inférieur au prix');
    expect(root.querySelector('#downPayment')?.getAttribute('aria-invalid')).toBe('true');
  });

  it('validates the insurance rate bounds and precision with a French message', () => {
    const root = setup();
    fill(root, { ...valid, annualInsuranceRatePercent: '5.01' });
    submit(root);
    expect(root.querySelector('#annualInsuranceRatePercent')?.getAttribute('aria-invalid'))
      .toBe('true');
    expect(root.querySelector('#annualInsuranceRatePercent-error')?.textContent)
      .toContain('entre 0 et 5 %');

    fill(root, { ...valid, annualInsuranceRatePercent: '0.001' });
    submit(root);
    expect(root.querySelector('#annualInsuranceRatePercent')?.getAttribute('aria-invalid'))
      .toBe('true');
    expect(root.querySelector('#annualInsuranceRatePercent-error')?.textContent)
      .toContain('deux décimales');
  });

  it('publishes the computed schedule and clears stale results and schedule on edit', () => {
    const root = setup();
    const listener = vi.fn();
    root.addEventListener('loan-schedule-change', listener);
    fill(root, valid);
    submit(root);
    const entries = (listener.mock.calls[0][0] as CustomEvent<LoanScheduleEntry[]>).detail;
    expect(entries).toHaveLength(240);
    expect(entries[0].payment).toBe(833.33);
    expect(entries[0].insurance).toBe(0);
    expect(root.querySelector('#schedule')).not.toBeNull();
    expect(root.textContent).toContain('Résultats de votre simulation');
    fill(root, { monthlyIncome: '4000' });
    expect(root.textContent).not.toContain('Résultats de votre simulation');
    expect((listener.mock.calls[1][0] as CustomEvent<null>).detail).toBeNull();
  });
});
