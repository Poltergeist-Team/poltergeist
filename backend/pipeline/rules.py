"""
pipeline/rules.py

Five detection rules.  Each function receives the full list of parsed rows
and returns a list of finding dicts that match the AnalysisResult.findings
shape defined in app/contract.ts.

Rules
-----
1. port_scan          – one source → many distinct ports in a time window
2. brute_force        – one source → many failed attempts on one port
3. data_exfiltration  – one source → massive outbound bytes in a window
4. connection_burst   – one source → many connections in a time window
5. unusual_hour       – any activity between 00:00-06:00 UTC
"""

import uuid
from collections import defaultdict
from datetime import datetime, timedelta

# ---------------------------------------------------------------------------
# Thresholds
# ---------------------------------------------------------------------------
PORT_SCAN_UNIQUE_PORTS   = 100   # distinct ports from one src in window
PORT_SCAN_WINDOW_MIN     = 5
BRUTE_FORCE_FAILURES     = 50    # failed attempts on one (src,dst,port) in window
BRUTE_FORCE_WINDOW_MIN   = 15
DATA_EXFIL_BYTES         = 1_000_000   # 1 MB threshold in window
DATA_EXFIL_WINDOW_MIN    = 10
CONN_BURST_COUNT         = 100   # total connections from one src in window
CONN_BURST_WINDOW_MIN    = 5
UNUSUAL_HOUR_START       = 0     # midnight UTC
UNUSUAL_HOUR_END         = 6     # 06:00 UTC

MAX_EVIDENCE_ROWS = 10


def _dt(ts: str) -> datetime:
    return datetime.fromisoformat(ts.replace("Z", "+00:00"))


def _iso(dt: datetime) -> str:
    return dt.strftime("%Y-%m-%dT%H:%M:%SZ")


def _evidence(rows: list[dict]) -> list[dict]:
    """Return up to MAX_EVIDENCE_ROWS EvidenceRow dicts."""
    out = []
    for r in rows[:MAX_EVIDENCE_ROWS]:
        ev = {
            "time":   r["timestamp"],
            "src":    r["src_ip"],
            "dst":    r["dst_ip"],
            "port":   r["dst_port"],
            "status": r["status"],
        }
        if r["bytes"]:
            ev["bytes"] = r["bytes"]
        out.append(ev)
    return out


# ---------------------------------------------------------------------------
# Rule 1 – Port scan
# ---------------------------------------------------------------------------

def detect_port_scan(rows: list[dict]) -> list[dict]:
    findings = []
    # group by src_ip
    by_src: dict[str, list[dict]] = defaultdict(list)
    for r in rows:
        by_src[r["src_ip"]].append(r)

    for src, src_rows in by_src.items():
        src_rows.sort(key=lambda r: r["timestamp"])
        window = timedelta(minutes=PORT_SCAN_WINDOW_MIN)
        i = 0
        while i < len(src_rows):
            anchor = _dt(src_rows[i]["timestamp"])
            bucket = [
                r for r in src_rows
                if anchor <= _dt(r["timestamp"]) <= anchor + window
            ]
            unique_ports = {r["dst_port"] for r in bucket}
            if len(unique_ports) >= PORT_SCAN_UNIQUE_PORTS:
                times = [_dt(r["timestamp"]) for r in bucket]
                findings.append({
                    "id":           f"finding_{uuid.uuid4().hex[:8]}",
                    "rule":         "port_scan",
                    "severity":     "high",
                    "ips":          [src],
                    "observed":     len(unique_ports),
                    "threshold":    PORT_SCAN_UNIQUE_PORTS,
                    "timeRange":    [_iso(min(times)), _iso(max(times))],
                    "reason":       (
                        f"Source {src} contacted {len(unique_ports)} unique "
                        f"destination ports in {PORT_SCAN_WINDOW_MIN} minutes"
                    ),
                    "narrative":    (
                        f"At {_iso(min(times))}, {src} began rapidly attempting "
                        f"connections to many different destination ports. Within "
                        f"{PORT_SCAN_WINDOW_MIN} minutes it contacted {len(unique_ports)} "
                        f"distinct ports, a pattern characteristic of port-scanning."
                    ),
                    "evidence":       _evidence(bucket),
                    "evidenceTotal":  len(bucket),
                })
                # skip past this window
                i += len(bucket)
            else:
                i += 1
    return findings


