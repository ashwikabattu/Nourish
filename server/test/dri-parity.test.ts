import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { calculateDri } from '../src/dri.js';
import { buildFixture, FIXTURE_PATH, parityInputs } from './parity/fixture.js';

// parity/dri-cases.json is the contract between this calculator and the Java port in dri-java/.
// If this fails after a change to dri.ts, run `npm run dri:parity`, then make the Java pass too.
describe('DRI parity fixture', () => {
  it('matches what dri.ts produces today', () => {
    expect(readFileSync(FIXTURE_PATH, 'utf8')).toBe(buildFixture());
  });

  it('covers every sex, activity level, and age band, and the goal clamps', () => {
    const inputs = parityInputs();
    expect(new Set(inputs.map((b) => `${b.sex}/${b.activity}`)).size).toBe(8);
    expect(new Set(inputs.map((b) => b.age))).toEqual(new Set([19, 30, 31, 50, 51, 70, 71, 100]));
    expect(inputs.some((b) => calculateDri(b).calories > 10000)).toBe(true);
  });
});
