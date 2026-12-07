"""
pipeline/parser.py

Parses an uploaded log file (CSV or JSON) into a list of normalised row dicts.

Each output row has these keys:
  timestamp : str   – original ISO 8601 string
  src_ip    : str
  dst_ip    : str
  dst_port  : int
  protocol  : str
  status    : str   – 'ok' | 'failed' | 'blocked'
  bytes     : int   – 0 if absent

Raises ValueError with a human-friendly message on bad input.
"""

import csv
import io
import json
from datetime import datetime

MAX_BYTES = 10 * 1024 * 1024  # 10 MB

REQUIRED_COLUMNS = {"timestamp", "src_ip", "dst_ip", "dst_port", "protocol", "status"}
VALID_STATUSES = {"ok", "failed", "blocked"}


class FileSizeError(ValueError):
    pass


def _parse_dt(value: str, row_num: int) -> str:
    """Validate ISO 8601 with timezone and return the string unchanged."""
    if not value or not value.strip():
        raise ValueError(
            f"Row {row_num}: 'timestamp' cannot be empty"
        )
    
    value = value.strip()
    
    # Require datetime format (must have 'T' separator for time component)
    if 'T' not in value:
        raise ValueError(
            f"Row {row_num}: 'timestamp' must include time component: {value!r}"
        )
    
    # Check for timezone: must have Z, +, or - indicating timezone
    has_tz = 'Z' in value or '+' in value or '-' in value.rsplit('T', 1)[-1]
    if not has_tz:
        raise ValueError(
            f"Row {row_num}: 'timestamp' must include timezone information: {value!r}"
        )
    
    try:
        datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        raise ValueError(
            f"Row {row_num}: 'timestamp' is not valid ISO 8601: {value!r}"
        )
    return value


def _parse_port(value, row_num: int) -> int:
    try:
        port = int(value)
    except (ValueError, TypeError):
        raise ValueError(
            f"Row {row_num}: 'dst_port' must be an integer, got {value!r}"
        )
    if not 1 <= port <= 65535:
        raise ValueError(
            f"Row {row_num}: 'dst_port' {port} is out of range (1-65535)"
        )
    return port


def _parse_status(value: str, row_num: int) -> str:
    v = str(value).lower().strip()
    if v not in VALID_STATUSES:
        raise ValueError(
            f"Row {row_num}: 'status' must be one of {sorted(VALID_STATUSES)}, got {value!r}"
        )
    return v


def _parse_bytes(value, row_num: int) -> int:
    """Parse and validate bytes field: must be non-negative integer."""
    if value in (None, "", "null"):
        return 0
    
    try:
        byte_count = int(value)
    except (ValueError, TypeError):
        raise ValueError(
            f"Row {row_num}: 'bytes' must be a valid integer, got {value!r}"
        )
    
    if byte_count < 0:
        raise ValueError(
            f"Row {row_num}: 'bytes' cannot be negative, got {byte_count}"
        )
    
    return byte_count


def _validate_ip(value: str, field_name: str, row_num: int) -> str:
    """Validate IP address is not empty."""
    ip = str(value).strip()
    if not ip:
        raise ValueError(
            f"Row {row_num}: '{field_name}' cannot be empty"
        )
    return ip


def _normalise_row(raw: dict, row_num: int) -> dict:
    missing = REQUIRED_COLUMNS - raw.keys()
    if missing:
        raise ValueError(
            f"Row {row_num}: missing columns {sorted(missing)}"
        )
    return {
        "timestamp": _parse_dt(str(raw["timestamp"]).strip(), row_num),
        "src_ip": _validate_ip(raw["src_ip"], "src_ip", row_num),
        "dst_ip": _validate_ip(raw["dst_ip"], "dst_ip", row_num),
        "dst_port": _parse_port(raw["dst_port"], row_num),
        "protocol": str(raw.get("protocol", "tcp")).strip().lower(),
        "status": _parse_status(raw["status"], row_num),
        "bytes": _parse_bytes(raw.get("bytes"), row_num),
    }

def parse_csv(content: bytes) -> list[dict]:
    text = content.decode("utf-8", errors="replace")
    reader = csv.DictReader(io.StringIO(text))
    rows = []
    for i, raw in enumerate(reader, start=2):
        normalised = {k.strip().lower(): v for k, v in raw.items()}
        rows.append(_normalise_row(normalised, i))
    if not rows:
        raise ValueError("The CSV file contains no data rows.")
    return rows


def parse_json(content: bytes) -> list[dict]:
    try:
        data = json.loads(content.decode("utf-8", errors="replace"))
    except json.JSONDecodeError as exc:
        raise ValueError(f"Invalid JSON: {exc}")
    if not isinstance(data, list):
        raise ValueError("JSON log file must be an array of objects.")
    if not data:
        raise ValueError("The JSON file contains no records.")
    rows = []
    for i, raw in enumerate(data, start=1):
        if not isinstance(raw, dict):
            raise ValueError(
                f"Record {i}: expected an object, got {type(raw).__name__}"
            )
        normalised = {k.strip().lower(): v for k, v in raw.items()}
        rows.append(_normalise_row(normalised, i))
    return rows


def parse_logs(filename: str, content: bytes) -> list[dict]:
    """
    Dispatch to the right parser based on file extension.
    Raises FileSizeError or ValueError on bad input.
    """
    if len(content) > MAX_BYTES:
        raise FileSizeError(
            f"File is {len(content) // 1024} KB; maximum allowed is 10 MB."
        )
    ext = filename.rsplit(".", 1)[-1].lower()
    if ext == "csv":
        return parse_csv(content)
    if ext == "json":
        return parse_json(content)
    raise ValueError(
        f"Unsupported file type '.{ext}'. Upload a .csv or .json file."
    )
