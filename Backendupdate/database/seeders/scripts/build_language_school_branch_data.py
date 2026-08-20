#!/usr/bin/env python3
"""Parse branch TSV and emit schools + branches JSON for seeders."""

from __future__ import annotations

import csv
import json
import re
import sys
from io import StringIO
from pathlib import Path

SCHOOL_ALIASES = {
    'bright school of english': 'Bright School Of English',
    'atlas language school': 'Atlas Language School',
    'anglo continental': 'Anglo Continental',
    'eurospeak language school': 'Eurospeak Language School',
    'central language school': 'Central Language School',
}

CITY_ALIASES = {
    'bournmouth': 'Bournemouth',
    'pairs': 'Paris',
}

INVALID_IMAGE_VALUES = {
    '',
    '-',
    'url expired',
    'more image not found',
    'more image not found ',
}


def normalize_school(name: str) -> str:
    key = re.sub(r'\s+', ' ', name.strip().lower())
    return SCHOOL_ALIASES.get(key, name.strip())


def normalize_city(city: str) -> str:
    city = re.sub(r'\s+', ' ', city.strip())
    key = city.lower()
    return CITY_ALIASES.get(key, city)


def normalize_country(code: str) -> str:
    return code.strip().upper()


def clean_text(value: str) -> str:
    return re.sub(r'\s+', ' ', value.strip().strip('"'))


def parse_bool_online(value: str) -> str:
    value = value.strip().lower()
    return 'yes' if value in ('yes', 'y', '1', 'true') else 'no'


def parse_accreditations(value: str) -> list[str]:
    value = clean_text(value)
    if not value:
        return []
    parts = re.split(r',(?![^()]*\))', value)
    return [clean_text(part) for part in parts if clean_text(part)]


def is_valid_image(value: str) -> bool:
    value = clean_text(value).lower()
    if value in INVALID_IMAGE_VALUES:
        return False
    if value.startswith('http://') or value.startswith('https://'):
        return True
    return False


def parse_row(cols: list[str]) -> dict | None:
    while len(cols) < 16:
        cols.append('')

    school = normalize_school(cols[0])
    city = normalize_city(cols[1])
    country = normalize_country(cols[2])

    if not school or not city or not country:
        return None

    return {
        'school_en': school,
        'school_ar': clean_text(cols[3]) or None,
        'city': city,
        'country': country,
        'has_online': parse_bool_online(cols[4]),
        'about_en': clean_text(cols[5]) or None,
        'about_ar': clean_text(cols[6]) or None,
        'accreditations': parse_accreditations(cols[7]),
        'close_from': clean_text(cols[8]) or None,
        'close_to': clean_text(cols[9]) or None,
        'logo_hq_link': clean_text(cols[10]) if is_valid_image(cols[10]) else None,
        'outside_image': clean_text(cols[11]) if is_valid_image(cols[11]) else None,
        'any_1_image': clean_text(cols[12]) if is_valid_image(cols[12]) else None,
        'any_2_image': clean_text(cols[13]) if is_valid_image(cols[13]) else None,
        'any_3_image': clean_text(cols[14]) if is_valid_image(cols[14]) else None,
    }


def merge_wrapped_tsv_lines(text: str) -> str:
    merged: list[str] = []

    for line in text.splitlines():
        if not line.strip():
            continue

        starts_new_row = bool(re.match(r'^[^\t]+\t[^\t]+\t[A-Z]{2}\t', line))

        if starts_new_row or not merged:
            merged.append(line)
            continue

        continuation = line.lstrip('\t').strip()
        if continuation:
            merged[-1] += ' ' + continuation

    return '\n'.join(merged)


def main() -> int:
    root = Path(__file__).resolve().parents[1]
    src = root / 'data' / 'language_school_branches_raw.tsv'
    branches_out = root / 'data' / 'language_school_branches.json'
    schools_out = root / 'data' / 'language_school_schools.json'

    if not src.exists():
        print(f'Missing {src}', file=sys.stderr)
        return 1

    branches: list[dict] = []
    schools: dict[str, dict] = {}

    normalized = merge_wrapped_tsv_lines(src.read_text(encoding='utf-8'))

    with csv.StringIO(normalized) as handle:
        reader = csv.reader(handle, delimiter='\t', quotechar='"')
        for line_no, cols in enumerate(reader, 1):
            if not cols or not cols[0].strip():
                continue
            if cols[0].strip().startswith('school_name'):
                continue
            row = parse_row(cols)
            if not row:
                continue
            branches.append(row)

            school_key = row['school_en']
            if school_key not in schools:
                schools[school_key] = {
                    'name_en': row['school_en'],
                    'name_ar': row['school_ar'],
                    'has_online': row['has_online'],
                    'logo_hq_link': row['logo_hq_link'],
                }
            else:
                if row['school_ar'] and not schools[school_key]['name_ar']:
                    schools[school_key]['name_ar'] = row['school_ar']
                if row['logo_hq_link'] and not schools[school_key]['logo_hq_link']:
                    schools[school_key]['logo_hq_link'] = row['logo_hq_link']
                if row['has_online'] == 'yes':
                    schools[school_key]['has_online'] = 'yes'

    schools_list = [schools[key] for key in sorted(schools)]

    branches_out.write_text(json.dumps(branches, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    schools_out.write_text(json.dumps(schools_list, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')

    print(f'Wrote {len(schools_list)} schools and {len(branches)} branches')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
