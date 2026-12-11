const MAX_DEBT_RATIO = 35;
const MAX_DURATION_YEARS = 25;

export function debtRatio(
  monthlyPayment: number,
  monthlyIncome: number,
): number {
  return Math.round(unroundedDebtRatio(monthlyPayment, monthlyIncome) * 100) / 100;
}

function unroundedDebtRatio(
  monthlyPayment: number,
  monthlyIncome: number,
): number {
  if (!Number.isFinite(monthlyIncome) || monthlyIncome <= 0) {
    throw new RangeError('Le revenu mensuel doit être supérieur à zéro.');
  }
  if (!Number.isFinite(monthlyPayment) || monthlyPayment < 0) {
    throw new RangeError('La mensualité doit être un nombre positif ou nul.');
  }

  return (monthlyPayment / monthlyIncome) * 100;
}

export function checkHcsf(
  monthlyPayment: number,
  monthlyIncome: number,
  durationYears: number,
): string[] {
  if (!Number.isFinite(durationYears) || durationYears <= 0) {
    throw new RangeError('La durée du prêt doit être supérieure à zéro.');
  }

  const violations: string[] = [];

  if (unroundedDebtRatio(monthlyPayment, monthlyIncome) > MAX_DEBT_RATIO) {
    violations.push('Le taux d’endettement dépasse 35 %.');
  }
  if (durationYears > MAX_DURATION_YEARS) {
    violations.push('La durée du prêt dépasse 25 ans.');
  }

  return violations;
}
