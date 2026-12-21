package app.nourish.dri;

import java.util.Objects;

/**
 * The person the recommendations are for.
 *
 * <p>The limits match the API's request validation ({@code server/src/validation.ts}): the DRI
 * equations here only apply to adults 19 and older, and pregnancy and lactation are not supported.
 *
 * @param age whole years, 19 to 100
 * @param heightCm 90 to 250
 * @param weightKg 25 to 300
 */
public record Body(Sex sex, int age, double heightCm, double weightKg, ActivityLevel activity) {

    public static final int MIN_AGE = 19;
    public static final int MAX_AGE = 100;
    public static final double MIN_HEIGHT_CM = 90;
    public static final double MAX_HEIGHT_CM = 250;
    public static final double MIN_WEIGHT_KG = 25;
    public static final double MAX_WEIGHT_KG = 300;

    public Body {
        Objects.requireNonNull(sex, "sex");
        Objects.requireNonNull(activity, "activity");
        if (age < MIN_AGE || age > MAX_AGE) {
            throw new IllegalArgumentException("Age must be between 19 and 100, got " + age);
        }
        if (!(heightCm >= MIN_HEIGHT_CM && heightCm <= MAX_HEIGHT_CM)) {
            throw new IllegalArgumentException("Height must be between 90 and 250 cm, got " + heightCm);
        }
        if (!(weightKg >= MIN_WEIGHT_KG && weightKg <= MAX_WEIGHT_KG)) {
            throw new IllegalArgumentException("Weight must be between 25 and 300 kg, got " + weightKg);
        }
    }
}
