export interface LoanInput {
  price: number;
  downPayment: number;
  annualRatePercent: number;
  annualInsuranceRatePercent?: number;
  years: number;
}

export interface LoanScheduleEntry {
  month: number;
  payment: number;
  insurance: number;
  interest: number;
  principal: number;
  remainingBalance: number;
}

export interface LoanCalculation {
  borrowedAmount: number;
  monthlyPayment: number;
  monthlyInsurance: number;
  totalPaid: number;
  totalInterest: number;
  totalInsurance: number;
  schedule: LoanScheduleEntry[];
}

export type LoanInputErrorCode =
  | 'invalid-price'
  | 'invalid-down-payment'
  | 'invalid-annual-rate'
  | 'invalid-annual-insurance-rate'
  | 'invalid-duration';

export interface LoanInputError {
  code: LoanInputErrorCode;
}

export type LoanCalculationResult =
  | { ok: true; value: LoanCalculation }
  | { ok: false; error: LoanInputError };

const MAX_ANNUAL_RATE_PERCENT = 100;
const MAX_ANNUAL_INSURANCE_RATE_PERCENT = 5;
const MAX_YEARS = 50;
const MAX_PRICE_CENTS = Math.floor(Number.MAX_SAFE_INTEGER / 100);
const MAX_PRICE_CENTS_BIGINT = BigInt(MAX_PRICE_CENTS);

function decimalFraction(value: number): {
  numerator: bigint;
  denominator: bigint;
} {
  const [mantissa, exponent = '0'] = value.toString().split('e');
  const decimalPlaces = mantissa.includes('.')
    ? mantissa.length - mantissa.indexOf('.') - 1
    : 0;
  const scale = decimalPlaces - Number(exponent);
  let numerator = BigInt(mantissa.replace('.', ''));
  let denominator = 1n;

  if (scale > 0) {
    denominator = 10n ** BigInt(scale);
  } else if (scale < 0) {
    numerator *= 10n ** BigInt(-scale);
  }

  return { numerator, denominator };
}

function roundRatioHalfUp(numerator: bigint, denominator: bigint): bigint {
  const quotient = numerator / denominator;
  const remainder = numerator % denominator;
  return remainder * 2n >= denominator ? quotient + 1n : quotient;
}

function amountToCents(amount: number): bigint {
  const { numerator, denominator } = decimalFraction(amount);
  return roundRatioHalfUp(numerator * 100n, denominator);
}

function rateToMonthlyCents(
  amountCents: number,
  annualRatePercent: number,
): number {
  const { numerator, denominator } = decimalFraction(annualRatePercent);
  const cents = roundRatioHalfUp(
    BigInt(amountCents) * numerator,
    denominator * 1200n,
  );
  return Number(cents);
}

function roundHalfUp(amount: number): number {
  return Math.floor(amount + 0.5);
}

function greatestCommonDivisor(left: bigint, right: bigint): bigint {
  let a = left;
  let b = right;

  while (b !== 0n) {
    [a, b] = [b, a % b];
  }

  return a;
}

function exactAnnuityPaymentCents(
  amountCents: number,
  annualRatePercent: number,
  months: number,
): number {
  const principal = BigInt(amountCents);
  if (annualRatePercent === 0) {
    return Number(roundRatioHalfUp(principal, BigInt(months)));
  }

  const { numerator, denominator } = decimalFraction(annualRatePercent);
  let monthlyRateNumerator = numerator;
  let monthlyRateDenominator = denominator * 1200n;
  const divisor = greatestCommonDivisor(
    monthlyRateNumerator,
    monthlyRateDenominator,
  );
  monthlyRateNumerator /= divisor;
  monthlyRateDenominator /= divisor;

  const periodCount = BigInt(months);
  const growthNumerator =
    (monthlyRateDenominator + monthlyRateNumerator) ** periodCount;
  const growthDenominator = monthlyRateDenominator ** periodCount;
  const paymentNumerator =
    principal * monthlyRateNumerator * growthNumerator;
  const paymentDenominator =
    monthlyRateDenominator * (growthNumerator - growthDenominator);

  return Number(roundRatioHalfUp(paymentNumerator, paymentDenominator));
}

function roundAnnuityPaymentCents(
  amountCents: number,
  principalCents: number,
  annualRatePercent: number,
  months: number,
): number {
  const halfCentBoundary = Math.floor(amountCents) + 0.5;
  const roundingUncertainty =
    Number.EPSILON * Math.max(1, Math.abs(amountCents)) * 4;
  if (Math.abs(amountCents - halfCentBoundary) <= roundingUncertainty) {
    return exactAnnuityPaymentCents(
      principalCents,
      annualRatePercent,
      months,
    );
  }

  return roundHalfUp(amountCents);
}

