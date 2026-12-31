"""Writes data.js for the prototype from data/build/tests.json. Run: python build-data.py"""
import json, pathlib
root = pathlib.Path(__file__).resolve().parents[2]
tests = json.loads((root / "data/build/tests.json").read_text("utf8"))
tests = tests if isinstance(tests, list) else tests["tests"]
PLACE = {"PSI-98": 3, "PSI-99": 3, "PSI-100": 3, "PSI-26": 1, "PSI-25": 1, "PSI-107": 1, "PSI-102": 2, "PSI-101": 2}
CIR = {"PSI-69", "PSI-68", "PSI-39", "PSI-159", "PSI-10"}  # hardware field names the Combustion Integrated Rack
CLS = {"gas-jet": 0, "droplet": 1, "solid": 2, "smoke": 3}
rows = []
for t in tests:
    inv = t["investigation"]
    assert inv in PLACE or inv in CIR, inv
    assert t["gravity"] == "micro-g", t["id"]
    rows.append([PLACE.get(inv, 0), t["pressure_kpa"], t["o2_pct"], t["id"], t["fuel"], t["outcome_raw"], t["source"]["url"], CLS[t["fuel_class"]], t["outcome"], t["burn_time_s"]])
n = [sum(r[0] == i for r in rows) for i in range(4)]
assert n == [1029, 720, 117, 17] and len(rows) == 1883, n
full = [r for r in rows if r[1] is not None and r[2] is not None]
assert len(full) == 986 and not [r for r in full if r[7] == 2]          # the story: no solid test has a full air record
assert max(r[2] for r in rows if r[7] == 2 and r[2] is not None) == 22.2
assert sum(r[7] == 2 and r[0] == 1 for r in rows) == 251
near = [r for r in full if ((r[1] - 56.5) / 25) ** 2 + ((r[2] - 34) / 5) ** 2 <= 1]
assert len(near) == 42 and {r[7] for r in near} == {0, 1}, len(near)
moon = json.loads((root / "data/curated/moon.json").read_text("utf8"))
paper = [[p["name"], p["pressure_kpa"], p["o2_pct"]] for p in moon["paper_tests"]["points"]]
print(n, "plotted", sum(r[1] is not None and r[2] is not None for r in rows))
pathlib.Path(__file__).with_name("data.js").write_text("window.TESTS=" + json.dumps(rows, separators=(",", ":"), ensure_ascii=False) + ";\nwindow.PAPER=" + json.dumps({"url": moon["paper_tests"]["url"], "points": paper}) + ";\n", "utf8")
