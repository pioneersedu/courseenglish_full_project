#!/usr/bin/env python3
import csv
import concurrent.futures
import re
import shutil
import ssl
import subprocess
import sys
import tempfile
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path


ROOT = Path(__file__).resolve().parent
# Prefer the fixed "schools images brocken urls" export when present.
SOURCE_FILE = ROOT / "schools_images_fixed.tsv"
if not SOURCE_FILE.exists():
    SOURCE_FILE = ROOT / "scholsimages.txt"
SCHOOL_DIR = ROOT / "school_images"
CITY_DIR = ROOT / "city_images"
FAIL_REPORT = ROOT / "failsreport.txt"
CITY_FAIL_REPORT = ROOT / "city_fails.txt"
SUCCESS_REPORT = ROOT / "sucess.txt"

TARGET_WIDTH = 1280
TARGET_HEIGHT = 800
TARGET_RATIO = TARGET_WIDTH / TARGET_HEIGHT
PHOTO_MIN_WIDTH = 600
PHOTO_MIN_HEIGHT = 375
LOGO_MIN_WIDTH = 140
LOGO_MIN_HEIGHT = 60
MAX_DOWNLOAD_BYTES = 45 * 1024 * 1024
DOWNLOAD_TIMEOUT = 18
MAX_WORKERS = 8

IMAGE_FIELDS = [
    ("logo", "logo", True),
    ("outside", "outside", False),
    ("any-1", "any-1", False),
    ("any-2", "any-2", False),
    ("any-3", "any-3", False),
]

CITY_URL_OVERRIDES = {
    "san diego": "https://commons.wikimedia.org/wiki/Special:Redirect/file/Skyline_of_San_Diego.jpg?width=1800",
    "auckland": "https://commons.wikimedia.org/wiki/Special:Redirect/file/Auckland_Skyline_383495.jpg?width=1800",
    "cheltenham": "https://commons.wikimedia.org/wiki/Special:Redirect/file/Cheltenham_Municipal_Offices.jpg?width=1800",
}

LOGO_URL_OVERRIDES = {
    "stafford house": "https://www.staffordhouse.com/wp-content/themes/staffhouse/img/logos/stafford_house_logo.svg",
    "future learning language school": "https://mei.ie/wp-content/uploads/2024/08/Logo-06-1.png",
    "islington centre for english": "https://img1.wsimg.com/isteam/ip/2ea2117f-3c9e-46dd-969d-fbfd913ac736/ICE_logo%202014.jpg",
    "bayswater": "https://d2zqc3k48kil1s.cloudfront.net/_nuxt/logo.CaZHVdEG.png",
    "central language school": "https://www.centrallanguageschool.com/wp-content/uploads/2025/03/cls-logo-colour.svg",
    "lsi": "https://www.lsi.edu/assets/logos/language_studies_international_logo.svg",
    "kings hall college": "https://kingshallcollege.co.uk/uc_files/image/resize/205/62/app_files/logo_finalpng_17330540625803951056364.png?vsig=ae18e7d0863d8a37833d983abd9d2ce0",
    "lewis school of english": "https://lewis-school.co.uk/wp-content/uploads/2018/03/50th-LOGO-improved-copy.png",
    "regent": "https://regent.org.uk/wp-content/uploads/2024/07/regent-logo-small.png",
    "suzanne sparrow plymouth language school": "https://www.sparrow.co.uk/wp-content/uploads/2016/06/Sparrow-Logo-to-use-in-docs-e1712671840576.jpg",
    "studio cambridge": "https://www.studiocambridge.co.uk/wp-content/uploads/2023/10/Studio-Cambridge-CMYK-Logo-1536x768.jpg",
    "inlingua": "https://commons.wikimedia.org/wiki/Special:Redirect/file/Inlingua_Cheltenham_logo.jpg?width=900",
    "the international school of english": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQqty_SCt01l2l5rtAW3Wh3MS4dSeKp46A9Og&s",
}

LOGO_BACKGROUND_REMOVAL_SCHOOLS = {
    "islington centre for english",
    "suzanne sparrow plymouth language school",
    "studio cambridge",
    "inlingua",
    "the international school of english",
}


def safe_name(value):
    normalized = unicodedata.normalize("NFKC", (value or "").strip())
    normalized = re.sub(r"[\\/:*?\"<>|]+", "-", normalized)
    normalized = re.sub(r"\s+", " ", normalized).strip(" .")
    return normalized or "unknown"


def csv_key_by_prefix(fieldnames, prefix):
    wanted = " ".join(prefix.lower().replace("_", " ").split())
    for fieldname in fieldnames:
        compact = " ".join(fieldname.lower().replace("_", " ").split())
        if compact.startswith(wanted):
            return fieldname
    raise KeyError(f"Missing column starting with {prefix!r}")


