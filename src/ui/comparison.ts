import {
  compareDurations,
  type DurationComparison,
  type LoanComparisonInput,
} from '../domain/comparison';

const euros = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR',
});
const percent = new Intl.NumberFormat('fr-FR', {
  style: 'percent',
  maximumFractionDigits: 2,
});

export function renderComparison(
  container: HTMLElement,
  input: LoanComparisonInput,
): void {
  const result = compareDurations(input);
  if (!result.ok) {
    throw new RangeError(`Comparaison impossible : ${result.error.code}`);
  }

  const table = document.createElement('table');
  const caption = document.createElement('caption');
  caption.textContent = 'Comparaison des durées de remboursement';
  table.append(caption);

  const head = document.createElement('thead');
  const headerRow = document.createElement('tr');
  const emptyHeader = document.createElement('th');
  emptyHeader.scope = 'col';
  emptyHeader.textContent = 'Critère';
  headerRow.append(emptyHeader);
  for (const comparison of result.value) {
    const header = document.createElement('th');
    header.scope = 'col';
    header.textContent = durationLabel(comparison);
    headerRow.append(header);
  }
  head.append(headerRow);
  table.append(head);

  const body = document.createElement('tbody');
  appendRow(body, 'Mensualité (assurance incluse)', result.value, (item) =>
    euros.format(item.monthlyPayment),
  );
  appendRow(body, 'Coût total du crédit', result.value, (item) =>
    euros.format(item.totalCost),
  );
  appendRow(body, 'Taux d’endettement', result.value, (item) =>
    `${percent.format(item.debtRatio / 100)}${item.debtRatio > 35 ? ' — dépasse 35 %' : ''}`,
  );
  table.append(body);
  container.replaceChildren(table);
}

function durationLabel(comparison: DurationComparison): string {
  return comparison.years > 25
    ? `${comparison.years} ans — dépasse la limite HCSF de 25 ans`
    : `${comparison.years} ans`;
}

function appendRow(
  body: HTMLTableSectionElement,
  label: string,
  comparisons: DurationComparison[],
  format: (comparison: DurationComparison) => string,
): void {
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
