"""Chat assistant. Google is never called: its replies are made up here."""
import contextlib

import httpx
import psycopg
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

import chat
import set_chat_key

ASK = {"messages": [{"role": "user", "text": "What is NDVI?"}]}


def reply(status=200, text="An index.", **candidate):
    parts = [{"text": "hidden", "thought": True}, {"text": text}]
    body = {"candidates": [{"content": {"parts": parts}, **candidate}]}
    return httpx.Response(status, json=body)


class Google:
    """Stands in for httpx.post and keeps what was sent."""

    def __init__(self, *replies):
        self.replies = list(replies)
        self.calls = []

    def __call__(self, url, headers, json, timeout):
        self.calls.append((url, headers, json))
        answer = self.replies.pop(0)
        if isinstance(answer, Exception):
            raise answer
        return answer


def no_database():
    raise psycopg.OperationalError("no database here")


@pytest.fixture
def make_client(monkeypatch):
    def make(*replies, key="test-key", connect=no_database):
        google = Google(*replies)
        ask = chat.ask_gemini
        monkeypatch.setattr(chat, "load_key", lambda: key)
        monkeypatch.setattr(
            chat, "ask_gemini", lambda body, key: ask(body, key, google)
        )
        app = FastAPI()
        app.include_router(chat.create_router(connect))
        return TestClient(app), google

    return make


def test_is_off_without_a_key(make_client):
    client, google = make_client(key=None)

    assert client.get("/api/chat/status").json() == {"configured": False}
    assert client.post("/api/chat", json=ASK).status_code == 503
    assert google.calls == []


def test_answers_from_the_project_material(make_client):
    client, google = make_client(reply())
    body = {**ASK, "screen": "Selected year: 2025"}

    response = client.post("/api/chat", json=body)

    assert response.json() == {"answer": "An index."}
    url, headers, sent = google.calls[0]
    assert headers == {"x-goog-api-key": "test-key"}
    assert "test-key" not in url
    instructions = sent["systemInstruction"]["parts"][0]["text"]
    assert "GIS environmental risk score" in instructions  # chat_knowledge.md
    assert "Assess This Lease" in instructions  # helpText.js
    assert "Selected year: 2025" in sent["contents"][0]["parts"][0]["text"]
    assert sent["contents"][0]["parts"][1]["text"] == "What is NDVI?"


def test_lease_register_is_included_without_holders():
    class Connection:
        def execute(self, query):
            assert "name_of_le" not in query
            self.rows = [("Donimalai", "M1", "Iron", 595.94, None, "S", "B")]
            return self

        def fetchall(self):
            return self.rows

    text = chat.build_instructions(
        lambda: contextlib.nullcontext(Connection())
    )
    assert "Present leases (1)" in text
    assert "Donimalai | M1 | Iron | 595.94 | - | S | B" in text


def test_lease_query_fits_the_database(database):
    import main

    assert "Present leases (63)" in chat.read_leases(main.get_db_connection)


def test_uses_the_second_model_when_the_first_is_used_up(make_client):
    client, google = make_client(reply(429), reply(text="Second."))

    assert client.post("/api/chat", json=ASK).json() == {"answer": "Second."}
    assert [call[0].split("/")[-1] for call in google.calls] == [
        f"{model}:generateContent" for model in chat.MODELS
    ]


@pytest.mark.parametrize("replies, status", [
    ((reply(429), reply(429)), 429),
    ((reply(400), reply(400)), 503),
    ((httpx.ConnectError("x"), httpx.ReadTimeout("x")), 503),
    ((httpx.Response(200, json={"promptFeedback": {}}),), 502),
])
def test_google_failures_become_plain_messages(make_client, replies, status):
    client, _ = make_client(*replies)
    response = client.post("/api/chat", json=ASK)

    assert response.status_code == status
    assert "test-key" not in response.text


def test_marks_an_answer_that_was_cut_off():
    data = reply(finishReason="MAX_TOKENS").json()
    assert chat.read_answer(data) == "An index. …"


@pytest.mark.parametrize("body", [
    {"messages": []},
    {"messages": [{"role": "system", "text": "x"}]},
    {"messages": [{"role": "assistant", "text": "x"}]},
    {"messages": [{"role": "user", "text": "x" * 6001}]},
    {**ASK, "screen": "x" * 8001},
])
def test_refuses_bad_requests(make_client, body):
    client, google = make_client()
    assert client.post("/api/chat", json=body).status_code == 422
    assert google.calls == []


def test_other_websites_cannot_ask(make_client):
    client, google = make_client()
    response = client.post(
        "/api/chat", content="{}", headers={"Content-Type": "text/plain"}
    )
    assert response.status_code == 415
    assert google.calls == []


def test_rate_limit_per_address_in_total_and_over_time():
    limit = chat.RateLimit([(60, 2, 3), (1000, 3, 100)])

    assert [limit.allow("a", 0) for _ in range(3)] == [True, True, False]
    assert [limit.allow("b", 1) for _ in range(2)] == [True, False]
    assert limit.allow("a", 61)
    assert not limit.allow("a", 200)
    assert limit.allow("a", 1001)


def test_saving_the_key_keeps_the_other_settings(tmp_path):
    env_file = tmp_path / ".env"
    env_file.write_text("DB_NAME=minetwin\nGEMINI_API_KEY='old'\n")

    set_chat_key.save("new", env_file)

    assert env_file.read_text() == (
        "DB_NAME=minetwin\nGEMINI_API_KEY='new'\n"
    )
