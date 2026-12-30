from fastapi import HTTPException, Request
from psycopg_pool import AsyncConnectionPool

from app.config import Settings, get_settings
from app.rag.embed import Embedder
from app.rag.llm import LLM


def settings_dep() -> Settings:
    return get_settings()


def pool_dep(request: Request) -> AsyncConnectionPool:
    return request.app.state.pool


def embedder_dep(request: Request) -> Embedder:
    return request.app.state.embedder


def llm_dep(request: Request) -> LLM:
    return request.app.state.llm


def workspace_dep(request: Request) -> str:
    # Auth + multi-tenant workspaces come later (Better Auth JWT). Until then everyone shares one.
    return get_settings().default_workspace


def not_in_demo() -> None:
    if get_settings().demo_questions_per_day:
        raise HTTPException(403, "This is a public demo. Run DocuMind yourself to add or remove documents.")
