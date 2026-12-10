import { checkHcsf, debtRatio } from '../domain/hcsf';
import type { Simulation } from './form';

const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
const percent = new Intl.NumberFormat('fr-FR', {
  style: 'percent',
  maximumFractionDigits: 2,
});

export function renderResults(container: HTMLElement, simulation: Simulation): void {
  const { loan, monthlyIncome, years } = simulation;
  const heading = document.createElement('h2');
  heading.textContent = 'Résultats de votre simulation';
  const list = document.createElement('dl');
  for (const [label, value] of [
    ['Mensualité', euros.format(loan.monthlyPayment)],
    ['Assurance emprunteur mensuelle', euros.format(loan.monthlyInsurance)],
    ['Assurance emprunteur totale', euros.format(loan.totalInsurance)],
    [
      'Coût total du crédit',
      euros.format(loan.totalInterest + loan.totalInsurance),
    ],
    ['Taux d’endettement', percent.format(debtRatio(loan.monthlyPayment, monthlyIncome) / 100)],
  ]) {
    const term = document.createElement('dt');
    term.textContent = label;
    const description = document.createElement('dd');
    description.textContent = value;
    list.append(term, description);
  }

  const content: HTMLElement[] = [heading, list];
  const violations = checkHcsf(loan.monthlyPayment, monthlyIncome, years);
  if (violations.length > 0) {
    const warning = document.createElement('div');
    warning.className = 'warning';
    const title = document.createElement('h3');
    title.textContent = 'Attention : limites HCSF dépassées';
    const items = document.createElement('ul');
    for (const violation of violations) {
      const item = document.createElement('li');
      item.textContent = violation;
      items.append(item);
    }
    warning.append(title, items);
    content.push(warning);
  }
  container.replaceChildren(...content);
}
