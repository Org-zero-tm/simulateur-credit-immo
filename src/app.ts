import { createSimulationForm } from './ui/form';
import { renderResults } from './ui/results';
import { attachSchedule } from './ui/schedule';
import { renderComparison } from './ui/comparison';
import { compareDurations } from './domain/comparison';
import type { LoanScheduleEntry } from './domain/loan';

export function renderApp(root: HTMLElement): void {
  const section = document.createElement('section');
  section.className = 'welcome';

  const heading = document.createElement('h1');
  heading.textContent = 'Simulateur de crédit immobilier';

  const description = document.createElement('p');
  description.textContent =
    'Estimez votre capacité d’emprunt et vos mensualités.';

  const results = document.createElement('section');
  results.setAttribute('aria-live', 'polite');
  results.setAttribute('aria-atomic', 'true');

  const comparison = document.createElement('section');
  comparison.id = 'comparison';

  const schedule = document.createElement('div');
  schedule.id = 'schedule';
  attachSchedule(schedule);
  const publishSchedule = (entries: LoanScheduleEntry[] | null): void => {
    schedule.dispatchEvent(new CustomEvent('loan-schedule-change', {
      bubbles: true,
      detail: entries,
    }));
  };
  let hasResults = false;
  const clearResults = (): void => {
    if (hasResults) {
      results.replaceChildren();
      comparison.replaceChildren();
      hasResults = false;
      publishSchedule(null);
    }
  };
  const form = createSimulationForm((simulation) => {
    renderResults(results, simulation);
    renderComparison(comparison, compareDurations(simulation));
    hasResults = true;
    publishSchedule(simulation.loan.schedule);
  }, clearResults);

  section.append(heading, description, form, results, comparison, schedule);
  root.replaceChildren(section);
}
