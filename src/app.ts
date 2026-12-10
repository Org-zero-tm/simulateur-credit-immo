export function renderApp(root: HTMLElement): void {
  const section = document.createElement('section');
  section.className = 'welcome';

  const heading = document.createElement('h1');
  heading.textContent = 'Simulateur de crédit immobilier';

  const description = document.createElement('p');
  description.textContent =
    'Estimez votre capacité d’emprunt et vos mensualités.';

  section.append(heading, description);
  root.replaceChildren(section);
}
