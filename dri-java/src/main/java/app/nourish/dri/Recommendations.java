package app.nourish.dri;

import java.util.List;

/** Everything {@link DriCalculator#calculate(Body)} returns; mirrors {@code Recommendations} in dri.ts. */
public record Recommendations(
        Bmi bmi,
        int calories,
        Macros macros,
        List<Nutrient> vitamins,
        List<Nutrient> minerals,
        SuggestedGoals suggestedGoals) {

    public Recommendations {
        vitamins = List.copyOf(vitamins);
        minerals = List.copyOf(minerals);
    }

    /** Body mass index, rounded to one decimal place, and its CDC category. */
    public record Bmi(double value, String category) {}

    /** An inclusive range in grams. */
    public record Range(int min, int max) {}

    /** Daily macronutrient targets. Grams unless noted. */
    public record Macros(
            Range carbs,
            int fiber,
            int protein,
            Range fat,
            double alphaLinolenicAcid,
            int linoleicAcid,
            double waterLiters) {}

    /** Daily goals derived from the recommendations, in the shape the goals table stores. */
    public record SuggestedGoals(int calories, int protein, int carbs, int fat) {}
}
