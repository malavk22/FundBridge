import { describe, expect, it } from 'vitest';
import { formatRupees, paiseFromApi, paiseToApi, rupeesToPaise } from './money';

describe('paiseFromApi and paiseToApi', () => {
  it('keep every digit above 2^53', () => {
    const big = '9007199254740993';

    expect(paiseFromApi(big)).toBe(9007199254740993n);
    expect(paiseToApi(paiseFromApi(big))).toBe(big);
    expect(Number(big).toString()).not.toBe(big); // what a normal number would have done
  });
});

describe('rupeesToPaise', () => {
  it('reads what a person types', () => {
    expect(rupeesToPaise('40000')).toBe(4_000_000n);
    expect(rupeesToPaise('12,50,000')).toBe(125_000_000n);
    expect(rupeesToPaise(' ₹ 1.5 ')).toBe(150n);
    expect(rupeesToPaise('40000.25')).toBe(4_000_025n);
    expect(rupeesToPaise('0')).toBe(0n);
  });

  it('keeps crore amounts exact', () => {
    expect(rupeesToPaise('25000,00,00,000')).toBe(25_000_000_000_000n); // 25,000 crore
    expect(rupeesToPaise('90071992547409.93')).toBe(9007199254740993n);
  });

  it('gives null for anything that is not an amount', () => {
    for (const bad of ['', 'abc', '-5', '1.234', '1e5', '1.2.3', '₹', '.5']) {
      expect(rupeesToPaise(bad), bad).toBeNull();
    }
  });

  it('gives null above what the API accepts (18 digits of paise)', () => {
    expect(rupeesToPaise('9999999999999999.99')).toBe(999_999_999_999_999_999n);
    expect(rupeesToPaise('10000000000000000')).toBeNull();
  });
});

describe('formatRupees', () => {
  it('writes lakh and crore like docs/08-pages.md', () => {
    expect(formatRupees(4_000_000_000n)).toBe('₹4 crore');
    expect(formatRupees(3_500_000_000n)).toBe('₹3.5 crore');
    expect(formatRupees(400_000_000n)).toBe('₹40 lakh');
    expect(formatRupees(10_000_000n)).toBe('₹1 lakh');
    expect(formatRupees(1_250_000_000n)).toBe('₹1.25 crore');
  });

  it('writes smaller amounts in rupees with Indian digit groups', () => {
    expect(formatRupees(1_250_000n)).toBe('₹12,500');
    expect(formatRupees(0n)).toBe('₹0');
    expect(formatRupees(9_999_900n)).toBe('₹99,999');
    expect(formatRupees(9_999_999n)).toBe('₹1 lakh'); // rounds up to a lakh
  });

  it('is exact for very big amounts', () => {
    expect(formatRupees(250_000_000_000_000n)).toBe('₹2,50,000 crore');
    expect(formatRupees(9_007_199_254_740_993n)).toBe('₹90,07,199.25 crore');
  });

  it('moves up to crore when rounding reaches 100 lakh', () => {
    expect(formatRupees(999_999_999n)).toBe('₹1 crore');
  });
});
