# Simulateur de crédit immobilier

# Simulateur de crédit immobilier

A static French mortgage calculator for a fictional bank. All data is fictional.

## Development

- `npm install` installs the development dependencies.
- `npm run dev` starts the local development server.
- `npm test` runs the Vitest suite.
- `npm run lint` checks the source with ESLint.
- `npm run build` type-checks the project and builds the site into `dist/`.

The `#schedule` container emits a bubbling `loan-schedule-change` custom event
after a successful calculation. Its `detail` is the `LoanScheduleEntry[]` from
`computeLoan`; it is `null` when the current results are cleared after an edit.
The container is reserved for displaying the schedule.
The schedule is grouped into collapsible years, with annual payment, interest,
insurance and principal totals and the remaining balance at the end of each year.
After a successful simulation, a comparison shows the payment, total credit cost
and debt ratio for 15, 20 and 25 years using the same inputs.
