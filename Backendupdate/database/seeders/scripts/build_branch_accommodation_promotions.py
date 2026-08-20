#!/usr/bin/env python3
"""Parse branch/accommodation promotion TSV (Google Sheet export) into JSON for seeders.

Expected header (flexible / quoted names OK):
school_name_en, branch, country, cp_name, cp_from, cp_to, cp_type,
cp_cat1, cp1, cp_cat2, cp2, cp_cat3, cp3,
name_of_acc, ap_name, ap_from, ap_to, ap_type,
ap_cat1, ap1, ap_cat2, ap2, ap_cat3, ap3
"""

from __future__ import annotations

import csv
import json
import re
import sys
from pathlib import Path


def clean_header(name: str) -> str:
    return re.sub(r"\s+", "", name.strip().strip('"').lower().replace("\n", ""))


HEADER_ALIASES = {
    "school_name_en": "school_name_en",
    "school_en": "school_name_en",
    "branch": "branch",
    "city": "branch",
    "country": "country",
    "cp_name": "cp_name",
    "cp_from": "cp_from",
    "cp_to": "cp_to",
    "cp_type": "cp_type",
    "cp_cat1": "cp_cat1",
    "cp1": "cp1",
    "cp_cat2": "cp_cat2",
    "cp2": "cp2",
    "cp_cat3": "cp_cat3",
    "cp3": "cp3",
    "name_of_acc": "name_of_acc",
    "ap_name": "ap_name",
    "ap_from": "ap_from",
    "ap_to": "ap_to",
    "ap_type": "ap_type",
    "ap_cat1": "ap_cat1",
    "ap1": "ap1",
    "ap_cat2": "ap_cat2",
    "ap2": "ap2",
    "ap_cat3": "ap_cat3",
    "ap3": "ap3",
}


def parse_number(value: str):
    value = (value or "").strip().strip('"')
    if value == "":
        return None
    try:
        num = float(value.replace(",", ""))
        return int(num) if num.is_integer() else num
    except ValueError:
        return value


def map_headers(raw_headers: list[str]) -> list[str]:
    mapped = []
    for h in raw_headers:
        key = clean_header(h)
        mapped.append(HEADER_ALIASES.get(key, key))
    return mapped


def main() -> int:
    if len(sys.argv) < 3:
        print("Usage: build_branch_accommodation_promotions.py <input.tsv> <output.json>", file=sys.stderr)
        return 1

    src = Path(sys.argv[1])
    dest = Path(sys.argv[2])

    with src.open(newline="", encoding="utf-8-sig") as fh:
        reader = csv.reader(fh, delimiter="\t")
        headers = map_headers(next(reader))
        rows = []
        for cols in reader:
            if not any((c or "").strip() for c in cols):
                continue
            while len(cols) < len(headers):
                cols.append("")
            row = {headers[i]: parse_number(cols[i]) if headers[i].endswith(("1", "2", "3")) or headers[i] in {
                "cp1", "cp2", "cp3", "ap1", "ap2", "ap3", "cp_cat1", "cp_cat2", "cp_cat3", "ap_cat1", "ap_cat2", "ap_cat3"
            } else (cols[i].strip().strip('"') or None) for i in range(len(headers))}
            # Keep numeric fields numeric even if alias missed
            for key in ("cp_cat1", "cp1", "cp_cat2", "cp2", "cp_cat3", "cp3", "ap_cat1", "ap1", "ap_cat2", "ap2", "ap_cat3", "ap3"):
                if key in row and isinstance(row[key], str):
                    row[key] = parse_number(row[key])
            rows.append(row)

    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps(rows, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(rows)} rows to {dest}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
