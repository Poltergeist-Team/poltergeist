"""
anchor_store.py

In-memory store mapping report hashes to their on-chain anchor records.
v1: in-memory only — resets on server restart.
Planned v2: replace with a persistent SQLite or Postgres table.
"""



class AnchorStore:
    def __init__(self) -> None:
        self._store: dict[str, dict] = {}

    def save(
        self,
        hash: str,
        tx_hash: str,
        scenario: str | None,
        severity: int | None,
    ) -> None:
        self._store[hash] = {
            "hash": hash,
            "tx_hash": tx_hash,
            "scenario": scenario,
            "severity": severity,
        }

    def get(self, hash: str) -> dict | None:
        return self._store.get(hash)

    def all(self) -> list[dict]:
        return list(self._store.values())


# Module-level singleton — shared across requests in the same process
anchor_store = AnchorStore()
