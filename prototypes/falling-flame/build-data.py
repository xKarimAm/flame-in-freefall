"""Writes data.js for the prototype from data/build/tests.json. Run: python build-data.py"""
import json, pathlib
root = pathlib.Path(__file__).resolve().parents[2]
tests = json.loads((root / "data/build/tests.json").read_text("utf8"))
tests = tests if isinstance(tests, list) else tests["tests"]
PLACE = {"PSI-98": 3, "PSI-99": 3, "PSI-100": 3, "PSI-26": 1, "PSI-25": 1, "PSI-107": 1, "PSI-102": 2, "PSI-101": 2}
CIR = {"PSI-69", "PSI-68", "PSI-39", "PSI-159", "PSI-10"}  # hardware field names the Combustion Integrated Rack
rows = []
for t in tests:
    inv = t["investigation"]
    assert inv in PLACE or inv in CIR, inv
    assert t["gravity"] == "micro-g", t["id"]
    rows.append([PLACE.get(inv, 0), t["pressure_kpa"], t["o2_pct"], t["id"], t["fuel"], t["outcome_raw"], t["source"]["url"]])
n = [sum(r[0] == i for r in rows) for i in range(4)]
assert n == [1029, 720, 117, 17] and len(rows) == 1883, n
print(n, "plotted", sum(r[1] is not None and r[2] is not None for r in rows))
pathlib.Path(__file__).with_name("data.js").write_text("window.TESTS=" + json.dumps(rows, separators=(",", ":"), ensure_ascii=False) + ";\n", "utf8")
