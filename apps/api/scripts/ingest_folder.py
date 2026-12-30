"""Bulk-ingest a folder of PDFs/MD/TXT straight into the database (no API server needed).

Usage (from apps/api):  uv run python -m scripts.ingest_folder ../../corpus
Optional sidecar: a `sources.csv` in the folder with columns `filename,title,source_url` gives each
document a clean title and a link to the official source.
"""

import argparse
import asyncio
from pathlib import Path

from app.config import get_settings
from app.db import make_pool
from app.ingest import ingest_folder
from app.migrate import migrate
from app.rag.embed import make_embedder


async def main(folder: Path) -> None:
    settings = get_settings()
    await migrate(settings)
    pool = make_pool(settings)
    await pool.open()
    try:
        await ingest_folder(pool, settings, make_embedder(settings), folder)
    finally:
        await pool.close()


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("folder", type=Path)
    asyncio.run(main(ap.parse_args().folder))
