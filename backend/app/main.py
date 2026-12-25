"""Starts the API and serves the built dashboard on the same address."""

import mimetypes
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from backend.app.api.endpoints.traffic import router

DASHBOARD = Path(__file__).resolve().parents[2] / "frontend" / "dist"

# Some Windows PCs label .js files as plain text, and browsers then refuse to run them
mimetypes.add_type("text/javascript", ".js")

app = FastAPI(title="Traffic Congestion Prediction and Signal Control API", version="1.1.0")
app.include_router(router, prefix="/api/v1")


@app.get("/api/health")
def health():
    return {"status": "ok"}


if DASHBOARD.exists():
    app.mount("/", StaticFiles(directory=DASHBOARD, html=True))
