"""Extract only SELECT results via psql using the caller's read-only PG connection."""
import argparse
import csv
import json
import re
import subprocess
from datetime import date, timedelta
from pathlib import Path

from scorecard import CUT, NAMES, PRE, load


def query(name, store, skus, start, end):
    if not skus or not all(re.fullmatch(r"[0-9]+",sku) for sku in skus):
        raise ValueError("Expected numeric Stellar supplier SKUs")
    query_text=(Path(__file__).parent/f"{name}.sql").read_text().strip().rstrip(";")
    query_text=query_text.replace(":skus",",".join(f"('{sku}')" for sku in sorted(skus)))
    query_text=query_text.replace(":store",str(int(store))).replace(":start",f"'{start.isoformat()}'").replace(":end",f"'{end.isoformat()}'")
    sql="begin read only; select coalesce(json_agg(t),'[]') from ("+query_text+"\n) t; rollback;"
    proc=subprocess.run(["psql","-X","-qAt","-v","ON_ERROR_STOP=1"],input=sql,text=True,check=True,capture_output=True)
    return json.loads(proc.stdout)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    source=parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--upload",type=Path)
    source.add_argument("--previous",type=Path)
    parser.add_argument("--through",type=date.fromisoformat,default=CUT)
    parser.add_argument("out",type=Path)
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=False)
    start=PRE
    if args.previous:
        previous=load(args.previous)
        start=date.fromisoformat(previous["asOf"])+timedelta(days=1)
        cohort=previous["spec"]["cohort"]
    else:
        with args.upload.open(encoding="utf-8-sig") as file:
            intent={row["SKU"].strip() for row in csv.DictReader(file)}
    all_ids=set()
    for store in NAMES:
        def export(name, ids):
            rows=query(name,store,ids,start,args.through)
            (args.out/f"{name}{store}.json").write_text(json.dumps(rows))
            return rows
        if args.previous:
            ids={r["sku"] for r in cohort if r["store"]==store and r["effective"]}
            ids.update(r["control"]["sku"] for r in cohort if r.get("control") and r["control"]["store"]==store)
        else:
            export("prices",intent)
            peers=export("candidates",intent)
            ids=intent | {s for row in peers for s in row["peers"]}
        export("close",ids)
        all_ids.update(ids)
        if args.previous:
            export("postprices",ids)
        export("stability",ids)
        export("days",ids)
    if not args.previous:
        (args.out/"packs.json").write_text(json.dumps(query("packs",1,all_ids,PRE,CUT)))


if __name__=="__main__":
    main()
