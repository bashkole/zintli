#!/usr/bin/env python3
"""Change password for a user by email."""

import os
import sys

# When run in backend container: /app. Locally: backend dir
sys.path.insert(0, "/app" if os.path.exists("/app") else "/var/www/vhosts/zintli.app/httpdocs/backend")

from sqlalchemy import create_engine, text
from app.config import get_settings
from app.core.security import hash_password


def main():
    email = "dev@zintli.app"
    new_password = "dev1234"

    settings = get_settings()
    engine = create_engine(settings.database_url)

    hashed = hash_password(new_password)

    with engine.begin() as conn:
        result = conn.execute(
            text("UPDATE users SET password_hash = :hash WHERE email = :email RETURNING id"),
            {"hash": hashed, "email": email},
        )
        row = result.fetchone()
        if row:
            print(f"Password updated for {email}")
        else:
            print(f"User not found: {email}")
            sys.exit(1)


if __name__ == "__main__":
    main()
