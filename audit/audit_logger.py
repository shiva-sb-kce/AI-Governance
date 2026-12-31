from datetime import datetime, timezone
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[1]

# Use writable temporary storage on Vercel.
# Use the normal project logs folder locally.
if os.getenv("VERCEL"):
    DEFAULT_LOG_FILE = Path(
        "/tmp/ai-governance/logs/audit.jsonl"
    )
else:
    DEFAULT_LOG_FILE = (
        BASE_DIR / "logs" / "audit.jsonl"
    )
