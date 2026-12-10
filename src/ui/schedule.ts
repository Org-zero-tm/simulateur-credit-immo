import type { LoanScheduleEntry } from '../domain/loan';

const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });

function appendCell(row: HTMLTableRowElement, value: string, header = false): void {
  const cell = document.createElement(header ? 'th' : 'td');
  if (header) cell.setAttribute('scope', 'row');
  cell.textContent = value;
  row.append(cell);
}

function sum(entries: LoanScheduleEntry[], field: 'payment' | 'interest' | 'insurance' | 'principal'): number {
  return entries.reduce((cents, entry) => cents + Math.round(entry[field] * 100), 0) / 100;
}

function renderSchedule(container: HTMLElement, entries: LoanScheduleEntry[]): void {
  const heading = document.createElement('h2');
  heading.textContent = 'Tableau d’amortissement';
  const content: HTMLElement[] = [heading];

  for (let start = 0; start < entries.length; start += 12) {
    const year = start / 12 + 1;
    const yearEntries = entries.slice(start, start + 12);
    const details = document.createElement('details');
    details.open = year === 1;
    const summary = document.createElement('summary');
    summary.textContent = `Année ${year}`;

    const wrapper = document.createElement('div');
    wrapper.className = 'schedule-table-wrapper';
    wrapper.tabIndex = 0;
    wrapper.setAttribute('role', 'region');
    wrapper.setAttribute('aria-label', `Tableau d’amortissement, année ${year}`);
    const table = document.createElement('table');
    const caption = document.createElement('caption');
    caption.textContent = `Tableau d’amortissement — année ${year}`;
    const head = document.createElement('thead');
    const headerRow = document.createElement('tr');
    for (const label of ['Mois', 'Mensualité', 'Intérêts', 'Assurance', 'Capital remboursé', 'Capital restant dû']) {
      const cell = document.createElement('th');
      cell.scope = 'col';
      cell.textContent = label;
      headerRow.append(cell);
    }
    head.append(headerRow);
    const body = document.createElement('tbody');
    for (const entry of yearEntries) {
      const row = document.createElement('tr');
      appendCell(row, String(entry.month), true);
      for (const amount of [entry.payment, entry.interest, entry.insurance, entry.principal, entry.remainingBalance]) {
        appendCell(row, euros.format(amount));
      }
      body.append(row);
    }

    const foot = document.createElement('tfoot');
    const total = document.createElement('tr');
    appendCell(total, 'Total annuel', true);
    for (const field of ['payment', 'interest', 'insurance', 'principal'] as const) {
      appendCell(total, euros.format(sum(yearEntries, field)));
    }
    appendCell(total, euros.format(yearEntries[yearEntries.length - 1].remainingBalance));
    foot.append(total);
    table.append(caption, head, body, foot);
    wrapper.append(table);
    details.append(summary, wrapper);
    content.push(details);
  }
  container.replaceChildren(...content);
}

export function attachSchedule(container: HTMLElement): void {
  container.addEventListener('loan-schedule-change', (event: Event) => {
    const entries = (event as CustomEvent<LoanScheduleEntry[] | null>).detail;
    if (entries === null || entries.length === 0) {
      container.replaceChildren();
    } else {
      renderSchedule(container, entries);
    }
  });
}
