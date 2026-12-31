import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { bigIntToString, paiseSchema } from './money.js';

describe('paiseSchema', () => {
  it('turns a string of digits into a BigInt, also above 2^53', () => {
    expect(paiseSchema.parse('0')).toBe(0n);
    expect(paiseSchema.parse('2500000000000')).toBe(2500000000000n); // 25,000 crore rupees
    expect(paiseSchema.parse('9007199254740993')).toBe(9007199254740993n); // a number would give ...992
  });

  it('refuses everything that is not whole paise as a string', () => {
    for (const bad of [-1, 1.5, 100, '-1', '1.5', '1e9', ' 1', '', 'abc', null, '1'.repeat(19)]) {
      expect(paiseSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });

  it('accepts the biggest 18 digit amount', () => {
    expect(paiseSchema.parse('9'.repeat(18))).toBe(999999999999999999n);
  });
});

describe('bigIntToString', () => {
  it('lets res.json send a BigInt without losing digits', async () => {
    const app = express();
    app.set('json replacer', bigIntToString);
    app.get('/', (_req, res) => {
      res.json({ data: { amount: 9007199254740993n, name: 'x', nested: [{ n: 5n }], none: null } });
    });

    const res = await request(app).get('/');

    expect(res.body.data).toEqual({
      amount: '9007199254740993',
      name: 'x',
      nested: [{ n: '5' }],
      none: null,
    });
  });
});
