package app.nourish.dri;

import static app.nourish.dri.Nutrient.Unit.G;
import static app.nourish.dri.Nutrient.Unit.MCG;
import static app.nourish.dri.Nutrient.Unit.MG;

import app.nourish.dri.Recommendations.Bmi;
import app.nourish.dri.Recommendations.Macros;
import app.nourish.dri.Recommendations.Range;
import app.nourish.dri.Recommendations.SuggestedGoals;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;

/**
 * Dietary Reference Intake (DRI) calculator for adults (19+), following the National Academies
 * DRIs used by the USDA DRI Calculator for Healthcare Professionals.
 *
 * <ul>
 *   <li>Energy: 2023 Estimated Energy Requirement (EER) equations
 *   <li>Carbohydrate and fat: Acceptable Macronutrient Distribution Ranges (AMDR)
 *   <li>Protein: RDA of 0.8 g per kg body weight
 *   <li>Fiber: 14 g per 1,000 kcal
 *   <li>Vitamins and minerals: RDA (or AI where no RDA exists) and Tolerable Upper Intake Level
 * </ul>
 *
 * <p>This is a port of {@code server/src/dri.ts}, which stays the production implementation.
 * Every rule, constant and rounding step matches it line for line; {@code DriParityTest} checks
 * that both give identical output for the shared cases in {@code parity/dri-cases.json}.
 *
 * <p>Rounding: JavaScript's {@code Math.round} and Java's {@code Math.round(double)} both round
 * halves up (toward positive infinity), so they agree on every input, including {@code x.5}.
 */
public final class DriCalculator {

    private DriCalculator() {}

    /** EER coefficients: kcal/day = a + b*age + c*height(cm) + d*weight(kg). */
    private record Eer(double a, double b, double c, double d) {}

    private static final Map<Sex, Map<ActivityLevel, Eer>> EER = new EnumMap<>(Sex.class);

    static {
        Map<ActivityLevel, Eer> male = new EnumMap<>(ActivityLevel.class);
        male.put(ActivityLevel.INACTIVE, new Eer(753.07, -10.83, 6.5, 14.1));
        male.put(ActivityLevel.LOW_ACTIVE, new Eer(581.47, -10.83, 8.3, 14.94));
        male.put(ActivityLevel.ACTIVE, new Eer(1004.82, -10.83, 4.31, 15.59));
        male.put(ActivityLevel.VERY_ACTIVE, new Eer(-517.88, -10.83, 18.61, 25.84));

        Map<ActivityLevel, Eer> female = new EnumMap<>(ActivityLevel.class);
        female.put(ActivityLevel.INACTIVE, new Eer(584.9, -7.01, 5.72, 11.71));
        female.put(ActivityLevel.LOW_ACTIVE, new Eer(575.77, -7.01, 6.6, 12.14));
        female.put(ActivityLevel.ACTIVE, new Eer(710.25, -7.01, 6.54, 12.34));
        female.put(ActivityLevel.VERY_ACTIVE, new Eer(511.83, -7.01, 9.07, 12.56));

        EER.put(Sex.MALE, male);
        EER.put(Sex.FEMALE, female);
    }

    /** Estimated Energy Requirement in kcal/day, rounded to a whole number. */
    public static int estimatedEnergyRequirement(Body body) {
        Eer e = EER.get(body.sex()).get(body.activity());
        // Same operation order as the TypeScript, so the doubles round identically.
        return round(e.a() + e.b() * body.age() + e.c() * body.heightCm() + e.d() * body.weightKg());
    }

    public static Bmi bmi(double heightCm, double weightKg) {
        double value = weightKg / Math.pow(heightCm / 100, 2);
        String category = value < 18.5 ? "Underweight"
                : value < 25 ? "Healthy weight"
                : value < 30 ? "Overweight"
                : "Obesity";
        return new Bmi(Math.round(value * 10) / 10.0, category);
    }

    // ---- vitamins and minerals ----

    /** A rule gives a nutrient's value for a body; {@code null} means not determined. */
    private interface Rule extends Function<Body, Double> {}

    private static Rule bySex(double male, double female) {
        return b -> b.sex() == Sex.MALE ? male : female;
    }

    private static Rule always(Double n) {
        return b -> n;
    }

    private record NutrientDef(String key, String name, Nutrient.Unit unit, Rule amount, Rule upperLimit, String note) {
        NutrientDef(String key, String name, Nutrient.Unit unit, Rule amount, Rule upperLimit) {
            this(key, name, unit, amount, upperLimit, null);
        }

        Nutrient evaluate(Body b) {
            return new Nutrient(key, name, unit, amount.apply(b), upperLimit.apply(b), note);
        }
    }

    private static final String SUPPLEMENTS_AND_FORTIFIED = "Upper limit applies to supplements and fortified foods.";