def normalize_url(raw_url):
    url = (raw_url or "").strip()
    if not re.match(r"^https?://", url, re.IGNORECASE):
        return None

    drive_match = re.search(r"drive\.google\.com/file/d/([^/]+)", url)
    if drive_match:
        file_id = drive_match.group(1)
        return f"https://drive.google.com/uc?export=download&id={file_id}"

    # Cloudflare image CDN wrappers often 403; use the original asset URL.
    cdn_match = re.search(r"/cdn-cgi/image/[^/]+/(https?://.+)$", url, re.IGNORECASE)
    if cdn_match:
        url = cdn_match.group(1)

    parts = urllib.parse.urlsplit(url)
    path = urllib.parse.quote(urllib.parse.unquote(parts.path), safe="/%:@")
    query = urllib.parse.quote(urllib.parse.unquote(parts.query), safe="=&?/:,+%")
    return urllib.parse.urlunsplit((parts.scheme, parts.netloc, path, query, parts.fragment))


def run_magick(args):
    completed = subprocess.run(
        ["magick", *args],
        cwd=str(ROOT),
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )
    if completed.returncode != 0:
        detail = completed.stderr.strip() or completed.stdout.strip()
        raise RuntimeError(detail or "ImageMagick failed")
    return completed.stdout.strip()


def identify_image(path):
    image_spec = f"{path}[0]"
    output = run_magick(["identify", "-ping", "-format", "%w %h %[magick]", image_spec])
    width_text, height_text, image_type = output.split(maxsplit=2)
    return int(width_text), int(height_text), image_type


def download_image(url, destination):
    parts = urllib.parse.urlsplit(url)
    referer = f"{parts.scheme}://{parts.netloc}/"
    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
            "AppleWebKit/537.36 (KHTML, like Gecko) "
            "Chrome/125.0 Safari/537.36"
        ),
        "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
        "Referer": referer,
    }
    request = urllib.request.Request(url, headers=headers)

    try:
        write_response(request, destination, context=None)
    except Exception as exc:
        detail = str(exc).lower()
        if "certificate" in detail or "ssl" in detail:
            try:
                write_response(request, destination, context=ssl._create_unverified_context())
                return
            except Exception:
                pass
        if curl_download(url, destination, referer=referer):
            return
        raise


def write_response(request, destination, context):
    with urllib.request.urlopen(request, timeout=DOWNLOAD_TIMEOUT, context=context) as response:
        total = 0
        with destination.open("wb") as output:
            while True:
                chunk = response.read(1024 * 128)
                if not chunk:
                    break
                total += len(chunk)
                if total > MAX_DOWNLOAD_BYTES:
                    raise RuntimeError("download too large")
                output.write(chunk)


def curl_download(url, destination, referer=None):
    if shutil.which("curl") is None:
        return False

    command = [
        "curl",
        "-L",
        "--compressed",
        "--fail",
        "--silent",
        "--show-error",
        "--max-time",
        str(DOWNLOAD_TIMEOUT + 7),
        "-A",
        (
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
            "AppleWebKit/537.36 Chrome/125 Safari/537.36"
        ),
        "-H",
        "Accept: image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
    ]
    if referer:
        command.extend(["-e", referer])
    command.extend(["-o", str(destination), url])

    completed = subprocess.run(
        command,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )
    return completed.returncode == 0 and destination.exists() and destination.stat().st_size > 0


def low_quality_reason(role, width, height):
    if role == "logo":
        if width < LOGO_MIN_WIDTH or height < LOGO_MIN_HEIGHT:
            return f"low_quality {width}x{height} below {LOGO_MIN_WIDTH}x{LOGO_MIN_HEIGHT}"
        return None

    if width < PHOTO_MIN_WIDTH or height < PHOTO_MIN_HEIGHT:
        return f"low_quality {width}x{height} below {PHOTO_MIN_WIDTH}x{PHOTO_MIN_HEIGHT}"
    return None


def photo_strategy(width, height):
    """Always cover-crop to 1280x800.

    Blur / mirror / OpenCV inpaint letterboxing looks fake on school photos
    (especially ones with signs and architecture). Without an AI outpainting
    API, a tight center-crop keeps every pixel real.
    """
    _ = (width, height)
    return "crop"


