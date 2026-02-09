"""
Colored logging for the FastAPI backend.
Logs to stderr so they appear in docker logs / terminal.
"""
import logging
import os
import sys
from typing import Any

# Allow forcing color in Docker (no TTY) via LOG_COLOR=1 or ENV=development
FORCE_COLOR = os.getenv("LOG_COLOR", "").lower() in ("1", "true", "yes") or os.getenv("ENV", "").lower() == "development"

# ANSI escape codes (work in most terminals and docker logs -t)
RESET = "\033[0m"
BOLD = "\033[1m"
RED = "\033[91m"
GREEN = "\033[92m"
YELLOW = "\033[93m"
BLUE = "\033[94m"
MAGENTA = "\033[95m"
CYAN = "\033[96m"
DIM = "\033[2m"


class ColoredFormatter(logging.Formatter):
    """Format log records with level-based colors."""

    LEVEL_COLORS = {
        logging.DEBUG: DIM,
        logging.INFO: CYAN,
        logging.WARNING: YELLOW,
        logging.ERROR: RED,
        logging.CRITICAL: BOLD + RED,
    }

    def __init__(self, use_color: bool = True, **kwargs: Any) -> None:
        super().__init__(**kwargs)
        self.use_color = use_color and (sys.stderr.isatty() or FORCE_COLOR)

    def format(self, record: logging.LogRecord) -> str:
        if self.use_color:
            color = self.LEVEL_COLORS.get(record.levelno, RESET)
            record.levelname = f"{color}{record.levelname}{RESET}"
            record.name = f"{DIM}{record.name}{RESET}"
        return super().format(record)


def setup_logging(
    level: int = logging.INFO,
    use_color: bool = True,
) -> None:
    """
    Configure root logger to write to stderr with colored format.
    Call this once at app startup (e.g. in main.py).
    """
    root = logging.getLogger()
    root.setLevel(level)

    # Remove existing handlers so we don't duplicate (e.g. uvicorn may add one)
    for h in root.handlers[:]:
        root.removeHandler(h)

    handler = logging.StreamHandler(sys.stderr)
    handler.setLevel(level)
    handler.setFormatter(
        ColoredFormatter(
            use_color=use_color,
            fmt="%(asctime)s %(levelname)s %(name)s: %(message)s",
            datefmt="%Y-%m-%d %H:%M:%S",
        )
    )
    root.addHandler(handler)

    # Reduce uvicorn access log noise; we log requests in middleware instead
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
    # Ensure our app logs are not filtered
    logging.getLogger("app").setLevel(level)


def log_request(method: str, path: str, status_code: int) -> str:
    """Return a colored one-liner for request logging (for use in middleware)."""
    if status_code >= 500:
        color = RED
    elif status_code >= 400:
        color = YELLOW
    else:
        color = GREEN
    return f"{GREEN}{method}{RESET} {CYAN}{path}{RESET} {color}{status_code}{RESET}"