    private static final List<NutrientDef> VITAMINS = List.of(
            new NutrientDef("vitaminA", "Vitamin A", MCG, bySex(900, 700), always(3000.0),
                    "Upper limit applies to preformed vitamin A (retinol) only."),
            new NutrientDef("vitaminC", "Vitamin C", MG, bySex(90, 75), always(2000.0)),
            new NutrientDef("vitaminD", "Vitamin D", MCG, b -> b.age() > 70 ? 20.0 : 15.0, always(100.0)),
            new NutrientDef("vitaminE", "Vitamin E", MG, always(15.0), always(1000.0), SUPPLEMENTS_AND_FORTIFIED),
            new NutrientDef("vitaminK", "Vitamin K", MCG, bySex(120, 90), always(null)),
            new NutrientDef("thiamin", "Thiamin (B1)", MG, bySex(1.2, 1.1), always(null)),
            new NutrientDef("riboflavin", "Riboflavin (B2)", MG, bySex(1.3, 1.1), always(null)),
            new NutrientDef("niacin", "Niacin (B3)", MG, bySex(16, 14), always(35.0), SUPPLEMENTS_AND_FORTIFIED),
            new NutrientDef("pantothenicAcid", "Pantothenic Acid (B5)", MG, always(5.0), always(null)),
            new NutrientDef("vitaminB6", "Vitamin B6", MG,
                    b -> b.age() <= 50 ? 1.3 : b.sex() == Sex.MALE ? 1.7 : 1.5, always(100.0)),
            new NutrientDef("biotin", "Biotin (B7)", MCG, always(30.0), always(null)),
            new NutrientDef("folate", "Folate (B9)", MCG, always(400.0), always(1000.0),
                    "Upper limit applies to folic acid from supplements and fortified foods."),
            new NutrientDef("vitaminB12", "Vitamin B12", MCG, always(2.4), always(null)),
            new NutrientDef("choline", "Choline", MG, bySex(550, 425), always(3500.0)));

    private static final List<NutrientDef> MINERALS = List.of(
            new NutrientDef("calcium", "Calcium", MG,
                    b -> b.age() > 70 ? 1200.0 : b.age() > 50 ? (b.sex() == Sex.MALE ? 1000.0 : 1200.0) : 1000.0,
                    b -> b.age() > 50 ? 2000.0 : 2500.0),
            new NutrientDef("chloride", "Chloride", G, b -> b.age() > 70 ? 1.8 : b.age() > 50 ? 2.0 : 2.3,
                    always(3.6)),
            new NutrientDef("chromium", "Chromium", MCG,
                    b -> b.age() > 50 ? (b.sex() == Sex.MALE ? 30.0 : 20.0) : b.sex() == Sex.MALE ? 35.0 : 25.0,
                    always(null)),
            new NutrientDef("copper", "Copper", MCG, always(900.0), always(10000.0)),
            new NutrientDef("fluoride", "Fluoride", MG, bySex(4, 3), always(10.0)),
            new NutrientDef("iodine", "Iodine", MCG, always(150.0), always(1100.0)),
            new NutrientDef("iron", "Iron", MG, b -> b.sex() == Sex.MALE || b.age() > 50 ? 8.0 : 18.0, always(45.0)),
            new NutrientDef("magnesium", "Magnesium", MG,
                    b -> b.age() <= 30 ? (b.sex() == Sex.MALE ? 400.0 : 310.0) : b.sex() == Sex.MALE ? 420.0 : 320.0,
                    always(350.0), "Upper limit applies to supplements only, not magnesium from food."),
            new NutrientDef("manganese", "Manganese", MG, bySex(2.3, 1.8), always(11.0)),
            new NutrientDef("molybdenum", "Molybdenum", MCG, always(45.0), always(2000.0)),
            new NutrientDef("phosphorus", "Phosphorus", MG, always(700.0), b -> b.age() > 70 ? 3000.0 : 4000.0),
            new NutrientDef("potassium", "Potassium", MG, bySex(3400, 2600), always(null)),
            new NutrientDef("selenium", "Selenium", MCG, always(55.0), always(400.0)),
            new NutrientDef("sodium", "Sodium", MG, always(1500.0), always(2300.0),
                    "2,300 mg is the Chronic Disease Risk Reduction intake: eating less than this lowers chronic disease risk."),
            new NutrientDef("zinc", "Zinc", MG, bySex(11, 8), always(40.0)));

    private static List<Nutrient> evaluate(List<NutrientDef> defs, Body body) {
        return defs.stream().map(d -> d.evaluate(body)).toList();
    }

    // ---- the full calculation ----

    public static Recommendations calculate(Body body) {
        int calories = estimatedEnergyRequirement(body);
        Range carbs = new Range(round((calories * 0.45) / 4), round((calories * 0.65) / 4));
        Range fat = new Range(round((calories * 0.2) / 9), round((calories * 0.35) / 9));
        int protein = round(0.8 * body.weightKg());
        boolean isMale = body.sex() == Sex.MALE;

        Macros macros = new Macros(
                carbs,
                round((14.0 * calories) / 1000),
                protein,
                fat,
                isMale ? 1.6 : 1.1,
                body.age() <= 50 ? (isMale ? 17 : 12) : isMale ? 14 : 11,
                isMale ? 3.7 : 2.7);

        // Carbs and fat aim for the middle of their ranges; protein targets the RDA, which is a minimum.
        SuggestedGoals goals = new SuggestedGoals(
                clamp(calories, 500, 10000),
                clamp(protein, 0, 1000),
                clamp(round((carbs.min() + carbs.max()) / 2.0), 0, 1000),
                clamp(round((fat.min() + fat.max()) / 2.0), 0, 1000));

        return new Recommendations(
                bmi(body.heightCm(), body.weightKg()),
                calories,
                macros,
                evaluate(VITAMINS, body),
                evaluate(MINERALS, body),
                goals);
    }

    private static int round(double n) {
        return Math.toIntExact(Math.round(n));
    }

    private static int clamp(int n, int min, int max) {
        return Math.min(max, Math.max(min, n));
    }
}
