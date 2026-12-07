import os
import mysql.connector
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from config import DB_CONFIG

FRONTEND_DIR = os.path.join(os.path.dirname(__file__), "..", "frontend")

app = Flask(__name__, static_folder=FRONTEND_DIR, static_url_path="")
CORS(app)

PRIORITIES = {"rendah", "sedang", "tinggi"}


def get_db():
    return mysql.connector.connect(**DB_CONFIG)


def query(sql, params=(), fetch=False, one=False):
    """Jalankan query; kembalikan data (SELECT) atau id baris (INSERT)."""
    conn = get_db()
    cur = conn.cursor(dictionary=True)
    try:
        cur.execute(sql, params)
        if fetch:
            rows = cur.fetchone() if one else cur.fetchall()
            return rows
        conn.commit()
        return cur.lastrowid
    finally:
        cur.close()
        conn.close()


def serialize(task):
    if not task:
        return None
    task["is_done"] = bool(task["is_done"])
    for key in ("due_date", "created_at", "updated_at"):
        if task.get(key):
            task[key] = task[key].isoformat()
    return task


@app.get("/")
def index():
    return send_from_directory(FRONTEND_DIR, "index.html")


@app.get("/api/tasks")
def list_tasks():
    status = request.args.get("status")  # semua | aktif | selesai
    sql = "SELECT * FROM tasks"
    if status == "aktif":
        sql += " WHERE is_done = 0"
    elif status == "selesai":
        sql += " WHERE is_done = 1"
    sql += " ORDER BY is_done, FIELD(priority,'tinggi','sedang','rendah'), due_date IS NULL, due_date"
    return jsonify([serialize(t) for t in query(sql, fetch=True)])


@app.post("/api/tasks")
def create_task():
    data = request.get_json(silent=True) or {}
    title = (data.get("title") or "").strip()
    if not title:
        return jsonify({"error": "Judul tugas wajib diisi."}), 400
    priority = data.get("priority", "sedang")
    if priority not in PRIORITIES:
        return jsonify({"error": "Prioritas tidak valid."}), 400

    new_id = query(
        "INSERT INTO tasks (title, description, priority, due_date) VALUES (%s,%s,%s,%s)",
        (title, data.get("description") or None, priority, data.get("due_date") or None),
    )
    task = query("SELECT * FROM tasks WHERE id=%s", (new_id,), fetch=True, one=True)
    return jsonify(serialize(task)), 201


@app.put("/api/tasks/<int:task_id>")
def update_task(task_id):
    data = request.get_json(silent=True) or {}
    title = (data.get("title") or "").strip()
    if not title:
        return jsonify({"error": "Judul tugas wajib diisi."}), 400
    if data.get("priority", "sedang") not in PRIORITIES:
        return jsonify({"error": "Prioritas tidak valid."}), 400

    query(
        "UPDATE tasks SET title=%s, description=%s, priority=%s, due_date=%s WHERE id=%s",
        (title, data.get("description") or None, data.get("priority", "sedang"),
         data.get("due_date") or None, task_id),
    )
    task = query("SELECT * FROM tasks WHERE id=%s", (task_id,), fetch=True, one=True)
    if not task:
        return jsonify({"error": "Tugas tidak ditemukan."}), 404
    return jsonify(serialize(task))


@app.patch("/api/tasks/<int:task_id>/toggle")
def toggle_task(task_id):
    query("UPDATE tasks SET is_done = 1 - is_done WHERE id=%s", (task_id,))
    task = query("SELECT * FROM tasks WHERE id=%s", (task_id,), fetch=True, one=True)
    if not task:
        return jsonify({"error": "Tugas tidak ditemukan."}), 404
    return jsonify(serialize(task))


@app.delete("/api/tasks/<int:task_id>")
def delete_task(task_id):
    query("DELETE FROM tasks WHERE id=%s", (task_id,))
    return jsonify({"message": "Tugas dihapus."})


if __name__ == "__main__":
    app.run(debug=True, port=5000)