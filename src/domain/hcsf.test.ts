import { describe, expect, it } from 'vitest';
import { checkHcsf, debtRatio } from './hcsf';

describe('debtRatio', () => {
  it('returns the debt ratio as a percentage rounded to two decimals', () => {
    expect(debtRatio(1, 3)).toBe(33.33);
  });

  it('rejects a monthly income that is zero or negative', () => {
    expect(() => debtRatio(500, 0)).toThrow(RangeError);
    expect(() => debtRatio(500, -1)).toThrow(RangeError);
  });
});

describe('checkHcsf', () => {
  it('accepts a debt ratio of 35% and a duration of 25 years', () => {
    expect(checkHcsf(350, 1_000, 25)).toEqual([]);
  });

  it('reports a debt ratio just above 35% even when rounded to 35%', () => {
    expect(debtRatio(350.01, 1_000)).toBe(35);
    expect(checkHcsf(350.01, 1_000, 25)).toEqual([
      'Le taux d’endettement dépasse 35 %.',
    ]);
  });

  it('reports a debt ratio above 35%', () => {
    expect(checkHcsf(350.1, 1_000, 25)).toEqual([
      'Le taux d’endettement dépasse 35 %.',
    ]);
  });

  it('reports a duration above 25 years', () => {
    expect(checkHcsf(350, 1_000, 25.1)).toEqual([
      'La durée du prêt dépasse 25 ans.',
    ]);
  });

  it('returns both violations when both limits are exceeded', () => {
    expect(checkHcsf(400, 1_000, 30)).toEqual([
      'Le taux d’endettement dépasse 35 %.',
      'La durée du prêt dépasse 25 ans.',
    ]);
  });
});
