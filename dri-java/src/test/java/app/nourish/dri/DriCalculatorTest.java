package app.nourish.dri;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import app.nourish.dri.Recommendations.Macros;
import app.nourish.dri.Recommendations.Range;
import app.nourish.dri.Recommendations.SuggestedGoals;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/** Hand-written tests, ported one-to-one from server/test/dri.test.ts. */
class DriCalculatorTest {

    private static final double LB = 0.45359237;
    private static final double IN = 2.54;

    /** Reference output from the USDA DRI Calculator for this exact person (4 ft 11 in, 89 lb). */
    private static final Body USDA_EXAMPLE = new Body(Sex.FEMALE, 21, 59 * IN, 89 * LB, ActivityLevel.LOW_ACTIVE);

    private static Double[] valueOf(List<Nutrient> list, String key) {
        Nutrient n = list.stream().filter(x -> x.key().equals(key)).findFirst()
                .orElseThrow(() -> new AssertionError("missing " + key));
        return new Double[] {n.amount(), n.upperLimit()};
    }

    private static Double[] pair(Double amount, Double upperLimit) {
        return new Double[] {amount, upperLimit};
    }

    @Test
    @DisplayName("matches the USDA calculator for energy, BMI, and macronutrients")
    void usdaEnergyBmiMacros() {
        Recommendations r = DriCalculator.calculate(USDA_EXAMPLE);
        assertEquals(1908, r.calories());
        assertEquals(18, Math.round(r.bmi().value()));
        assertEquals("Underweight", r.bmi().category());
        assertEquals(new Macros(new Range(215, 310), 27, 32, new Range(42, 74), 1.1, 12, 2.7), r.macros());
    }

    @Test
    @DisplayName("matches the USDA calculator for vitamins and minerals")
    void usdaVitaminsMinerals() {
        Recommendations r = DriCalculator.calculate(USDA_EXAMPLE);
        assertArrayEquals(pair(700.0, 3000.0), valueOf(r.vitamins(), "vitaminA"));
        assertArrayEquals(pair(15.0, 100.0), valueOf(r.vitamins(), "vitaminD"));
        assertArrayEquals(pair(90.0, null), valueOf(r.vitamins(), "vitaminK"));
        assertArrayEquals(pair(400.0, 1000.0), valueOf(r.vitamins(), "folate"));
        assertArrayEquals(pair(425.0, 3500.0), valueOf(r.vitamins(), "choline"));
        assertArrayEquals(pair(1000.0, 2500.0), valueOf(r.minerals(), "calcium"));
        assertArrayEquals(pair(18.0, 45.0), valueOf(r.minerals(), "iron"));
        assertArrayEquals(pair(310.0, 350.0), valueOf(r.minerals(), "magnesium"));
        assertArrayEquals(pair(2600.0, null), valueOf(r.minerals(), "potassium"));
        assertArrayEquals(pair(1500.0, 2300.0), valueOf(r.minerals(), "sodium"));
        assertArrayEquals(pair(8.0, 40.0), valueOf(r.minerals(), "zinc"));
    }

    @Test
    @DisplayName("suggests goals in the middle of the carb and fat ranges, with protein at the RDA")
    void suggestedGoals() {
        assertEquals(new SuggestedGoals(1908, 32, 263, 58), DriCalculator.calculate(USDA_EXAMPLE).suggestedGoals());
    }

    @Test
    @DisplayName("uses male equations and values")
    void maleEquations() {
        Recommendations r = DriCalculator.calculate(new Body(Sex.MALE, 30, 178, 77, ActivityLevel.ACTIVE));
        // 1004.82 - 10.83*30 + 4.31*178 + 15.59*77
        assertEquals(Math.round(1004.82 - 324.9 + 767.18 + 1200.43), r.calories());
        assertEquals(62, r.macros().protein());
        assertEquals(3.7, r.macros().waterLiters());
        assertArrayEquals(pair(8.0, 45.0), valueOf(r.minerals(), "iron"));
        assertArrayEquals(pair(11.0, 40.0), valueOf(r.minerals(), "zinc"));
    }

    @Test
    @DisplayName("applies age bands")
    void ageBands() {
        Recommendations at40 = DriCalculator.calculate(new Body(Sex.FEMALE, 40, 165, 60, ActivityLevel.INACTIVE));
        Recommendations at60 = DriCalculator.calculate(new Body(Sex.FEMALE, 60, 165, 60, ActivityLevel.INACTIVE));
        Recommendations at75 = DriCalculator.calculate(new Body(Sex.FEMALE, 75, 165, 60, ActivityLevel.INACTIVE));

        assertEquals(320.0, valueOf(at40.minerals(), "magnesium")[0]);
        assertEquals(8.0, valueOf(at60.minerals(), "iron")[0]); // post-menopause
        assertArrayEquals(pair(1200.0, 2000.0), valueOf(at60.minerals(), "calcium"));
        assertEquals(1.5, valueOf(at60.vitamins(), "vitaminB6")[0]);
        assertEquals(20.0, valueOf(at75.vitamins(), "vitaminD")[0]);
        assertEquals(11, at60.macros().linoleicAcid());
        assertTrue(at75.calories() < at40.calories());
    }

    @Test
    @DisplayName("increases energy needs with activity level")
    void activityOrdering() {
        int previous = Integer.MIN_VALUE;
        for (ActivityLevel level : ActivityLevel.values()) {
            Body b = new Body(USDA_EXAMPLE.sex(), USDA_EXAMPLE.age(), USDA_EXAMPLE.heightCm(), USDA_EXAMPLE.weightKg(), level);
            int kcal = DriCalculator.calculate(b).calories();
            assertTrue(kcal > previous, level + " should need more energy than the level below it");
            previous = kcal;
        }
    }

    // ---- Java-only: the TypeScript gets these checks from the API's Zod schema ----

    @Test
    @DisplayName("clamps suggested goals to what the goals table accepts")
    void clampsGoals() {
        SuggestedGoals g = DriCalculator.calculate(new Body(Sex.MALE, 19, 250, 300, ActivityLevel.VERY_ACTIVE)).suggestedGoals();
        assertEquals(10000, g.calories());
        assertEquals(1000, g.carbs());
    }

    @Test
    @DisplayName("rejects people outside the range the equations cover")
    void validatesBody() {
        assertThrows(IllegalArgumentException.class, () -> new Body(Sex.FEMALE, 18, 165, 60, ActivityLevel.ACTIVE));
        assertThrows(IllegalArgumentException.class, () -> new Body(Sex.FEMALE, 101, 165, 60, ActivityLevel.ACTIVE));
        assertThrows(IllegalArgumentException.class, () -> new Body(Sex.FEMALE, 30, 89.9, 60, ActivityLevel.ACTIVE));
        assertThrows(IllegalArgumentException.class, () -> new Body(Sex.FEMALE, 30, 165, 300.1, ActivityLevel.ACTIVE));
        assertThrows(IllegalArgumentException.class, () -> new Body(Sex.FEMALE, 30, Double.NaN, 60, ActivityLevel.ACTIVE));
        assertThrows(NullPointerException.class, () -> new Body(null, 30, 165, 60, ActivityLevel.ACTIVE));
    }

    @Test
    @DisplayName("reads the API's identifiers for sex and activity level")
    void parsesIds() {
        assertEquals(ActivityLevel.LOW_ACTIVE, ActivityLevel.fromId("low_active"));
        assertEquals(Sex.MALE, Sex.fromId("male"));
        assertThrows(IllegalArgumentException.class, () -> ActivityLevel.fromId("sedentary"));
    }
}