# ---------------------------------------------------------------------------
# Rule 2 – Brute force
# ---------------------------------------------------------------------------

def detect_brute_force(rows: list[dict]) -> list[dict]:
    findings = []
    # group by (src_ip, dst_ip, dst_port)
    groups: dict[tuple, list[dict]] = defaultdict(list)
    for r in rows:
        if r["status"] == "failed":
            groups[(r["src_ip"], r["dst_ip"], r["dst_port"])].append(r)

    window = timedelta(minutes=BRUTE_FORCE_WINDOW_MIN)
    for (src, dst, port), grp in groups.items():
        grp.sort(key=lambda r: r["timestamp"])
        i = 0
        while i < len(grp):
            anchor = _dt(grp[i]["timestamp"])
            bucket = [
                r for r in grp
                if anchor <= _dt(r["timestamp"]) <= anchor + window
            ]
            if len(bucket) >= BRUTE_FORCE_FAILURES:
                times = [_dt(r["timestamp"]) for r in bucket]
                findings.append({
                    "id":          f"finding_{uuid.uuid4().hex[:8]}",
                    "rule":        "brute_force",
                    "severity":    "high",
                    "ips":         [src],
                    "observed":    len(bucket),
                    "threshold":   BRUTE_FORCE_FAILURES,
                    "timeRange":   [_iso(min(times)), _iso(max(times))],
                    "reason":      (
                        f"{len(bucket):,} failed login attempts from {src} "
                        f"to {dst}:{port} in {BRUTE_FORCE_WINDOW_MIN} minutes"
                    ),
                    "narrative":   (
                        f"Starting at {_iso(min(times))}, {src} launched a "
                        f"credential-guessing attack against {dst} on port {port}. "
                        f"Over {BRUTE_FORCE_WINDOW_MIN} minutes it made {len(bucket):,} "
                        f"failed login attempts, suggesting automated brute-force behaviour."
                    ),
                    "evidence":      _evidence(bucket),
                    "evidenceTotal": len(bucket),
                })
                i += len(bucket)
            else:
                i += 1
    return findings


# ---------------------------------------------------------------------------
# Rule 3 – Data exfiltration
# ---------------------------------------------------------------------------

def detect_data_exfiltration(rows: list[dict]) -> list[dict]:
    findings = []
    # group by (src_ip, dst_ip)
    groups: dict[tuple, list[dict]] = defaultdict(list)
    for r in rows:
        groups[(r["src_ip"], r["dst_ip"])].append(r)

    window = timedelta(minutes=DATA_EXFIL_WINDOW_MIN)
    for (src, dst), grp in groups.items():
        grp.sort(key=lambda r: r["timestamp"])
        i = 0
        while i < len(grp):
            anchor = _dt(grp[i]["timestamp"])
            bucket = [
                r for r in grp
                if anchor <= _dt(r["timestamp"]) <= anchor + window
            ]
            total_bytes = sum(r["bytes"] for r in bucket)
            if total_bytes >= DATA_EXFIL_BYTES:
                times = [_dt(r["timestamp"]) for r in bucket]
                mb = total_bytes / (1024 * 1024)
                findings.append({
                    "id":          f"finding_{uuid.uuid4().hex[:8]}",
                    "rule":        "data_exfiltration",
                    "severity":    "high",
                    "ips":         [src],
                    "observed":    total_bytes,
                    "threshold":   DATA_EXFIL_BYTES,
                    "timeRange":   [_iso(min(times)), _iso(max(times))],
                    "reason":      (
                        f"{src} transferred {mb:.1f} MB to {dst} "
                        f"in {DATA_EXFIL_WINDOW_MIN} minutes "
                        f"({total_bytes // DATA_EXFIL_BYTES}x threshold)"
                    ),
                    "narrative":   (
                        f"At {_iso(min(times))}, {src} initiated a large outbound "
                        f"data transfer to {dst}. Over {DATA_EXFIL_WINDOW_MIN} minutes "
                        f"it transferred {mb:.2f} MB, well above the normal threshold, "
                        f"which may indicate unauthorised data export."
                    ),
                    "evidence":      _evidence(bucket),
                    "evidenceTotal": len(bucket),
                })
                i += len(bucket)
            else:
                i += 1
    return findings


