import { describe, expect, it } from 'vitest';
import { renderApp } from './app';

describe('renderApp', () => {
  it('renders the French application heading and introduction', () => {
    const root = document.createElement('main');

    renderApp(root);

    expect(root.querySelector('h1')?.textContent).toBe(
      'Simulateur de crédit immobilier',
    );
    expect(root.querySelector('p')?.textContent).toBe(
      'Estimez votre capacité d’emprunt et vos mensualités.',
    );
  });
});
