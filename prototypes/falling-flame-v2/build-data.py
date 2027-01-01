"""Writes data.js for the prototype from data/build/tests.json. Run: python build-data.py"""
import csv, json, pathlib
root = pathlib.Path(__file__).resolve().parents[2]
tests = json.loads((root / "data/build/tests.json").read_text("utf8"))
tests = tests if isinstance(tests, list) else tests["tests"]
PLACE = {"PSI-98": 3, "PSI-99": 3, "PSI-100": 3, "PSI-26": 1, "PSI-25": 1, "PSI-107": 1, "PSI-102": 2, "PSI-101": 2}
CIR = {"PSI-69", "PSI-68", "PSI-39", "PSI-159", "PSI-10"}  # hardware field names the Combustion Integrated Rack
CLS = {"gas-jet": 0, "droplet": 1, "solid": 2, "smoke": 3}  # 4 = an entry in a solid-fuel table where nothing burned: airflow checks and one cleaning
INVERSE = {"csv_10_56.csv", "csv_159_51.csv"}  # "Flame Type: Inverse": the burner feeds oxygen into fuel, so the oxygen value is the jet's
raw = {}
def cell(t, col):
    """The source's own text, for the few values a number cannot hold."""
    f = t["source"]["file"]
    if f not in raw: raw[f] = list(csv.DictReader((root / "data/psi-snapshot" / f).open(encoding="utf8", errors="replace")))
    return (raw[f][t["source"]["row"] - 1].get(col) or "").strip()
def notes(t):
    o, p, b = "", t.get("pressure_note") or "", ""
    if t.get("o2_pct_min") is not None: o = f'{t["o2_pct_min"]:g} to {t["o2_pct_max"]:g}%'
    if not o and t["o2_pct"] is not None and cell(t, t["source"]["fields"].get("o2_pct")).startswith("~"): o = f'about {t["o2_pct"]:g}%'
    if t["investigation"] == "PSI-68" and p: p = f'{p.split(";")[0]} to {p.split()[-1]} atm'
    if t["investigation"] == "PSI-10" and t["pressure_kpa"] is None and cell(t, "pinit (atm)"): p = f'{float(cell(t, "pinit (atm)")):.2f} atm at the start'
    if t["investigation"] == "PSI-99" and cell(t, "Burn Time (s)") == "Insignificant": b = "Insignificant"
    return [o, "" if p == "0" else p, b]
survey = {}
def walk(x):
    if isinstance(x, dict):
        if isinstance(x.get("type"), str): survey.update({v: x["type"] for v in x.values() if isinstance(v, str) and v.startswith("PSI-")})
        for v in x.values(): walk(v)
    elif isinstance(x, list):
        for v in x: walk(v)
walk(json.loads((root / "data/psi-snapshot/survey.json").read_text("utf8")))
def pressure(t):
    """Two values the table lists and tests.json leaves empty (issue 38): 5 atm, and a starting pressure where no mean was taken."""
    if t["pressure_kpa"] is not None: return t["pressure_kpa"]
    if t["investigation"] == "PSI-39" and (t.get("pressure_note") or "").strip().startswith("5 atm"): return 506.6
    if t["investigation"] == "PSI-10" and cell(t, "pinit (atm)"): return round(float(cell(t, "pinit (atm)")) * 101.325, 2)
    return None
def outcome(t):
    said = t["outcome_raw"] or ""
    if t["outcome"] != "unknown" or not said.startswith("Hot ignition: No"): return t["outcome"]
    return "unclear" if said.endswith("FT") else "no-ignition"
rows = []
for t in tests:
    inv = t["investigation"]
    assert inv in PLACE or inv in CIR, inv
    assert survey[inv] == "Microgravity Investigation", t["id"]
    file, fuel, inverse = t["source"]["file"], t["fuel"], int(t["source"]["file"] in INVERSE)
    if inverse: assert cell(t, "Flame Type").lower() == "inverse", t["id"]
    kind = 4 if (fuel or "").startswith("Pre-test") or fuel == "SOOT Cleaning" else CLS[t["fuel_class"]]
    rows.append([PLACE.get(inv, 0), pressure(t), t["o2_pct"], t["id"], fuel, t["outcome_raw"], t["source"]["url"], kind, outcome(t), t["burn_time_s"], inverse, *notes(t)])
n = [sum(r[0] == i for r in rows) for i in range(4)]
assert n == [1029, 720, 117, 17] and len(rows) == 1883, n
full = [r for r in rows if r[1] is not None and r[2] is not None]
assert len(full) == 1009 and not [r for r in full if r[7] == 2]          # the story: no solid test has a full air record
assert max(r[2] for r in rows if r[7] == 2 and r[2] is not None) == 22.2
one = next(r for r in rows if r[3] == "PSI-69#202")  # the test shown on its own in the story
assert one[1:3] == [101.35, 21.0] and one[4] == "Methanol" and one[8] == "extinction" and one[9] == 19.5
assert cell(next(t for t in tests if t["id"] == "PSI-69#202"), "Visible flame extinction diameter; mm") == "1.42"
# the small details in the story
timed = [t["burn_time_s"] for t in tests if t["burn_time_s"]]
assert len(timed) == 547 and 4.5 * 3600 < sum(timed) < 5 * 3600
longest = max((r for r in rows if r[0] == 0 and r[9]), key=lambda r: r[9])
assert longest[9] == 304 and longest[8] == "self-extinguished"
aboard = {e["id"] for e in json.loads((root / "data/build/experiments.json").read_text("utf8")) if "International Space Station" in (e["platform"] or "")}
assert sum(t["investigation"] in aboard and PLACE.get(t["investigation"]) != 3 for t in tests) == 1866  # NASA lists the station for two of the cargo ship studies too
silicone = next(t for t in tests if t["id"] == "PSI-99#1")
assert [cell(silicone, k) for k in ("Material", "Samle Thickness ", "1-g Burn Length", "?-g Burn Length", "Burn Time (s)")] == ["Silicone", "0.27 mm", "Complete", "~ 0", "Insignificant"]
box = " ".join(t["fuel"] or "" for t in tests if t["investigation"] == "PSI-26")
assert all(w in box for w in ("PMMA sphere 2 cm", "candle", "SIBAL"))
assert [sum(r[7] == 2 and r[0] == p for r in rows) for p in (1, 3)] == [250, 13] and sum(r[7] == 4 for r in rows) == 5
assert max(r[2] for r in full) == 85 and max(r[2] for r in full if not r[10]) <= 40.5
near = [r for r in full if ((r[1] - 56.5) / 25) ** 2 + ((r[2] - 34) / 5) ** 2 <= 1]
assert len(near) == 42 and {r[7] for r in near} == {0, 1} and sum(r[10] for r in near) == 11, len(near)
moon = json.loads((root / "data/curated/moon.json").read_text("utf8"))
paper = [[p["name"], p["pressure_kpa"], p["o2_pct"]] for p in moon["paper_tests"]["points"]]
print(n, "plotted", sum(r[1] is not None and r[2] is not None for r in rows))
pathlib.Path(__file__).with_name("data.js").write_text("window.TESTS=" + json.dumps(rows, separators=(",", ":"), ensure_ascii=False) + ";\nwindow.PAPER=" + json.dumps({"url": moon["paper_tests"]["url"], "points": paper}) + ";\n", "utf8")
