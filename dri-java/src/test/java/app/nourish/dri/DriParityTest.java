package app.nourish.dri;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.DynamicTest.dynamicTest;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;
import org.junit.jupiter.api.DynamicTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestFactory;

/**
 * The cross-check: runs every case in parity/dri-cases.json, which the TypeScript calculator
 * generated, through the Java port and requires identical output: every number, null and
 * category string, compared exactly (no tolerance).
 */
class DriParityTest {

    /** Maven sets this property; the default works when tests run from dri-java/. */
    private static final Path FIXTURE = Path.of(System.getProperty("dri.parity.file", "../parity/dri-cases.json"));

    @SuppressWarnings("unchecked")
    private static Map<String, Object> fixture() throws IOException {
        return (Map<String, Object>) Json.parse(Files.readString(FIXTURE, StandardCharsets.UTF_8));
    }

    @SuppressWarnings("unchecked")
    private static List<Map<String, Object>> cases() throws IOException {
        return (List<Map<String, Object>>) fixture().get("cases");
    }

    @TestFactory
    Stream<DynamicTest> javaMatchesTypeScriptForEveryCase() throws IOException {
        return cases().stream().map(c -> {
            @SuppressWarnings("unchecked")
            Map<String, Object> in = (Map<String, Object>) c.get("input");
            Body body = new Body(
                    Sex.fromId((String) in.get("sex")),
                    ((Double) in.get("age")).intValue(),
                    (Double) in.get("heightCm"),
                    (Double) in.get("weightKg"),
                    ActivityLevel.fromId((String) in.get("activity")));
            String name = String.format("%s, %d, %s cm, %s kg, %s",
                    in.get("sex"), body.age(), in.get("heightCm"), in.get("weightKg"), in.get("activity"));
            return dynamicTest(name, () -> assertEquals(c.get("expected"), toFixtureShape(DriCalculator.calculate(body))));
        });
    }

    @Test
    void coversAReasonableNumberOfCases() throws IOException {
        assertTrue(cases().size() >= 80, "fixture has only " + cases().size() + " cases");
    }

    @Test
    void nutrientNamesUnitsAndNotesMatch() throws IOException {
        Recommendations r = DriCalculator.calculate(new Body(Sex.FEMALE, 30, 165, 60, ActivityLevel.ACTIVE));
        Map<String, Object> expected = new LinkedHashMap<>();
        expected.put("vitamins", catalog(r.vitamins()));
        expected.put("minerals", catalog(r.minerals()));
        assertEquals(fixture().get("nutrientCatalog"), expected);
    }

    // ---- convert Java results to the same JSON tree the TypeScript wrote ----

    private static Map<String, Object> toFixtureShape(Recommendations r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("bmi", obj("value", r.bmi().value(), "category", r.bmi().category()));
        m.put("calories", num(r.calories()));
        Recommendations.Macros x = r.macros();
        m.put("macros", obj(
                "carbs", range(x.carbs()),
                "fiber", num(x.fiber()),
                "protein", num(x.protein()),
                "fat", range(x.fat()),
                "alphaLinolenicAcid", x.alphaLinolenicAcid(),
                "linoleicAcid", num(x.linoleicAcid()),
                "waterLiters", x.waterLiters()));
        Recommendations.SuggestedGoals g = r.suggestedGoals();
        m.put("suggestedGoals", obj(
                "calories", num(g.calories()), "protein", num(g.protein()),
                "carbs", num(g.carbs()), "fat", num(g.fat())));
        m.put("vitamins", values(r.vitamins()));
        m.put("minerals", values(r.minerals()));
        return m;
    }

    private static List<Object> values(List<Nutrient> list) {
        List<Object> out = new ArrayList<>();
        for (Nutrient n : list) out.add(Arrays.asList(n.key(), n.amount(), n.upperLimit()));
        return out;
    }

    private static List<Object> catalog(List<Nutrient> list) {
        List<Object> out = new ArrayList<>();
        for (Nutrient n : list) {
            Map<String, Object> m = obj("key", n.key(), "name", n.name(), "unit", n.unit().symbol());
            if (n.note() != null) m.put("note", n.note());
            out.add(m);
        }
        return out;
    }

    private static Map<String, Object> range(Recommendations.Range r) {
        return obj("min", num(r.min()), "max", num(r.max()));
    }

    /** JSON has one number type; the parser reads every number as a Double. */
    private static Double num(int n) {
        return (double) n;
    }

    private static Map<String, Object> obj(Object... kv) {
        Map<String, Object> m = new LinkedHashMap<>();
        for (int k = 0; k < kv.length; k += 2) m.put((String) kv[k], kv[k + 1]);
        return m;
    }
}
