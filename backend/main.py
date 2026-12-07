"""
Poltergeist – FastAPI backend
Entry point: uvicorn main:app --reload
"""

import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers import analyze, anchor, demo

# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------

app = FastAPI(
    title="Poltergeist API",
    description="Network-log anomaly detection backend",
    version="0.1.0",
)

# ---------------------------------------------------------------------------
# CORS – allow the Vite dev server and any explicitly configured origin
# ---------------------------------------------------------------------------

allowed_origin = os.getenv("ALLOWED_ORIGIN", "http://localhost:5173")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[allowed_origin],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------

app.include_router(demo.router)
app.include_router(analyze.router)
app.include_router(anchor.router)


# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------

@app.get("/health", tags=["meta"])
def health():
    return {"status": "ok"}
