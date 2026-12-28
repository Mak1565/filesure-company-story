"""Independent, source-specific Stage 2 audit (not production normalization).
Run: python3 verify_data.py [path/to/filings.json]
Uses exact decimal arithmetic and assertions against independently reviewed records.
"""
import collections
import datetime as dt
import hashlib
import json
from decimal import Decimal as D
from pathlib import Path
import sys

path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).with_name("filings.json")
raw = path.read_bytes()
digest = hashlib.sha256(raw).hexdigest()
assert digest == "ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c", "Source changed: investigate before using this audit"
data = json.loads(raw, parse_float=D, parse_int=D)
records = data["filings"]

def date(value):
    for fmt in ("%Y-%m-%d", "%d/%m/%Y"):
        try:
            return dt.datetime.strptime(value, fmt).date()
        except ValueError:
            continue
    raise ValueError(value)

def normalize(record):
    return dict(record, filed=date(record["filed"]).isoformat())

def start_year(fy):
    return int(fy[:4])

assert data["company"] == "Tarangini Packaging Private Limited"
assert len(records) == 19
assert data["note"] == "This company and every figure are made up."
groups = collections.defaultdict(list)
for index, rec in enumerate(records, start=1):
    groups[rec["id"]].append((index, normalize(rec)))
assert len(groups) == 18
duplicates = {key: value for key, value in groups.items() if len(value) > 1}
assert set(duplicates) == {"S1081"}
assert [v[0] for v in duplicates["S1081"]] == [7, 8]
assert duplicates["S1081"][0][1] == duplicates["S1081"][1][1]
unique = [value[0][1] for value in groups.values()]
forms = collections.Counter(r["form"] for r in records)
assert forms == {"Accounts":10,"Annual return":3,"Incorporation":1,"Share allotment":1,"Loan registered":1,"Director left":1,"Director joined":1,"Loan repaid":1}
accounts = collections.defaultdict(list)
for r in unique:
    if r["form"] == "Accounts":
        accounts[r["financial_year"]].append(r)
assert len(accounts) == 8
assert set(k for k,v in accounts.items() if len(v)>1) == {"2021-22"}
assert {r["id"] for r in accounts["2021-22"]} == {"S1166","S1171"}
primary = {}
for fy, candidates in accounts.items():
    if len(candidates) == 1:
        primary[fy] = candidates[0]
    else:
        revised = [r for r in candidates if r.get("note") == "Revised"]
        assert len(revised)==1 and revised[0]["filed"] > next(r["filed"] for r in candidates if r != revised[0])
        primary[fy] = revised[0]
factor = {"rupees":D("0.00001"), "lakhs":D(1), "crores":D(100)}
expected = {
    "2016-17":("S1014","18.4","-3.1"),
    "2017-18":("S1042","96.4","4.1"),
    "2018-19":("S1081","214.7","18.2"),
    "2019-20":("S1129","198.3","-22.6"),
    "2021-22":("S1171","412.9","29.8"),
    "2022-23":("S1204","638","54"),
    "2023-24":("S1239","8.91","0.77"),
    "2024-25":("S1266","1124.6","102.3"),
}
assert set(primary) == set(expected)
print("Source SHA-256:", digest)
print("Records:",len(records),"Unique IDs:",len(unique),"Primary accounts:",len(primary))
print("Forms:",dict(forms))
years = [f"{y}-{(y+1)%100:02d}" for y in range(2016,2025)]
print("FY | Source | Revenue (lakh) | Profit (lakh) | Margin (%) | YoY revenue (%; suspect marked)")
prev = None
for fy in years:
    if fy not in primary:
        print(f"{fy} | MISSING | — | — | — | —")
        prev = None
        continue
    r = primary[fy]
    revenue, profit = (r[k]*factor[r["unit"]] for k in ("revenue","profit"))
    assert (r["id"], revenue, profit) == (expected[fy][0], D(expected[fy][1]), D(expected[fy][2]))
    margin = profit/revenue*100
    yoy = "—" if prev is None else f"{(revenue/prev[1]-1)*100:.4f}"
    suspect = r["id"] == "S1239" or (prev is not None and prev[0]=="S1239")
    print(f"{fy} | {r['id']} | {revenue:.4f} | {profit:.4f} | {margin:.4f} | {yoy}{' (flagged)' if suspect else ''}")
    prev = (r["id"], revenue)
assert set(years)-set(primary)=={"2020-21"}
repayment = next(r for r in unique if r["id"]=="S1190")
loan = next(r for r in unique if r["id"]=="S1102")
assert repayment["lender"]==loan["lender"] and repayment["amount_inr"]==loan["amount_inr"]
assert repayment["filed"] < loan["filed"]
print("Loan chronology conflict:",repayment["filed"],"<",loan["filed"])
assert any(date(records[i]["filed"])>date(records[i+1]["filed"]) for i in range(len(records)-1))
print("Original source is not ordered by filing date.")
print("All source-specific audit checks passed.")