def convert_logo(input_path, output_path, remove_background=False):
    output_path.parent.mkdir(parents=True, exist_ok=True)
    if remove_background:
        run_magick(
            [
                f"{input_path}[0]",
                "-auto-orient",
                "-colorspace",
                "sRGB",
                "-alpha",
                "set",
                "-fuzz",
                "8%",
                "-transparent",
                "white",
                "-trim",
                "+repage",
                "-resize",
                "800x400>",
                "-strip",
                "-define",
                "webp:method=6",
                "-define",
                "webp:auto-filter=true",
                "-define",
                "webp:alpha-quality=90",
                "-quality",
                "82",
                str(output_path),
            ]
        )
        return

    run_magick(
        [
            "-background",
            "none",
            f"{input_path}[0]",
            "-auto-orient",
            "-alpha",
            "on",
            "-resize",
            "800x400>",
            "-colorspace",
            "sRGB",
            "-strip",
            "-define",
            "webp:method=6",
            "-define",
            "webp:auto-filter=true",
            "-define",
            "webp:alpha-quality=88",
            "-quality",
            "82",
            str(output_path),
        ]
    )


def convert_photo(input_path, output_path, strategy):
    """Cover-crop photos to the target frame. Strategy is kept for logging only."""
    _ = strategy
    output_path.parent.mkdir(parents=True, exist_ok=True)
    run_magick(
        [
            f"{input_path}[0]",
            "-auto-orient",
            "-resize",
            f"{TARGET_WIDTH}x{TARGET_HEIGHT}^",
            "-gravity",
            "center",
            "-extent",
            f"{TARGET_WIDTH}x{TARGET_HEIGHT}",
            "-colorspace",
            "sRGB",
            "-strip",
            "-define",
            "webp:method=6",
            "-define",
            "webp:auto-filter=true",
            "-quality",
            "74",
            str(output_path),
        ]
    )


SCHOOL_FOLDER_ALIASES = {
    "atlas language school": "ATLAS Language School",
}


def school_folder_name(school):
    return SCHOOL_FOLDER_ALIASES.get(school.casefold(), safe_name(school))


def output_path_for(school, branch, image_name):
    if image_name == "city":
        return CITY_DIR / f"{safe_name(branch)}.webp"
    if image_name == "logo":
        return SCHOOL_DIR / school_folder_name(school) / "logo.webp"
    return SCHOOL_DIR / school_folder_name(school) / safe_name(branch) / f"{image_name}.webp"


def report_prefix_for(school, branch, image_name):
    if image_name == "logo":
        return f"{school}-->logo"
    return f"{school}-->{branch}--{image_name}"


def process_one(task, temp_dir):
    success_lines = []
    fail_lines = []
    school = task["school"]
    branch = task["branch"]
    image_name = task["image_name"]
    role = task["role"]
    raw_url = task["url"]
    output_path = output_path_for(school, branch, image_name)
    report_prefix = report_prefix_for(school, branch, image_name)

    normalized_url = normalize_url(raw_url)
    if normalized_url is None:
        fail_lines.append(f"{report_prefix}: invalid URL - {raw_url.strip()}")
        return task["order"], success_lines, fail_lines

    download_path = temp_dir / f"download-{task['index']}"
    converted_path = temp_dir / f"converted-{task['index']}.webp"
    try:
        download_image(normalized_url, download_path)
        width, height, image_type = identify_image(download_path)
    except Exception as exc:
        fail_lines.append(f"{report_prefix}: broken image/download failed - {exc} - {raw_url.strip()}")
        return task["order"], success_lines, fail_lines

    quality_problem = low_quality_reason(role, width, height)
    if quality_problem:
        fail_lines.append(f"{report_prefix}: {quality_problem} - {raw_url.strip()}")

    try:
        if role == "logo":
            strategy = "logo"
            convert_logo(download_path, converted_path, task.get("remove_background", False))
        else:
            strategy = photo_strategy(width, height)
            convert_photo(download_path, converted_path, strategy)

        output_path.parent.mkdir(parents=True, exist_ok=True)
        converted_path.replace(output_path)
        success_lines.append(
            f"{report_prefix}: processed {strategy} {width}x{height} {image_type} -> "
            f"{output_path.relative_to(ROOT)}"
        )
    except Exception as exc:
        fail_lines.append(f"{report_prefix}: ImageMagick processing failed - {exc} - {raw_url.strip()}")
        output_path.unlink(missing_ok=True)
    return task["order"], success_lines, fail_lines


