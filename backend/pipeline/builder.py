"""
pipeline/builder.py

Takes parsed rows + findings and assembles the rest of AnalysisResult:
  - graph    (nodes + edges, with firstSeen)
  - timeline (one event per finding)
  - activity (1-minute buckets of normal vs flagged counts)
  - summary  (totals, severity counts, time range)
"""

from collections import defaultdict
from datetime import datetime, timedelta


def _dt(ts: str) -> datetime:
    return datetime.fromisoformat(ts.replace("Z", "+00:00"))


def _iso(dt: datetime) -> str:
    return dt.strftime("%Y-%m-%dT%H:%M:%SZ")


# ---------------------------------------------------------------------------
# Graph
# ---------------------------------------------------------------------------

def build_graph(rows: list[dict], findings: list[dict]) -> dict:
    """
    Nodes: every unique IP seen in the rows.
    Edges: every unique (src_ip, dst_ip) pair.
    flagged = True if the IP appears in any finding's ips list.
    firstSeen = earliest timestamp for that IP/pair.
    """
    flagged_ips: set[str] = set()
    for f in findings:
        flagged_ips.update(f["ips"])

    # Collect node first-seen times
    node_first: dict[str, datetime] = {}
    for r in rows:
        for ip in (r["src_ip"], r["dst_ip"]):
            t = _dt(r["timestamp"])
            if ip not in node_first or t < node_first[ip]:
                node_first[ip] = t

    # Collect edge data: (src, dst) -> {count, firstSeen, flagged}
    edge_data: dict[tuple, dict] = {}
    for r in rows:
        key = (r["src_ip"], r["dst_ip"])
        t = _dt(r["timestamp"])
        if key not in edge_data:
            edge_data[key] = {"count": 0, "firstSeen": t, "flagged": False}
        edge_data[key]["count"] += 1
        edge_data[key]["firstSeen"] = min(edge_data[key]["firstSeen"], t)
        if r["src_ip"] in flagged_ips or r["dst_ip"] in flagged_ips:
            edge_data[key]["flagged"] = True

    nodes = [
        {
            "id": ip,
            "flagged": ip in flagged_ips,
            "firstSeen": _iso(first),
        }
        for ip, first in node_first.items()
    ]

    edges = [
        {
            "id": f"edge_{src}_{dst}".replace(".", "_"),
            "source": src,
            "target": dst,
            "count": data["count"],
            "flagged": data["flagged"],
            "firstSeen": _iso(data["firstSeen"]),
        }
        for (src, dst), data in edge_data.items()
    ]

    return {"nodes": nodes, "edges": edges}


# ---------------------------------------------------------------------------
# Timeline
# ---------------------------------------------------------------------------

def build_timeline(findings: list[dict]) -> list[dict]:
    """One TimelineEvent per finding, using the finding's earliest timeRange."""
    events = []
    for f in findings:
        events.append({
            "t":         f["timeRange"][0],
            "ip":        f["ips"][0] if f["ips"] else "",
            "findingId": f["id"],
        })
    # sort chronologically
    events.sort(key=lambda e: e["t"])
    return events


# ---------------------------------------------------------------------------
# Activity buckets
# ---------------------------------------------------------------------------

def build_activity(rows: list[dict], findings: list[dict]) -> list[dict]:
    """
    1-minute buckets covering the full time range.
    A row is 'flagged' if its src_ip appears in any finding's ips list,
    otherwise 'normal'.
    """
    if not rows:
        return []

    flagged_ips: set[str] = set()
    for f in findings:
        flagged_ips.update(f["ips"])

    times = [_dt(r["timestamp"]) for r in rows]
    start = min(times).replace(second=0, microsecond=0)
    end   = max(times).replace(second=0, microsecond=0)

    # Build bucket index
    bucket_normal:  dict[str, int] = defaultdict(int)
    bucket_flagged: dict[str, int] = defaultdict(int)

    for r in rows:
        t = _dt(r["timestamp"]).replace(second=0, microsecond=0)
        key = _iso(t)
        if r["src_ip"] in flagged_ips:
            bucket_flagged[key] += 1
        else:
            bucket_normal[key] += 1

    # Walk from start to end in 1-minute steps, emit only non-empty buckets
    activity = []
    cursor = start
    while cursor <= end:
        key = _iso(cursor)
        if key in bucket_normal or key in bucket_flagged:
            activity.append({
                "t":       key,
                "normal":  bucket_normal[key],
                "flagged": bucket_flagged[key],
            })
        cursor += timedelta(minutes=1)

    return activity


# ---------------------------------------------------------------------------
# Summary
# ---------------------------------------------------------------------------

def build_summary(rows: list[dict], findings: list[dict]) -> dict:
    flagged_ips: set[str] = set()
    for f in findings:
        flagged_ips.update(f["ips"])

    flagged_rows = sum(1 for r in rows if r["src_ip"] in flagged_ips)
    unique_ips   = len({r["src_ip"] for r in rows} | {r["dst_ip"] for r in rows})

    sev_count = {"high": 0, "medium": 0, "low": 0}
    for f in findings:
        sev_count[f["severity"]] = sev_count.get(f["severity"], 0) + 1

    times = [_dt(r["timestamp"]) for r in rows]

    return {
        "totalEvents":   len(rows),
        "flaggedEvents": flagged_rows,
        "uniqueIps":     unique_ips,
        "severity":      sev_count,
        "startTime":     _iso(min(times)),
        "endTime":       _iso(max(times)),
    }
