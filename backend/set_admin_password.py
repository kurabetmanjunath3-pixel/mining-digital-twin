"""Sets the password for editing the shared watchlist.

Run it on the machine whose watchlist it protects. It asks for the password
without showing it, writes only its hash to .env, and creates the watchlist
table if it is missing. Run it again to change the password: everyone who is
signed in then has to sign in again. No restart is needed.
"""
import getpass
import os
import secrets
import sys

import watchlist
from migrate import apply_migrations

MIN_LENGTH = 12


def set_values(text, values):
    """.env text with these names set and every other line unchanged."""
    kept = [
        line for line in text.splitlines()
        if line.split("=", 1)[0].strip() not in values
    ]

    # Single quotes: the hash contains $ signs
    return "\n".join(
        kept + [f"{name}='{value}'" for name, value in values.items()]
    ) + "\n"


def save(password, env_file):
    text = env_file.read_text(encoding="utf-8") if env_file.exists() else ""
    values = {watchlist.HASH_NAME: watchlist.password_hasher.hash(password)}

    if f"{watchlist.SECRET_NAME}=" not in text:
        values[watchlist.SECRET_NAME] = secrets.token_urlsafe(48)

    # Written into the same file, so that its permissions stay as they are
    flags = os.O_RDWR | os.O_CREAT
    with os.fdopen(os.open(env_file, flags, 0o600), "r+",
                   encoding="utf-8") as file:
        file.write(set_values(text, values))
        file.truncate()


def main():
    print("Password for editing the shared watchlist "
          f"(at least {MIN_LENGTH} characters; nothing shows as you type).")
    password = getpass.getpass("New password: ")

    if len(password) < MIN_LENGTH:
        sys.exit(f"Too short: use at least {MIN_LENGTH} characters. "
                 "Nothing was changed.")

    if getpass.getpass("Same password again: ") != password:
        sys.exit("The two passwords differ. Nothing was changed.")

    # The table first: if the database is not running, nothing else changes
    import main as app

    with app.get_db_connection() as connection:
        apply_migrations(connection)

    save(password, watchlist.ENV_FILE)
    print("Done. The shared watchlist is on, "
          "and you can sign in with this password.")


if __name__ == "__main__":
    main()
