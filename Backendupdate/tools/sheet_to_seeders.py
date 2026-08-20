#!/usr/bin/env python3
"""Build language-school seeder JSON from the "School Prices new2026" Google Sheet.

Only branches whose `approved_by` cell is filled in the `school_branch` tab are
exported; every other tab is filtered down to those same school/branch pairs.

A branch is additionally published (`is_active`) only when its `promo` row says
its prices were checked and compared with competitors. Unverified branches are
still seeded so no work is lost — they are just switched off until the promo tab
is completed. A school goes inactive when none of its branches are published.

Usage:
    python3 tools/sheet_to_seeders.py --sheet-id <google-sheet-id>
    python3 tools/sheet_to_seeders.py --xlsx /tmp/sheet.xlsx
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import urllib.request
from pathlib import Path

import openpyxl

REPO_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = REPO_ROOT / "database" / "seeders" / "data"

NOT_APPROVED = {"", "no", "none", "-", "n/a", "not yet", "pending"}

# City spellings in the sheet that differ from the `cities` table.
CITY_ALIASES = {
    "bournmouth": "Bournemouth",
    "san francisco berkeley": "Berkeley",
    "pairs": "Paris",
}

MEAL_PLANS = {
    "hb": "Halfboard",
    "fb": "Fullboard",
    "sc": "Self Catering",
    "halfboard": "Halfboard",
    "fullboard": "Fullboard",
    "self catering": "Self Catering",
}

BEDROOM_TYPES = {
    "single": "Single Room",
    "twin": "Twin Room",
    "double": "Twin Room",
    "triple": "Triple Room",
    "studio": "Studio",
    "private": "Private Room",
    "shared": "Shared Room",
}

BATHROOM_TYPES = {
    "shared": "Shared Bathroom",
    "private": "Private Bathroom",
    "ensuite": "Private Bathroom",
    "en-suite": "Private Bathroom",
}

DISCOUNT_TYPES = {
    "%": "percentage",
    "percent": "percentage",
    "percentage": "percentage",
    "fixed_amount": "flat",
    "fixed amount": "flat",
    "fixed": "flat",
    "flat": "flat",
    "amount": "flat",
    "cash": "flat",
    "£": "flat",
    "$": "flat",
    "€": "flat",
}

# Different contributors spelled the same accrediting body several ways.
ACCREDITATION_ALIASES = {
    "englishuk": "English UK",
    "english uk": "English UK",
    "equals": "Eaquals",
    "eaquals": "Eaquals",
    "ielts": "IELTS Test Centre",
    "ielts test centre": "IELTS Test Centre",
    "langaugecert": "LanguageCert",
    "languagecert": "LanguageCert",
    "trinity": "Trinity College London",
    "trinity college london exam": "Trinity College London",
    "international association of language center": "IALC",
    "ialc": "IALC",
}


def text(value) -> str:
    if value is None:
        return ""
    if isinstance(value, dt.datetime):
        return value.strftime("%Y-%m-%d")
    return re.sub(r"\s+", " ", str(value)).strip()


def blank(value) -> bool:
    return text(value) in {"", "-", "N/A", "n/a", "0000-00-00"}


def canon(value) -> str:
    """Loose key used to match the same school/branch across tabs."""
    return re.sub(r"[^a-z0-9]+", " ", text(value).lower()).strip()


def city_name(value) -> str:
    name = text(value)
    return CITY_ALIASES.get(name.lower(), name)


def number(value, cast=float):
    if blank(value):
        return None
    try:
        return cast(float(str(value).replace(",", "").strip()))
    except (TypeError, ValueError):
        return None


def money(value):
    return number(value) or 0


def whole(value):
    return number(value, int)


def label(value):
    """Fee/supplement names: contributors often typed 0 instead of leaving blank."""
    name = text(value)
    if blank(name) or number(name) == 0:
        return None
    return name


def iso_date(value):
    if isinstance(value, dt.datetime):
        return value.strftime("%Y-%m-%d")
    raw = text(value)
    if blank(raw):
        return None
    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%m/%d/%Y"):
        try:
            return dt.datetime.strptime(raw, fmt).strftime("%Y-%m-%d")
        except ValueError:
            continue
    return None


def sheet_date(value):
    """d/m/Y — the format LanguageSchoolBranchSeeder::parseSheetDate expects."""
    iso = iso_date(value)
    if not iso:
        return None
    return dt.datetime.strptime(iso, "%Y-%m-%d").strftime("%d/%m/%Y")


def download(sheet_id: str, destination: Path) -> Path:
    url = f"https://docs.google.com/spreadsheets/d/{sheet_id}/export?format=xlsx"
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(request, timeout=120) as response:
        destination.write_bytes(response.read())
    return destination


class Tab:
    """A worksheet addressed by header name instead of column index."""

    def __init__(self, worksheet):
        rows = list(worksheet.iter_rows(values_only=True))
        header = [text(cell) for cell in rows[0]]
        self.columns = {}
        for index, name in enumerate(header):
            if name and name not in self.columns:
                self.columns[name] = index
        self.rows = [row for row in rows[1:] if text(row[0])]

    def index(self, *names):
        for name in names:
            if name in self.columns:
                return self.columns[name]
        wanted = {canon(name) for name in names}
        for name, index in self.columns.items():
            if canon(name) in wanted:
                return index
        return None

    def get(self, row, *names):
        index = self.index(*names)
        if index is None or index >= len(row):
            return None
        return row[index]


def approved_branches(tab: Tab):
    """Approved rows keyed by (school, branch); sheet order is preserved."""
    approved = {}
    skipped = []
    for row in tab.rows:
        school = text(tab.get(row, "school_name_en", "school_name"))
        branch = text(tab.get(row, "branch"))
        approver = text(tab.get(row, "approved_by"))
        if not school or not branch:
            continue
        if approver.lower() in NOT_APPROVED:
            skipped.append((school, branch))
            continue
        approved[(canon(school), canon(branch))] = {
            "school": school,
            "branch": branch,
            "country": text(tab.get(row, "country")),
            "approved_by": approver,
            "row": row,
        }
    return approved, skipped


def accreditation_list(value):
    raw = text(value)
    if blank(raw):
        return []
    seen, out = set(), []
    for part in re.split(r"[,;]", raw):
        name = part.strip(" .;")
        if not name:
            continue
        name = ACCREDITATION_ALIASES.get(name.lower(), name)
        if name.lower() in seen:
            continue
        seen.add(name.lower())
        out.append(name)
    return out


def verified_branches(tab: Tab):
    """Branches whose promo row confirms prices were compared with competitors."""
    verified = set()
    for row in tab.rows:
        school = text(tab.get(row, "school_name_en", "school_name"))
        branch = text(tab.get(row, branch_column := "branch"))
        checked = text(tab.get(row, "checked and compared with competators?"))
        if school and checked.lower() == "yes":
            verified.add((canon(school), canon(branch)))
    return verified


def build_schools(approved):
    schools, order = {}, []
    for entry in approved.values():
        row = entry["row"]
        key = canon(entry["school"])
        if key not in schools:
            order.append(key)
            schools[key] = {
                "name_en": entry["school"],
                "name_ar": text(entry["tab"].get(row, "school_name_ar")) or None,
                "has_online": "no",
                "status": "inactive",
                "logo_hq_link": text(entry["tab"].get(row, "logo_HQ")) or None,
            }
        if entry["is_active"] == "yes":
            schools[key]["status"] = "active"
    return [schools[key] for key in order]


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--sheet-id")
    parser.add_argument("--xlsx")
    parser.add_argument("--out", default=str(DATA_DIR))
    args = parser.parse_args()

    if args.xlsx:
        workbook_path = Path(args.xlsx)
    elif args.sheet_id:
        workbook_path = download(args.sheet_id, Path("/tmp/school_prices.xlsx"))
    else:
        parser.error("pass --sheet-id or --xlsx")

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    workbook = openpyxl.load_workbook(workbook_path, data_only=True)
    branch_tab = Tab(workbook["school_branch"])
    promo_tab = Tab(workbook["promo"])
    approved, skipped = approved_branches(branch_tab)
    verified = verified_branches(promo_tab)

    for key, entry in approved.items():
        entry["tab"] = branch_tab
        entry["is_active"] = "yes" if key in verified else "no"

    schools = build_schools(approved)

    branches = []
    for entry in approved.values():
        row = entry["row"]
        branches.append({
            "school_en": entry["school"],
            "school_ar": text(branch_tab.get(row, "school_name_ar")) or None,
            "city": city_name(entry["branch"]),
            "country": entry["country"],
            "has_online": "no",
            "is_active": entry["is_active"],
            "about_en": text(branch_tab.get(row, "about_en")) or None,
            "about_ar": text(branch_tab.get(row, "about_ar")) or None,
            "accreditations": accreditation_list(branch_tab.get(row, "accreditations")),
            "close_from": sheet_date(branch_tab.get(row, "new_year_close_from")),
            "close_to": sheet_date(branch_tab.get(row, "new_year_close_to")),
            "logo_hq_link": text(branch_tab.get(row, "logo_HQ")) or None,
            "outside_image": text(branch_tab.get(row, "branch_outside_HQ")) or None,
            "any_1_image": text(branch_tab.get(row, "Branch_any1_HQ")) or None,
            "any_2_image": text(branch_tab.get(row, "Branch_any2_HQ")) or None,
            "any_3_image": text(branch_tab.get(row, "Branch_any3_HQ")) or None,
        })

    def approved_rows(tab: Tab, branch_column: str):
        for row in tab.rows:
            school = text(tab.get(row, "school_name_en", "school_name"))
            branch = text(tab.get(row, branch_column))
            entry = approved.get((canon(school), canon(branch)))
            if entry:
                yield entry, row

    courses_tab = Tab(workbook["courses_prices_and_fees"])
    courses = []
    for entry, row in approved_rows(courses_tab, "righton"):
        tiers = []
        for slot in range(1, 8):
            weeks = whole(courses_tab.get(row, f"w_cat{slot}"))
            fee = number(courses_tab.get(row, f"fees{slot}"))
            if weeks is None or fee is None:
                continue
            tiers.append({"week_category": weeks, "weekly_fee": fee})
        if not tiers:
            continue
        courses.append({
            "school_en": entry["school"],
            "city": city_name(entry["branch"]),
            "country": entry["country"],
            "course_type": text(courses_tab.get(row, "course_type")),
            "course_name_from_school": text(courses_tab.get(row, "course_name_from_school")),
            "hours_per_week": number(courses_tab.get(row, "hrs_ week")) or 0,
            "lessons_per_week": whole(courses_tab.get(row, "Lsn_ week")) or 0,
            "min_level": text(courses_tab.get(row, "min_ level")) or None,
            "min_age": whole(courses_tab.get(row, "min_ age")) or 16,
            "material_books_fee": money(courses_tab.get(row, "material_books_fee")),
            "registration_admin_fee": money(courses_tab.get(row, "regestration_admin_fee")),
            "mandatory_additional_fee_name": label(courses_tab.get(row, "name_mandatory_one_time")),
            "mandatory_additional_fee": money(courses_tab.get(row, "one_time_fee")),
            "mandatory_weekly_fee_name": label(courses_tab.get(row, "name_mandatory_weekly")),
            "mandatory_weekly_fee": money(courses_tab.get(row, "weekly_fees")),
            "weekly_start_date": iso_date(courses_tab.get(row, "weekly_start_date")),
            "weekly_end_date": iso_date(courses_tab.get(row, "weekly_end_date")),
            "upto_max": whole(courses_tab.get(row, "upto_max")),
            "tiers": tiers,
        })

    accommodation_tab = Tab(workbook["accommodation"])
    accommodations = []
    for entry, row in approved_rows(accommodation_tab, "branch"):
        meal = text(accommodation_tab.get(row, "meal")).lower()
        bedroom = text(accommodation_tab.get(row, "bedroom")).lower()
        bathroom = text(accommodation_tab.get(row, "bathroom")).lower()
        accommodations.append({
            "school_en": entry["school"],
            "city": city_name(entry["branch"]),
            "country": entry["country"],
            "accommodation_type": text(accommodation_tab.get(row, "acc_type")),
            "name": text(accommodation_tab.get(row, "name_of_acc")) or text(accommodation_tab.get(row, "acc_type")),
            "bedroom_type": BEDROOM_TYPES.get(bedroom, text(accommodation_tab.get(row, "bedroom"))),
            "bathroom_type": BATHROOM_TYPES.get(bathroom, text(accommodation_tab.get(row, "bathroom"))),
            "meal_plan": MEAL_PLANS.get(meal, text(accommodation_tab.get(row, "meal"))),
            "weekly_fee": money(accommodation_tab.get(row, "fee_week")),
            "admin_fee": money(accommodation_tab.get(row, "admin_fees")),
            "security_deposit": money(accommodation_tab.get(row, "security_deposit")),
            "min_age": whole(accommodation_tab.get(row, "min_age")) or 16,
            "under_18_supplement_fee": money(accommodation_tab.get(row, "under_18_supp_fee")),
            "summer_supplement_fee": money(accommodation_tab.get(row, "summer_supp_fee")),
            "summer_start_date": iso_date(accommodation_tab.get(row, "summer_start_date")),
            "summer_end_date": iso_date(accommodation_tab.get(row, "summer_end_date")),
            "winter_supplement_fee": money(accommodation_tab.get(row, "winter_supp_fee")),
            "winter_start_date": iso_date(accommodation_tab.get(row, "winter_start_date")),
            "winter_end_date": iso_date(accommodation_tab.get(row, "winter_end_date")),
            "other_supplement_name": label(accommodation_tab.get(row, "name_other_supp")),
            "other_supplement_fee": money(accommodation_tab.get(row, "other_supp_fees")),
            "other_start_date": iso_date(accommodation_tab.get(row, "other_start_date")),
            "other_end_date": iso_date(accommodation_tab.get(row, "other_end_date")),
        })

    pickup_tab = Tab(workbook["pickup"])
    pickups = []
    for entry, row in approved_rows(pickup_tab, "branch"):
        for slot in range(1, 10):
            location = text(pickup_tab.get(row, f"pickup_location_{slot}"))
            if blank(location):
                continue
            pickups.append({
                "school_en": entry["school"],
                "city": city_name(entry["branch"]),
                "country": entry["country"],
                "pickup_location": location,
                "fee": money(pickup_tab.get(row, f"fee_{slot}")),
            })

    promotions = []
    for entry, row in approved_rows(promo_tab, "branch"):
        promotion = {
            "school_name_en": entry["school"],
            "branch": city_name(entry["branch"]),
            "country": entry["country"],
            "cp_name": text(promo_tab.get(row, "cp_name")) or None,
            "cp_from": iso_date(promo_tab.get(row, "cp_from")),
            "cp_to": iso_date(promo_tab.get(row, "cp_to")),
            "cp_type": DISCOUNT_TYPES.get(text(promo_tab.get(row, "cp_type")).lower(), "percentage"),
            "cp_cat1": whole(promo_tab.get(row, "cp_ cat1")),
            "cp1": number(promo_tab.get(row, "cp1")),
            "cp_cat2": whole(promo_tab.get(row, "cp_ cat2")),
            "cp2": number(promo_tab.get(row, "cp2")),
            "cp_cat3": whole(promo_tab.get(row, "cp_ cat3")),
            "cp3": number(promo_tab.get(row, "cp3")),
            "name_of_acc": text(promo_tab.get(row, "name_of_acc")) or None,
            "ap_name": text(promo_tab.get(row, "ap_name")) or None,
            "ap_from": iso_date(promo_tab.get(row, "ap_from")),
            "ap_to": iso_date(promo_tab.get(row, "ap_to")),
            "ap_type": DISCOUNT_TYPES.get(text(promo_tab.get(row, "ap_type")).lower())
                       if not blank(promo_tab.get(row, "ap_type")) else None,
            "ap_cat1": whole(promo_tab.get(row, "ap_cat1")),
            "ap1": number(promo_tab.get(row, "ap1")),
            "ap_cat2": whole(promo_tab.get(row, "ap_cat2")),
            "ap2": number(promo_tab.get(row, "ap2")),
            "ap_cat3": whole(promo_tab.get(row, "ap_cat3")),
            "ap3": number(promo_tab.get(row, "ap3")),
        }

        has_course_promo = promotion["cp_name"] or promotion["cp1"] is not None
        has_acc_promo = promotion["name_of_acc"] and (promotion["ap_name"] or promotion["ap1"] is not None)
        if has_course_promo or has_acc_promo:
            promotions.append(promotion)

    outputs = {
        "language_school_schools.json": schools,
        "language_school_branches.json": branches,
        "language_school_courses.json": courses,
        "language_school_accommodations.json": accommodations,
        "language_school_pickups.json": pickups,
        "branch_and_accommodation_promotions.json": promotions,
    }

    for filename, payload in outputs.items():
        path = out_dir / filename
        path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"{filename}: {len(payload)} records -> {path}")

    print(f"\napproved branches: {len(approved)} (skipped {len(skipped)} unapproved rows)")

    live = [b for b in branches if b["is_active"] == "yes"]
    held = [b for b in branches if b["is_active"] != "yes"]
    print(f"published: {len(live)} branches / {sum(1 for s in schools if s['status'] == 'active')} schools")
    print(f"disabled (promo not checked against competitors): {len(held)} branches "
          f"/ {sum(1 for s in schools if s['status'] != 'active')} schools")
    for branch in held:
        print(f"  - {branch['school_en']} / {branch['city']}")

    seeded_branches = {(e["school"], city_name(e["branch"])) for e in approved.values()}
    missing = {
        "courses": sorted(seeded_branches - {(c["school_en"], c["city"]) for c in courses}),
        "accommodation": sorted(seeded_branches - {(a["school_en"], a["city"]) for a in accommodations}),
    }
    for section, pairs in missing.items():
        if pairs:
            print(f"\nno {section} rows for {len(pairs)} approved branches:")
            for school, branch in pairs:
                print(f"  - {school} / {branch}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
