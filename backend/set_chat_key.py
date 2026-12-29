"""Turns the chat assistant on: saves a Google Gemini key to .env.

Get a free key at https://aistudio.google.com/apikey and leave billing off for
its project, so that it can never cost anything. The key is checked first.
Run this again to change the key. No restart is needed.
"""
import getpass
import os
import sys

import httpx

import chat
from set_admin_password import set_values
from watchlist import ENV_FILE


def save(key, env_file):
    text = env_file.read_text(encoding="utf-8") if env_file.exists() else ""

    # Written into the same file, so that its permissions stay as they are
    flags = os.O_RDWR | os.O_CREAT
    with os.fdopen(os.open(env_file, flags, 0o600), "r+",
                   encoding="utf-8") as file:
        file.write(set_values(text, {chat.KEY_NAME: key}))
        file.truncate()


def main():
    print("Gemini key for the chat assistant (nothing shows as you paste).")
    key = getpass.getpass("Key: ").strip()

    if not key or not key.isascii() or not key.isprintable() or "'" in key:
        sys.exit("That is not a key. Nothing was changed.")

    # A real question, because a key can be valid and still have no free limit
    body = {"contents": [{"role": "user", "parts": [{"text": "Say OK."}]}]}

    try:
        chat.ask_gemini(body, key, httpx.post)
    except chat.HTTPException as exc:
        sys.exit(f"Google did not accept a test question: {exc.detail}\n"
                 "Nothing was changed.")

    save(key, ENV_FILE)
    print("Done. Reload the website: the Ask AI button is there now.")


if __name__ == "__main__":
    main()
