import type { DurationComparison } from '../domain/comparison';

const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
const percent = new Intl.NumberFormat('fr-FR', {
  style: 'percent',
  maximumFractionDigits: 2,
});

export function renderComparison(container: HTMLElement, comparisons: DurationComparison[]): void {
  const heading = document.createElement('h2');
  heading.textContent = 'Comparaison des durées';
  const wrapper = document.createElement('div');
  wrapper.className = 'comparison-table-wrapper';
  wrapper.tabIndex = 0;
  wrapper.setAttribute('role', 'region');
  wrapper.setAttribute('aria-label', 'Comparaison des durées de prêt');
  const table = document.createElement('table');
  const caption = document.createElement('caption');
  caption.textContent = 'Comparaison des durées de prêt';
  const head = document.createElement('thead');
  const headerRow = document.createElement('tr');
  for (const label of ['Durée', ...comparisons.map(({ years }) => `${years} ans`)]) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = label;
    headerRow.append(cell);
  }
  head.append(headerRow);

  const body = document.createElement('tbody');
  const rows: [string, (comparison: DurationComparison) => string][] = [
    ['Mensualité assurance comprise', ({ monthlyPayment }) => euros.format(monthlyPayment)],
    ['Coût total du crédit', ({ totalCreditCost }) => euros.format(totalCreditCost)],
    ['Taux d’endettement', ({ debtRatio, warnings }) =>
      [percent.format(debtRatio / 100), ...warnings].join(' — ')],
  ];
  for (const [label, format] of rows) {
    const row = document.createElement('tr');
    const header = document.createElement('th');
    header.scope = 'row';
    header.textContent = label;
    row.append(header);
    for (const comparison of comparisons) {
      const cell = document.createElement('td');
      cell.textContent = format(comparison);
      row.append(cell);
    }
    body.append(row);
  }
  table.append(caption, head, body);
  wrapper.append(table);
  container.replaceChildren(heading, wrapper);
}
