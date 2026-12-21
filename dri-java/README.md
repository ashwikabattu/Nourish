# DRI calculator: Java port

A Java 17 port of Nourish's daily-target engine, [`server/src/dri.ts`](../server/src/dri.ts). It covers the National Academies Dietary Reference Intakes for adults: 2023 energy (EER) equations, macronutrient ranges, and RDA/AI and upper limits for 14 vitamins and 15 minerals.

The TypeScript version is still the production code. This port exists to check it: the same rules are implemented twice, independently, and a shared set of test cases confirms that both give the same numbers.

## How the cross-check works

```
server/src/dri.ts ──(npm run dri:parity)──> parity/dri-cases.json <──(JUnit)── dri-java/
        │                                            │
        └── vitest: the file still matches dri.ts ───┘
```

- **`parity/dri-cases.json`**: TypeScript output for 88 people: every sex × activity level × age band edge (19, 30/31, 50/51, 70/71, 100), with heights and weights converted from inches and pounds, plus the smallest and largest bodies the API accepts. The largest ones hit the clamps on suggested calorie and carb goals.
- **`server/test/dri-parity.test.ts`** (vitest) fails if `dri.ts` changes and the fixture isn't regenerated.
- **`DriParityTest`** (JUnit) runs every case through the Java port and requires the result to match exactly: every calorie, gram, RDA, upper limit, `null` and BMI category, with no tolerance. It also checks nutrient names, units and notes.
- **`DriCalculatorTest`** (JUnit) is a line-by-line port of `server/test/dri.test.ts`, including the reference values from the USDA DRI Calculator, plus input validation and clamping.

Exact comparison works because both languages use IEEE 754 doubles, the port keeps the same order of operations, and JavaScript's `Math.round` and Java's `Math.round(double)` both round halves up.

**The check catches small mistakes.** Shifting one EER coefficient by 0.5 kcal made 6 parity cases fail. Changing the magnesium age band from `age <= 30` to `age < 30` made 8 fail, even though no hand-written test in either language covers that boundary.

## Run it

```bash
cd dri-java && mvn verify            # JUnit 5: hand-written tests + 88 parity cases
cd server && npx vitest run test/dri-parity.test.ts
```

After changing a rule in `dri.ts`:

```bash
cd server && npm run dri:parity      # regenerate parity/dri-cases.json
cd ../dri-java && mvn verify         # now make the Java agree
```

The [DRI parity workflow](../.github/workflows/dri-parity.yml) runs both sides on every push or pull request that touches either implementation.

## Use it

```java
Recommendations r = DriCalculator.calculate(
        new Body(Sex.FEMALE, 21, 149.86, 40.37, ActivityLevel.LOW_ACTIVE));
r.calories();                 // 1908
r.macros().carbs();           // Range[min=215, max=310]
r.suggestedGoals();           // SuggestedGoals[calories=1908, protein=32, carbs=263, fat=58]
```

`Body` rejects the same inputs the API's Zod schema does: ages outside 19–100, heights outside 90–250 cm, and weights outside 25–300 kg. Like the TypeScript, it doesn't cover pregnancy or lactation.

No runtime dependencies. Tests use JUnit 5 only; the fixture is read with a small JSON reader in the test sources.
