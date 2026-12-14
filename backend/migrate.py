"""Creates the tables the backend needs. Safe to run again."""
from pathlib import Path

MIGRATIONS = Path(__file__).resolve().parent / "migrations"


def apply_migrations(connection):
    for file in sorted(MIGRATIONS.glob("*.sql")):
        connection.execute(file.read_text(encoding="utf-8"))


if __name__ == "__main__":
    import main

    with main.get_db_connection() as db:
        apply_migrations(db)

    print("Database tables are ready.")
