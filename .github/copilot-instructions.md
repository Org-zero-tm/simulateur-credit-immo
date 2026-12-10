# Engineering and compliance standards

Set by the platform team. They apply to every contributor of this repository, human or agent.

## Product

- A French mortgage ("crédit immobilier") web application for a fictional bank. All data is fictional.
- User interface in French (fr-FR); amounts in euros, formatted with the French locale.

## Stack and layout

- Static web application: TypeScript and Vite. No backend, no runtime call to an external service, no cookie,
  no tracking, no analytics.
- `package.json` scripts: `npm test` (Vitest), `npm run build` (production build in `dist/`), optional `npm run lint`.
- Commit `package-lock.json`. Keep dependencies few and well known.
- Financial calculations live in pure, unit-tested functions, rounded to the cent.

## Quality gates (enforced by the ruleset on `main`)

- Every change reaches `main` through a pull request. Required: the `build-and-test` check (CI) and CodeQL code
  scanning results with no high or critical security alert.
- Every pull request adds tests for the behaviour it adds or fixes.
- One issue per pull request; link it with `Closes #<number>`.

## Security

- Never commit secrets, tokens, keys or personal data. Push protection blocks known secret formats.
- No `eval`, no `innerHTML` with user input; validate and bound every input.
- Accessibility: WCAG 2.1 AA (labels, keyboard navigation, contrast).

## Platform-owned files

- `.github/` (workflows, CODEOWNERS, these instructions) belongs to the platform team: do not modify it. If a change
  is needed there, open an issue labelled `platform`.
- Deployment: every push to `main` runs `.github/workflows/deploy.yml`. It builds `dist/`, attests the build
  provenance and deploys it to the `production` environment on Azure Static Web Apps, signing in to Azure with OpenID Connect (no stored secret).

## Public repository

- This repository is public. Never include internal URLs, links to private repositories or discussions, or code names
  in code, commits, issues or pull requests.