def load_tasks():
    with SOURCE_FILE.open(newline="", encoding="utf-8") as source:
        reader = csv.DictReader(source, delimiter="\t")
        fieldnames = reader.fieldnames or []
        school_key = csv_key_by_prefix(fieldnames, "school_name")
        branch_key = csv_key_by_prefix(fieldnames, "branch")
        logo_key = csv_key_by_prefix(fieldnames, "logo")
        outside_key = csv_key_by_prefix(fieldnames, "branch outside")
        any_1_key = csv_key_by_prefix(fieldnames, "branch any-1")
        any_2_key = csv_key_by_prefix(fieldnames, "branch any-2")
        any_3_key = csv_key_by_prefix(fieldnames, "branch any-3")
        city_key = csv_key_by_prefix(fieldnames, "city")

        key_by_name = {
            "logo": logo_key,
            "outside": outside_key,
            "any-1": any_1_key,
            "any-2": any_2_key,
            "any-3": any_3_key,
        }

        tasks = []
        order = 0
        seen_cities = set()
        seen_logo_schools = set()
        for row_number, row in enumerate(reader, start=2):
            school = safe_name(row.get(school_key, ""))
            branch = safe_name(row.get(branch_key, ""))
            for image_name, report_name, is_logo in IMAGE_FIELDS:
                if is_logo:
                    school_key_value = school.casefold()
                    if school_key_value in seen_logo_schools:
                        continue
                    seen_logo_schools.add(school_key_value)
                order += 1
                tasks.append(
                    {
                        "order": order,
                        "index": f"{row_number}-{report_name}",
                        "school": school,
                        "branch": branch,
                        "image_name": report_name,
                        "role": "logo" if is_logo else "photo",
                        "url": LOGO_URL_OVERRIDES.get(school.casefold(), row.get(key_by_name[image_name], ""))
                        if is_logo
                        else row.get(key_by_name[image_name], ""),
                        "remove_background": school.casefold() in LOGO_BACKGROUND_REMOVAL_SCHOOLS,
                    }
                )
            city_key_value = branch.casefold()
            if city_key_value not in seen_cities:
                seen_cities.add(city_key_value)
                order += 1
                tasks.append(
                    {
                        "order": order,
                        "index": f"{row_number}-city",
                        "school": school,
                        "branch": branch,
                        "image_name": "city",
                        "role": "photo",
                        "url": CITY_URL_OVERRIDES.get(city_key_value, row.get(city_key, "")),
                    }
                )
    return tasks


def clear_expected_outputs(tasks):
    clear_previous_report_outputs()
    seen = set()
    for task in tasks:
        output_path = output_path_for(task["school"], task["branch"], task["image_name"])
        if output_path in seen:
            continue
        seen.add(output_path)
        output_path.unlink(missing_ok=True)


def clear_previous_report_outputs():
    if not SUCCESS_REPORT.exists():
        return

    for line in SUCCESS_REPORT.read_text(encoding="utf-8").splitlines():
        marker = " -> "
        if marker not in line:
            continue
        relative_path = line.rsplit(marker, 1)[1].strip()
        output_path = (ROOT / relative_path).resolve()
        try:
            output_path.relative_to(ROOT)
        except ValueError:
            continue
        if output_path.is_file() and (SCHOOL_DIR in output_path.parents or CITY_DIR in output_path.parents):
            output_path.unlink()


def main():
    if shutil.which("magick") is None:
        print("ImageMagick 'magick' command was not found.", file=sys.stderr)
        return 1

    tasks = load_tasks()
    results = []
    SCHOOL_DIR.mkdir(exist_ok=True)
    CITY_DIR.mkdir(exist_ok=True)
    clear_expected_outputs(tasks)

    started = time.time()
    with tempfile.TemporaryDirectory(prefix="pioneers-images-") as temp_name:
        temp_dir = Path(temp_name)
        with concurrent.futures.ThreadPoolExecutor(max_workers=MAX_WORKERS) as executor:
            future_by_task = {executor.submit(process_one, task, temp_dir): task for task in tasks}
            for position, future in enumerate(concurrent.futures.as_completed(future_by_task), start=1):
                task = future_by_task[future]
                try:
                    results.append(future.result())
                    status = "done"
                except Exception as exc:
                    prefix = report_prefix_for(task["school"], task["branch"], task["image_name"])
                    results.append((task["order"], [], [f"{prefix}: unexpected failure - {exc}"]))
                    status = "failed"
                print(
                    f"[{position}/{len(tasks)}] {status}: "
                    f"{task['school']} / {task['branch']} / {task['image_name']}",
                    flush=True,
                )

    success_lines = []
    fail_lines = []
    for _, successes, failures in sorted(results, key=lambda result: result[0]):
        success_lines.extend(successes)
        fail_lines.extend(failures)

    SUCCESS_REPORT.write_text("\n".join(success_lines) + ("\n" if success_lines else ""), encoding="utf-8")
    FAIL_REPORT.write_text("\n".join(fail_lines) + ("\n" if fail_lines else ""), encoding="utf-8")
    city_fail_lines = [line for line in fail_lines if "--city:" in line]
    CITY_FAIL_REPORT.write_text(
        "\n".join(city_fail_lines) + ("\n" if city_fail_lines else ""),
        encoding="utf-8",
    )

    elapsed = time.time() - started
    print(f"Processed: {len(success_lines)}")
    print(f"Problems: {len(fail_lines)}")
    print(f"Elapsed: {elapsed:.1f}s")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
