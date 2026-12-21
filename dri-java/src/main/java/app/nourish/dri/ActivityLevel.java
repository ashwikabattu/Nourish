package app.nourish.dri;

/** Physical activity level, as defined for the 2023 Estimated Energy Requirement equations. */
public enum ActivityLevel {
    INACTIVE("inactive"),
    LOW_ACTIVE("low_active"),
    ACTIVE("active"),
    VERY_ACTIVE("very_active");

    private final String id;

    ActivityLevel(String id) {
        this.id = id;
    }

    /** The identifier used by the TypeScript API, e.g. {@code "low_active"}. */
    public String id() {
        return id;
    }

    public static ActivityLevel fromId(String id) {
        for (ActivityLevel a : values()) {
            if (a.id.equals(id)) return a;
        }
        throw new IllegalArgumentException("Unknown activity level: " + id);
    }
}
