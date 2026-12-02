"""Build a private read-only scorecard from bounded SELECT exports. All dates are POS business dates."""
import argparse
import csv
import hashlib
import json
import math
from datetime import date, timedelta
from pathlib import Path

PRE = date(2026, 11, 2)
FIRST = date(2026, 11, 30)
CUT = date(2026, 12, 1)
METHOD = "weekday-gp-volume-control-v1"
NAMES = {1:"Allandale", 2:"Crown Isle", 3:"Quadra Village", 4:"Eagle Creek", 5:"Uptown",
         6:"Langford", 7:"Port Alberni", 8:"Hatley Park", 9:"Caddy Bay", 10:"Nanoose Bay",
         11:"Parksville", 12:"Royal Bay", 14:"Central Store"}


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(",", ":")).encode()).hexdigest()


def load(path):
    return json.loads(path.read_text())


def price(value):
    return None if value is None else float(value)


def load_period(folder, stores, start, end, offers):
    days, stability = {}, {}
    for store in stores:
        closures = {r["day"] for r in load(folder / f"close{store}.json") if r["files"] == 2
                    and r["sales"] is not None and r["eod"] is not None
                    and abs(float(r["sales"]) - float(r["eod"])) <= 1}
        for row in load(folder / f"stability{store}.json"):
            stability[store, row["sku"]] = row
        for row in load(folder / f"days{store}.json"):
            facts = row["days"]
            if len(facts) != (end-start).days + 1:
                raise ValueError(f"Unexpected date coverage for {store}/{row['sku']}")
            for offset, (units, net, cost, reasons) in enumerate(facts):
                day = start + timedelta(days=offset)
                flags = reasons.split(",") if reasons else []
                if str(day) not in closures:
                    flags.extend(["Missing or partial sales feed", "Store close unreconciled"])
                    if (units, net, cost) == (0, 0, 0):
                        units = net = cost = None
                for offer in offers["offers"].get(row["sku"], []):
                    if offer["start"] <= str(day) <= offer["end"]:
                        flags.append(offer["type"])
                if not offers["start"] <= str(day) <= offers["end"]:
                    flags.append("Offer coverage missing")
                gp = None if net is None or cost is None else round(net-cost, 2)
                days[store, row["sku"], day] = ([units, net, gp], sorted(set(flags)))
    return days, stability


def observation(days, key, day):
    return days.get((*key, day), ([None]*3, ["Missing or partial sales feed"]))


def profile(days, key):
    facts = [observation(days, key, PRE+timedelta(days=i)) for i in range(28)]
    weekdays = []
    for weekday in range(7):
        group = facts[weekday::7]
        valid = all(None not in values and "Missing or partial sales feed" not in flags for values, flags in group)
        weekdays.append({
            "mean": [sum(x[0][i] for x in group)/4 for i in range(3)] if valid else None,
            "flags": sorted({flag for _, flags in group for flag in flags})
        })
    clean = all(not flags and None not in vals for vals, flags in facts)
    weeks = [sum(x[0][0] for x in facts[i:i+7]) for i in range(0,28,7)] if clean else []
    return weekdays, weeks


def stable(history, through):
    if not history or not history["opening"] or float(history["opening"])<=0:
        return False
    return all(float(p)==float(history["opening"]) for day,p in history["events"] if day<=str(through) and p is not None) and all(p is not None for day,p in history["events"] if day<=str(through))


def fit(target, peer):
    # Scale-free weekly volume error. Require sales every week and enough volume.
    if not target or not peer or min(target+peer)<=0 or min(sum(target),sum(peer))<16:
        return math.inf
    return math.sqrt(sum((4*a/sum(target)-4*b/sum(peer))**2 for a,b in zip(target,peer))/4)


