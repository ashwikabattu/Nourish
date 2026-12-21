package app.nourish.dri;

/** Biological sex, which selects the energy equation and several RDA values. */
public enum Sex {
    FEMALE("female"),
    MALE("male");

    private final String id;

    Sex(String id) {
        this.id = id;
    }

    /** The identifier used by the TypeScript API ({@code "female"} or {@code "male"}). */
    public String id() {
        return id;
    }

    public static Sex fromId(String id) {
        for (Sex s : values()) {
            if (s.id.equals(id)) return s;
        }
        throw new IllegalArgumentException("Unknown sex: " + id);
    }
}
