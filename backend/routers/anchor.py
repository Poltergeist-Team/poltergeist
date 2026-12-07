"""
routers/anchor.py

Endpoints:
  POST /anchor/hash      – compute canonical SHA-256 of an AnalysisResult
  POST /anchor/record    – store a completed on-chain anchor (tx_hash + metadata)
  GET  /anchor/{hash}    – retrieve anchor record by report hash
  GET  /anchor           – list all anchor records (dev/debug)
"""

import hashlib
import json
from typing import Any

from fastapi import APIRouter, HTTPException

from routers.anchor_store import anchor_store

router = APIRouter(prefix="/anchor", tags=["anchor"])


# ---------------------------------------------------------------------------
# POST /anchor/hash
# ---------------------------------------------------------------------------

@router.post("/hash")
async def compute_hash(body: dict[str, Any]) -> dict:
    """
    Accept a full AnalysisResult JSON object.
    Return the canonical SHA-256 hex hash.

    Canonical form: keys sorted, no extra whitespace.
    This matches what the TypeScript SDK computes, so either side can verify.
    """
    if not body:
        raise HTTPException(status_code=422, detail="Request body is empty.")

    canonical = json.dumps(body, sort_keys=True, separators=(",", ":"))
    h = hashlib.sha256(canonical.encode("utf-8")).hexdigest()
    return {"hash": h}


# ---------------------------------------------------------------------------
# POST /anchor/record
# ---------------------------------------------------------------------------

class AnchorRecordBody:
    pass


@router.post("/record")
async def record_anchor(body: dict[str, Any]) -> dict:
    """
    Called by the frontend after a successful on-chain anchor.
    Stores hash → tx_hash + metadata for later retrieval.

    Required fields: hash, tx_hash, scenario, severity
    """
    required = {"hash", "tx_hash", "scenario", "severity"}
    missing = required - body.keys()
    if missing:
        raise HTTPException(
            status_code=422,
            detail=f"Missing required fields: {sorted(missing)}",
        )

    h = str(body["hash"]).strip()
    tx = str(body["tx_hash"]).strip()

    if len(h) != 64:
        raise HTTPException(
            status_code=422,
            detail="'hash' must be a 64-character hex string (SHA-256).",
        )
    if not tx:
        raise HTTPException(status_code=422, detail="'tx_hash' cannot be empty.")

    anchor_store.save(
        hash=h,
        tx_hash=tx,
        scenario=body.get("scenario"),
        severity=int(body["severity"]) if body.get("severity") is not None else None,
    )
    return {"ok": True, "hash": h}


# ---------------------------------------------------------------------------
# GET /anchor/{hash}
# ---------------------------------------------------------------------------

@router.get("/{hash}")
async def get_anchor(hash: str) -> dict:
    """
    Retrieve anchor record by report hash.
    Returns 404 if the hash has not been anchored.
    """
    record = anchor_store.get(hash)
    if not record:
        raise HTTPException(
            status_code=404,
            detail=f"No anchor record found for hash '{hash}'.",
        )
    return record


# ---------------------------------------------------------------------------
# GET /anchor (list all — dev only)
# ---------------------------------------------------------------------------

@router.get("")
async def list_anchors() -> list[dict]:
    """Return all anchor records. For development and debugging."""
    return anchor_store.all()