def freeze(folder, upload, offers, version):
    stores = list(NAMES)
    with upload.open(encoding="utf-8-sig",newline="") as file:
        intent = {}
        for row in csv.DictReader(file):
            sku = row["SKU"].strip()
            if sku in intent or not sku.isdigit():
                raise ValueError("Ambiguous SKU in upload")
            intent[sku] = float(row["Sold At"])
    days, history = load_period(folder, stores, PRE, CUT, offers)
    prices, peers = {}, {}
    for st in stores:
        prices.update({(st,r["sku"]):r for r in load(folder/f"prices{st}.json")})
        peers.update({(st,r["sku"]):r["peers"] for r in load(folder/f"candidates{st}.json")})
    packs = {r["sku"]:r["pack"] for r in load(folder/"packs.json")}
    profiles = {key:profile(days,key) for key in history}
    cohort = []
    for st in stores:
        for sku, intended in intent.items():
            key = st,sku
            p = prices.get(key,{})
            old,transition,new = (price(p.get(k)) for k in ("old","transition","new"))
            effective = None
            reason = "Missing or conflicting active POS price"
            if None not in (old,transition,new):
                if old!=intended and new==intended and transition in (old,new):
                    effective = str(FIRST if transition==new else CUT)
                    reason = ""
                elif old==transition==new:
                    reason = "Already at intended price" if new==intended else "POS price stayed unchanged"
                else:
                    reason = "POS sequence differs from upload"
            row = dict(store=st,sku=sku,name=p.get("name",sku),intended=intended,old=old,
                       transition=transition,new=new,effective=effective,reason=reason)
            if effective:
                weekday,weeks = profiles[key]
                row.update(weekdays=weekday,control=None)
                if stable(history.get(key), FIRST-timedelta(days=1)):
                    # Prefer the same SKU at another store. Fall back only to pre-shortlisted peers.
                    same = [(other,sku) for other in stores if other!=st and
                            (op:=prices.get((other,sku),{})).get("old") is not None and
                            op["old"]==op["transition"]==op["new"]]
                    for candidates in [same,[(st,s) for s in peers[key]]]:
                        matches = [(fit(weeks,profiles[c][1]),c) for c in candidates if c in profiles
                                   and packs.get(sku) and packs.get(sku)==packs.get(c[1])
                                   and stable(history.get(c), FIRST-timedelta(days=1))]
                        if matches and (best:=min(matches))[0]<=0.35:
                            error,control=best
                            row["control"]=dict(store=control[0],sku=control[1],error=round(error,4),
                                                weekdays=profiles[control][0],opening=float(history[control]["opening"]))
                            break
                else:
                    for w in weekday:
                        w["flags"]=sorted(set(w["flags"]+["Pre-period price unstable or unknown"]))
            cohort.append(row)
    spec=dict(version=version,method=METHOD,preStart=str(PRE),preEnd=str(FIRST-timedelta(days=1)),
              upload=upload.name,uploadHash=hashlib.sha256(upload.read_bytes()).hexdigest(),
              stores={str(k):v for k,v in NAMES.items()},cohort=cohort,offerSource=offers["source"])
    report=dict(spec=spec,fingerprint=digest(spec),asOf=str(FIRST-timedelta(days=1)),days=[])
    append(report, days, history, FIRST, CUT)
    return report


def append(report, days, history, start, end, closing=None):
    spec=report["spec"]
    if spec["method"]!=METHOD or digest(spec)!=report["fingerprint"]:
        raise ValueError("Frozen specification changed")
    if start!=date.fromisoformat(report["asOf"])+timedelta(days=1) or end<start:
        raise ValueError("Refresh must append consecutive, previously unreported days")
    for row in spec["cohort"]:
        if not row["effective"]:
            continue
        key=row["store"],row["sku"]
        for offset in range((end-start).days+1):
            day=start+timedelta(days=offset)
            if str(day)<row["effective"]:
                continue
            actual,flags=observation(days,key,day)
            complete = "Missing or partial sales feed" not in flags
            base=row["weekdays"][day.weekday()]
            flags=flags+["Baseline weekday · "+reason for reason in base["flags"]]
            if str(day)==row["effective"]:
                flags=flags+["Transition day • change time unknown"]
            if day>CUT and (closing is None or closing.get((*key,day))!=row["new"]):
                flags=flags+["Closing POS price changed or unavailable"]
            if any(d>str(CUT) and d<=str(day) and price(p)!=row["new"] for d,p in history.get(key,{}).get("events",[])) or key not in history:
                flags=flags+["Subsequent or unverified price"]
            control=row["control"]
            model=None
            if not control:
                flags=flags+["Weak or unavailable control"]
            else:
                ckey=control["store"],control["sku"]
                cvals,cflags=observation(days,ckey,day)
                typical=control["weekdays"][day.weekday()]["mean"]
                if day>CUT and (closing is None or closing.get((*ckey,day))!=control["opening"]):
                    flags=flags+["Control closing price changed or unavailable"]
                if cflags or not stable(history.get(ckey),day) or not history.get(ckey) or price(history[ckey]["opening"])!=control["opening"]:
                    flags=flags+["Control contaminated or unavailable"]
                if not typical or typical[0]<1 or cvals[0] is None or cvals[0]<=0:
                    flags=flags+["Weak control weekday"]
                if not flags and base["mean"] and None not in actual:
                    factor=cvals[0]/typical[0]
                    model=[x*factor for x in base["mean"]]
            report["days"].append(dict(store=key[0],sku=key[1],day=str(day),actual=actual,
                                       complete=complete,historical=base["mean"],model=model,flags=sorted(set(flags))))
    report["asOf"]=str(end)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source",type=Path)
    parser.add_argument("output",type=Path)
    parser.add_argument("--offers",type=Path,required=True)
    parser.add_argument("--upload",type=Path)
    parser.add_argument("--version")
    parser.add_argument("--previous",type=Path)
    parser.add_argument("--through",type=date.fromisoformat)
    args=parser.parse_args()
    offers=load(args.offers)
    if args.previous:
        report=load(args.previous)
        start=date.fromisoformat(report["asOf"])+timedelta(days=1)
        facts,history=load_period(args.source,NAMES,start,args.through,offers)
        closing={(store,r["sku"],date.fromisoformat(r["day"])):price(r["price"])
                 for store in NAMES for r in load(args.source/f"postprices{store}.json")}
        append(report,facts,history,start,args.through,closing)
    else:
        if not args.version or not args.upload:
            parser.error("A new freeze requires --version and --upload")
        report=freeze(args.source,args.upload,offers,args.version)
    with args.output.open("x") as file:
        json.dump(report,file,allow_nan=False,separators=(",",":"))


if __name__=="__main__":
    main()
