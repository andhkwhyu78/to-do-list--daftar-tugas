// Jika frontend dibuka dari server lain (mis. Live Server), ganti dengan "http://localhost:5000/api/tasks"
const API = "/api/tasks";

const $ = (id) => document.getElementById(id);
const form = $("task-form");
const listEl = $("task-list");
let currentFilter = "semua";
let tasks = [];

async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Terjadi kesalahan pada server.");
  return data;
}

function showError(msg) {
  const el = $("error");
  el.textContent = msg || "";
  el.hidden = !msg;
}

async function loadTasks() {
  try {
    tasks = await request(`${API}?status=${currentFilter}`);
    showError("");
    render();
  } catch (e) {
    showError("Tidak bisa terhubung ke server. Pastikan Flask dan MySQL sudah berjalan.");
  }
}

function formatDate(iso) {
  return new Date(iso + "T00:00:00").toLocaleDateString("id-ID", {
    day: "numeric", month: "short", year: "numeric",
  });
}

function render() {
  listEl.innerHTML = "";
  $("empty").hidden = tasks.length > 0;
  const today = new Date().toISOString().slice(0, 10);

  tasks.forEach((t) => {
    const li = document.createElement("li");
    li.className = `task ${t.priority}${t.is_done ? " done" : ""}`;

    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = t.is_done;
    cb.setAttribute("aria-label", `Tandai selesai: ${t.title}`);
    cb.addEventListener("change", () => toggleTask(t.id));

    const body = document.createElement("div");
    body.className = "body";
    const title = document.createElement("div");
    title.className = "title";
    title.textContent = t.title; // textContent mencegah XSS
    body.appendChild(title);

    const meta = document.createElement("div");
    meta.className = "meta";
    const parts = [`Prioritas ${t.priority}`];
    if (t.due_date) parts.push(`Tenggat ${formatDate(t.due_date)}`);
    meta.textContent = parts.join(", ");
    if (t.due_date && t.due_date < today && !t.is_done) {
      const late = document.createElement("span");
      late.className = "late";
      late.textContent = " (terlambat)";
      meta.appendChild(late);
    }
    body.appendChild(meta);

    if (t.description) {
      const d = document.createElement("div");
      d.className = "meta";
      d.textContent = t.description;
      body.appendChild(d);
    }

    const edit = document.createElement("button");
    edit.className = "icon";
    edit.textContent = "Edit";
    edit.addEventListener("click", () => startEdit(t));

    const del = document.createElement("button");
    del.className = "icon danger";
    del.textContent = "Hapus";
    del.addEventListener("click", () => deleteTask(t.id, t.title));

    li.append(cb, body, edit, del);
    listEl.appendChild(li);
  });

  updateSummary();
}

async function updateSummary() {
  try {
    const all = await request(API);
    const done = all.filter((t) => t.is_done).length;
    $("summary").textContent = all.length
      ? `${done} dari ${all.length} tugas selesai`
      : "Belum ada tugas";
  } catch (_) { /* abaikan */ }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = {
    title: $("title").value,
    priority: $("priority").value,
    due_date: $("due_date").value,
    description: $("description").value,
  };
  const id = $("task-id").value;
  try {
    if (id) await request(`${API}/${id}`, { method: "PUT", body: JSON.stringify(payload) });
    else await request(API, { method: "POST", body: JSON.stringify(payload) });
    resetForm();
    loadTasks();
  } catch (err) {
    showError(err.message);
  }
});

async function toggleTask(id) {
  try { await request(`${API}/${id}/toggle`, { method: "PATCH" }); loadTasks(); }
  catch (err) { showError(err.message); }
}

async function deleteTask(id, title) {
  if (!confirm(`Hapus tugas "${title}"?`)) return;
  try { await request(`${API}/${id}`, { method: "DELETE" }); loadTasks(); }
  catch (err) { showError(err.message); }
}

function startEdit(t) {
  $("task-id").value = t.id;
  $("title").value = t.title;
  $("priority").value = t.priority;
  $("due_date").value = t.due_date || "";
  $("description").value = t.description || "";
  $("save-btn").textContent = "Simpan perubahan";
  $("cancel-btn").hidden = false;
  $("title").focus();
}

function resetForm() {
  form.reset();
  $("task-id").value = "";
  $("save-btn").textContent = "Tambah tugas";
  $("cancel-btn").hidden = true;
  showError("");
}
$("cancel-btn").addEventListener("click", resetForm);

document.querySelectorAll(".chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    document.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    currentFilter = chip.dataset.status;
    loadTasks();
  });
});

loadTasks();