# ---------------------------------------------------------------------------
# Rule 4 – Connection burst
# ---------------------------------------------------------------------------

def detect_connection_burst(rows: list[dict]) -> list[dict]:
    findings = []
    by_src: dict[str, list[dict]] = defaultdict(list)
    for r in rows:
        by_src[r["src_ip"]].append(r)

    window = timedelta(minutes=CONN_BURST_WINDOW_MIN)
    for src, src_rows in by_src.items():
        src_rows.sort(key=lambda r: r["timestamp"])
        i = 0
        while i < len(src_rows):
            anchor = _dt(src_rows[i]["timestamp"])
            bucket = [
                r for r in src_rows
                if anchor <= _dt(r["timestamp"]) <= anchor + window
            ]
            if len(bucket) >= CONN_BURST_COUNT:
                times = [_dt(r["timestamp"]) for r in bucket]
                findings.append({
                    "id":          f"finding_{uuid.uuid4().hex[:8]}",
                    "rule":        "connection_burst",
                    "severity":    "medium",
                    "ips":         [src],
                    "observed":    len(bucket),
                    "threshold":   CONN_BURST_COUNT,
                    "timeRange":   [_iso(min(times)), _iso(max(times))],
                    "reason":      (
                        f"{src} made {len(bucket)} connection attempts "
                        f"in {CONN_BURST_WINDOW_MIN} minutes"
                    ),
                    "narrative":   (
                        f"Beginning at {_iso(min(times))}, {src} initiated a burst "
                        f"of outbound connections. Over {CONN_BURST_WINDOW_MIN} minutes "
                        f"it established or attempted {len(bucket)} connections, suggesting "
                        f"either misconfigured software or lateral-movement behaviour."
                    ),
                    "evidence":      _evidence(bucket),
                    "evidenceTotal": len(bucket),
                })
                i += len(bucket)
            else:
                i += 1
    return findings


# ---------------------------------------------------------------------------
# Rule 5 – Unusual hour
# ---------------------------------------------------------------------------

def detect_unusual_hour(rows: list[dict]) -> list[dict]:
    findings = []
    by_src: dict[str, list[dict]] = defaultdict(list)
    for r in rows:
        dt = _dt(r["timestamp"])
        if UNUSUAL_HOUR_START <= dt.hour < UNUSUAL_HOUR_END:
            by_src[r["src_ip"]].append(r)

    for src, grp in by_src.items():
        times = [_dt(r["timestamp"]) for r in grp]
        findings.append({
            "id":          f"finding_{uuid.uuid4().hex[:8]}",
            "rule":        "unusual_hour",
            "severity":    "low",
            "ips":         [src],
            "observed":    1,
            "threshold":   1,
            "timeRange":   [_iso(min(times)), _iso(max(times))],
            "reason":      "Activity detected outside normal business hours (00:00–06:00 UTC)",
            "narrative":   (
                f"Network activity from {src} was observed between "
                f"{_iso(min(times))} and {_iso(max(times))} UTC, "
                f"which falls outside normal business hours and may warrant review."
            ),
            "evidence":      _evidence(grp),
            "evidenceTotal": len(grp),
        })
    return findings


# ---------------------------------------------------------------------------
# Public entry point
# ---------------------------------------------------------------------------

def run_all_rules(rows: list[dict]) -> list[dict]:
    """Run every rule and return a combined, deduplicated findings list."""
    findings: list[dict] = []
    findings.extend(detect_port_scan(rows))
    findings.extend(detect_brute_force(rows))
    findings.extend(detect_data_exfiltration(rows))
    findings.extend(detect_connection_burst(rows))
    findings.extend(detect_unusual_hour(rows))
    return findings
