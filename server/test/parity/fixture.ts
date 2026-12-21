/**
 * Builds parity/dri-cases.json: the TypeScript DRI calculator's output for a grid of inputs.
 * The Java port (dri-java/) must reproduce every value in it, and dri-parity.test.ts checks
 * that the committed file still matches what dri.ts produces today.
 *
 * Regenerate after changing dri.ts:  cd server && npm run dri:parity
 */
import { fileURLToPath } from 'node:url';
import { calculateDri, type ActivityLevel, type Body, type Nutrient, type Sex } from '../../src/dri.js';

export const FIXTURE_PATH = fileURLToPath(new URL('../../../parity/dri-cases.json', import.meta.url));

const LB = 0.45359237;
const IN = 2.54;

const SEXES: Sex[] = ['female', 'male'];
const ACTIVITIES: ActivityLevel[] = ['inactive', 'low_active', 'active', 'very_active'];
// Both sides of every age band edge used by the rules (30/31, 50/51, 70/71), plus the limits.
const AGES = [19, 30, 31, 50, 51, 70, 71, 100];
// Fractional sizes from imperial units exercise the floating-point and rounding paths.
const SIZES: Pick<Body, 'heightCm' | 'weightKg'>[] = [
  { heightCm: 59 * IN, weightKg: 89 * LB }, // the USDA calculator example (4 ft 11 in, 89 lb)
  { heightCm: 165, weightKg: 60 },
  { heightCm: 178, weightKg: 77.3 },
  { heightCm: 70 * IN, weightKg: 185 * LB },
  { heightCm: 152.4, weightKg: 102.5 },
];

export function parityInputs(): Body[] {
  const inputs: Body[] = [];
  let i = 0;
  for (const sex of SEXES) {
    for (const activity of ACTIVITIES) {
      for (const age of AGES) {
        const size = SIZES[i++ % SIZES.length]!;
        inputs.push({ sex, age, activity, ...size });
      }
      // The extremes the API accepts. The largest hits the calorie and carb clamps in suggestedGoals.
      inputs.push({ sex, activity, age: 19, heightCm: 90, weightKg: 25 });
      inputs.push({ sex, activity, age: 100, heightCm: 250, weightKg: 300 });
      inputs.push({ sex, activity, age: 19, heightCm: 250, weightKg: 300 });
    }
  }
  return inputs;
}

/** [key, amount, upperLimit]: the values that vary by person, in output order. */
type NutrientValues = [string, number | null, number | null];
const values = (list: Nutrient[]): NutrientValues[] => list.map((n) => [n.key, n.amount, n.upperLimit]);
const catalog = (list: Nutrient[]) =>
  list.map(({ key, name, unit, note }) => (note === undefined ? { key, name, unit } : { key, name, unit, note }));

export function buildFixture(): string {
  const sample = calculateDri(parityInputs()[0]!);
  const cases = parityInputs().map((input) => {
    const r = calculateDri(input);
    return {
      input,
      expected: {
        bmi: r.bmi,
        calories: r.calories,
        macros: r.macros,
        suggestedGoals: r.suggestedGoals,
        vitamins: values(r.vitamins),
        minerals: values(r.minerals),
      },
    };
  });

  // One case per line keeps diffs readable when a rule changes.
  return [
    '{',
    `  "source": "server/src/dri.ts",`,
    `  "regenerate": "cd server && npm run dri:parity",`,
    `  "nutrientCatalog": ${JSON.stringify({ vitamins: catalog(sample.vitamins), minerals: catalog(sample.minerals) })},`,
    '  "cases": [',
    cases.map((c) => `    ${JSON.stringify(c)}`).join(',\n'),
    '  ]',
    '}',
    '',
  ].join('\n');
}
