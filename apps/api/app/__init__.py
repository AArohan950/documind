import asyncio
import sys

# psycopg's async mode can't run on Windows' default ProactorEventLoop. Every entry point (tests,
# scripts, uvicorn --reload) imports this package, so set the selector loop once here.
# ponytail: set_event_loop_policy is deprecated from Python 3.14; switch to loop_factory then.
if sys.platform == "win32":
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
