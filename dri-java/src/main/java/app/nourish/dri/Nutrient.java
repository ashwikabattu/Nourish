package app.nourish.dri;

/**
 * One vitamin or mineral recommendation.
 *
 * @param amount the RDA, or the AI where no RDA is set; {@code null} when not determined
 * @param upperLimit the Tolerable Upper Intake Level; {@code null} when not determinable
 * @param note caveat shown with the value, or {@code null}
 */
public record Nutrient(String key, String name, Unit unit, Double amount, Double upperLimit, String note) {

    public enum Unit {
        G("g"),
        MG("mg"),
        MCG("mcg");

        private final String symbol;

        Unit(String symbol) {
            this.symbol = symbol;
        }

        public String symbol() {
            return symbol;
        }
    }
}
