import { computeLoan, type LoanCalculation, type LoanInputErrorCode } from '../domain/loan';

export interface Simulation {
  loan: LoanCalculation;
  monthlyIncome: number;
  years: number;
  price: number;
  downPayment: number;
  annualRatePercent: number;
  annualInsuranceRatePercent: number;
}

type FieldName =
  | 'price'
  | 'downPayment'
  | 'monthlyIncome'
  | 'years'
  | 'annualRatePercent'
  | 'annualInsuranceRatePercent';

interface FieldDefinition {
  name: FieldName;
  label: string;
  min: string;
  max: string;
  step: string;
  error: string;
  defaultValue?: string;
}

const fields: FieldDefinition[] = [
  { name: 'price', label: 'Prix du bien (€)', min: '0.01', max: '1000000000', step: '0.01', error: 'Saisissez un prix entre 0,01 € et 1 000 000 000 €, au centime près.' },
  { name: 'downPayment', label: 'Apport personnel (€)', min: '0', max: '1000000000', step: '0.01', error: 'Saisissez un apport positif ou nul, inférieur au prix du bien, au centime près.' },
  { name: 'monthlyIncome', label: 'Revenu mensuel (€)', min: '0.01', max: '1000000000', step: '0.01', error: 'Saisissez un revenu entre 0,01 € et 1 000 000 000 €, au centime près.' },
  { name: 'years', label: 'Durée du prêt (années)', min: '1', max: '50', step: '1', error: 'Saisissez un nombre entier d’années entre 1 et 50.' },
  { name: 'annualRatePercent', label: 'Taux annuel (%)', min: '0', max: '100', step: '0.01', error: 'Saisissez un taux entre 0 et 100 %, avec deux décimales au maximum.' },
  { name: 'annualInsuranceRatePercent', label: 'Taux d’assurance emprunteur (% par an)', min: '0', max: '5', step: '0.01', error: 'Saisissez un taux d’assurance entre 0 et 5 %, avec deux décimales au maximum.', defaultValue: '0' },
];

const errorFields: Record<LoanInputErrorCode, FieldName> = {
  'invalid-price': 'price',
  'invalid-down-payment': 'downPayment',
  'invalid-annual-rate': 'annualRatePercent',
  'invalid-annual-insurance-rate': 'annualInsuranceRatePercent',
  'invalid-duration': 'years',
};

export function createSimulationForm(
  onSimulation: (simulation: Simulation) => void,
  onChange: () => void,
): HTMLFormElement {
  const form = document.createElement('form');
  form.noValidate = true;
  const inputs = new Map<FieldName, HTMLInputElement>();
  const errors = new Map<FieldName, HTMLElement>();

  for (const field of fields) {
    const wrapper = document.createElement('div');
    wrapper.className = 'field';
    const label = document.createElement('label');
    label.htmlFor = field.name;
    label.textContent = field.label;
    const input = document.createElement('input');
    input.id = field.name;
    input.name = field.name;
    input.type = 'number';
    input.required = true;
    input.min = field.min;
    input.max = field.max;
    input.step = field.step;
    input.value = field.defaultValue ?? '';
    input.setAttribute('aria-describedby', `${field.name}-error`);
    const error = document.createElement('span');
    error.id = `${field.name}-error`;
    error.className = 'field-error';
    error.setAttribute('aria-live', 'polite');
    input.addEventListener('input', () => {
      input.removeAttribute('aria-invalid');
      error.textContent = '';
      onChange();
    });
    inputs.set(field.name, input);
    errors.set(field.name, error);
    wrapper.append(label, input, error);
    form.append(wrapper);
  }

  const button = document.createElement('button');
  button.type = 'submit';
  button.textContent = 'Calculer';
  form.append(button);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    onChange();
    let firstInvalid: HTMLInputElement | undefined;
    for (const field of fields) {
      const input = inputs.get(field.name)!;
      const invalid = !input.validity.valid || !Number.isFinite(input.valueAsNumber);
      if (invalid) {
        input.setAttribute('aria-invalid', 'true');
      } else {
        input.removeAttribute('aria-invalid');
      }
      errors.get(field.name)!.textContent = invalid ? field.error : '';
      if (invalid && !firstInvalid) firstInvalid = input;
    }
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    const price = inputs.get('price')!.valueAsNumber;
    const downPayment = inputs.get('downPayment')!.valueAsNumber;
    const years = inputs.get('years')!.valueAsNumber;
    const monthlyIncome = inputs.get('monthlyIncome')!.valueAsNumber;
    const annualRatePercent = inputs.get('annualRatePercent')!.valueAsNumber;
    const annualInsuranceRatePercent =
      inputs.get('annualInsuranceRatePercent')!.valueAsNumber;
    const result = computeLoan({
      price,
      downPayment,
      years,
      annualRatePercent,
      annualInsuranceRatePercent,
    });

    if (!result.ok) {
      const name = errorFields[result.error.code];
      const input = inputs.get(name)!;
      input.setAttribute('aria-invalid', 'true');
      errors.get(name)!.textContent = fields.find((field) => field.name === name)!.error;
      input.focus();
      return;
    }
    onSimulation({
      loan: result.value,
      monthlyIncome,
      years,
      price,
      downPayment,
      annualRatePercent,
      annualInsuranceRatePercent,
    });
  });

  return form;
}