function toAmount(cents: number): number {
  return cents / 100;
}

export function computeLoan(input: LoanInput): LoanCalculationResult {
  if (!Number.isFinite(input.price) || input.price <= 0) {
    return { ok: false, error: { code: 'invalid-price' } };
  }

  const priceCents = amountToCents(input.price);
  if (priceCents <= 0n || priceCents > MAX_PRICE_CENTS_BIGINT) {
    return { ok: false, error: { code: 'invalid-price' } };
  }

  if (
    !Number.isFinite(input.downPayment) ||
    input.downPayment < 0
  ) {
    return { ok: false, error: { code: 'invalid-down-payment' } };
  }

  const downPaymentCents = amountToCents(input.downPayment);
  if (downPaymentCents >= priceCents) {
    return { ok: false, error: { code: 'invalid-down-payment' } };
  }

  if (
    !Number.isFinite(input.annualRatePercent) ||
    input.annualRatePercent < 0 ||
    input.annualRatePercent > MAX_ANNUAL_RATE_PERCENT
  ) {
    return { ok: false, error: { code: 'invalid-annual-rate' } };
  }

  const annualInsuranceRatePercent = input.annualInsuranceRatePercent ?? 0;
  if (
    !Number.isFinite(annualInsuranceRatePercent) ||
    annualInsuranceRatePercent < 0 ||
    annualInsuranceRatePercent > MAX_ANNUAL_INSURANCE_RATE_PERCENT
  ) {
    return { ok: false, error: { code: 'invalid-annual-insurance-rate' } };
  }

  if (
    !Number.isInteger(input.years) ||
    input.years < 1 ||
    input.years > MAX_YEARS
  ) {
    return { ok: false, error: { code: 'invalid-duration' } };
  }

  const borrowedAmountCents = Number(priceCents - downPaymentCents);
  const months = input.years * 12;
  const monthlyRate = input.annualRatePercent / 1200;
  const monthlyInsuranceCents = rateToMonthlyCents(
    borrowedAmountCents,
    annualInsuranceRatePercent,
  );
  const zeroRatePaymentCents = borrowedAmountCents / months;
  const calculatedPaymentCents =
    monthlyRate === 0
      ? zeroRatePaymentCents
      : (borrowedAmountCents * monthlyRate) /
        -Math.expm1(-months * Math.log1p(monthlyRate));
  const baseMonthlyPaymentCents = Math.max(
    1,
    roundAnnuityPaymentCents(
      Math.max(calculatedPaymentCents, zeroRatePaymentCents),
      borrowedAmountCents,
      input.annualRatePercent,
      months,
    ),
  );
  const monthlyPaymentCents =
    baseMonthlyPaymentCents + monthlyInsuranceCents;

  let remainingBalanceCents = borrowedAmountCents;
  let totalPaidCents = 0;
  let totalInterestCents = 0;
  let totalInsuranceCents = 0;
  const schedule: LoanScheduleEntry[] = [];

  for (
    let month = 1;
    month <= months && remainingBalanceCents > 0;
    month += 1
  ) {
    const interestCents = rateToMonthlyCents(
      remainingBalanceCents,
      input.annualRatePercent,
    );
    const principalCents =
      month === months
        ? remainingBalanceCents
        : Math.min(
            remainingBalanceCents,
            Math.max(0, baseMonthlyPaymentCents - interestCents),
          );
    const paymentCents =
      principalCents + interestCents + monthlyInsuranceCents;
    remainingBalanceCents -= principalCents;

    schedule.push({
      month,
      payment: toAmount(paymentCents),
      insurance: toAmount(monthlyInsuranceCents),
      interest: toAmount(interestCents),
      principal: toAmount(principalCents),
      remainingBalance: toAmount(remainingBalanceCents),
    });
    totalPaidCents += paymentCents;
    totalInterestCents += interestCents;
    totalInsuranceCents += monthlyInsuranceCents;
  }

  return {
    ok: true,
    value: {
      borrowedAmount: toAmount(borrowedAmountCents),
      monthlyPayment: toAmount(monthlyPaymentCents),
      monthlyInsurance: toAmount(monthlyInsuranceCents),
      totalPaid: toAmount(totalPaidCents),
      totalInterest: toAmount(totalInterestCents),
      totalInsurance: toAmount(totalInsuranceCents),
      schedule,
    },
  };
}
