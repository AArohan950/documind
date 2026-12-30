# For coding agents

Read [CONTRIBUTING.md](CONTRIBUTING.md) first: setup, tests and the rules of the project. Then [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [ROADMAP.md](ROADMAP.md).

```
apps/api/app/        FastAPI: main.py, config.py (every setting), ingest.py
  page/              the website: plain HTML, CSS and JavaScript, no build step
  rag/               parse, chunk, embed, retrieve, prompt, llm, citations, pipeline
  routers/           documents.py, chat.py
apps/api/migrations/ plain SQL, applied in order; add a new file, never change an applied one
apps/api/scripts/    ingest_folder, ask, list_models
apps/api/tests/      test_units.py (no database), test_api.py (needs TEST_DATABASE_URL)
apps/api/samples/    made-up documents for the public demo (docs/deploy.md)
corpus/  evals/      sample documents, test questions
```

- Never commit a key. Settings are read only in `app/config.py`, with a line in `.env.example`.
- Tests use the `fake` providers: no network and no paid API.
- Every answer goes through `citations.resolve`, and "not found" must keep working.
- Never invent a measurement. A quality claim needs a run recorded in `evals/results.md`.
- Give commands that also work in Windows PowerShell.
- Make the smallest change that solves the issue. For a bug, write the failing test first.
