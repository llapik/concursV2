"""Collect feedback. Run from app/ with python3 server/feedback.py serve."""
import argparse
import csv
import json
import os
from pathlib import Path
import sqlite3
import sys
from uuid import UUID
from wsgiref.simple_server import make_server

DB = Path(os.environ.get("FEEDBACK_DB", Path(__file__).resolve().parent / "data" / "feedback.sqlite3"))
ORIGIN = os.environ.get("FEEDBACK_ORIGIN", "https://llapik.github.io")
FIELDS = ["created_utc", "role", "activity", "clarity", "completed", "comment"]


def connect():
    DB.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB, timeout=10)
    conn.execute("""CREATE TABLE IF NOT EXISTS feedback (
        receipt TEXT PRIMARY KEY, created_utc TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        role TEXT NOT NULL, activity TEXT NOT NULL, clarity INTEGER NOT NULL,
        completed INTEGER NOT NULL, comment TEXT NOT NULL
    )""")
    return conn


def validate(data):
    if not isinstance(data, dict):
        raise ValueError
    receipt = str(UUID(data["receipt"]))
    role, activity, clarity, completed, comment = (
        data[k] for k in ("role", "activity", "clarity", "completed", "comment")
    )
    if (role not in ("Студент", "Преподаватель", "Другой участник")
            or activity not in ("Занятие", "Самостоятельная работа", "Знакомство с модулем")
            or type(clarity) is not int or not 1 <= clarity <= 5
            or type(completed) is not int or not 0 <= completed <= 6
            or not isinstance(comment, str) or len(comment) > 1000):
        raise ValueError
    return receipt, role, activity, clarity, completed, comment.strip()


def application(env, start):
    headers = [("Content-Type", "application/json; charset=utf-8"), ("Cache-Control", "no-store"),
               ("Vary", "Origin")]
    origin = env.get("HTTP_ORIGIN", "")
    if origin == ORIGIN:
        headers.append(("Access-Control-Allow-Origin", ORIGIN))

    def response(status, value):
        start(status, headers)
        return [json.dumps(value, ensure_ascii=False).encode()]

    if env["PATH_INFO"] != "/api/feedback":
        return response("404 Not Found", {})
    if env["REQUEST_METHOD"] == "OPTIONS":
        headers.extend([("Access-Control-Allow-Methods", "POST, OPTIONS"),
                        ("Access-Control-Allow-Headers", "Content-Type")])
        return response("200 OK", {})
    if env["REQUEST_METHOD"] != "POST":
        return response("405 Method Not Allowed", {})
    if env.get("CONTENT_TYPE", "").split(";")[0] != "application/json":
        return response("415 Unsupported Media Type", {})
    try:
        length = int(env.get("CONTENT_LENGTH") or 0)
        if not 0 < length <= 12000:
            return response("413 Payload Too Large", {})
        row = validate(json.loads(env["wsgi.input"].read(length)))
    except (ValueError, KeyError, TypeError, AttributeError):
        return response("400 Bad Request", {})
    conn = connect()
    try:
        with conn:
            conn.execute("""INSERT INTO feedback(receipt,role,activity,clarity,completed,comment)
                VALUES (?,?,?,?,?,?) ON CONFLICT(receipt) DO NOTHING""", row)
            saved = conn.execute("SELECT receipt,role,activity,clarity,completed,comment FROM feedback WHERE receipt=?",
                                 (row[0],)).fetchone()
            if saved != row:
                return response("409 Conflict", {"existing": True, "receipt": row[0]})
    finally:
        conn.close()
    return response("200 OK", {"saved": True, "receipt": row[0]})


def export():
    conn = connect()
    try:
        writer = csv.writer(sys.stdout)
        writer.writerow(FIELDS)
        for row in conn.execute("SELECT " + ",".join(FIELDS) + " FROM feedback ORDER BY created_utc, rowid"):
            writer.writerow(["'" + v if isinstance(v, str) and v.lstrip().startswith(("=", "+", "-", "@")) else v
                             for v in row])
    finally:
        conn.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=["serve", "export"])
    parser.add_argument("--port", type=int, default=4392)
    args = parser.parse_args()
    if args.command == "export":
        export()
    else:
        with make_server("127.0.0.1", args.port, application) as server:
            server.serve_forever()
