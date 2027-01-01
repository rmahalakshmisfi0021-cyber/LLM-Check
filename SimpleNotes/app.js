const STORAGE_KEY = "simple-notes.notes";

const els = {
  list: document.getElementById("note-list"),
  emptyList: document.getElementById("empty-list"),
  search: document.getElementById("search"),
  newButton: document.getElementById("new-note"),
  emptyState: document.getElementById("empty-state"),
  form: document.getElementById("note-form"),
  title: document.getElementById("note-title"),
  body: document.getElementById("note-body"),
  deleteButton: document.getElementById("delete-note"),
  status: document.getElementById("saved-status"),
};

let notes = loadNotes();
let selectedId = null;
let saveTimer = null;

function loadNotes() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
}

function createId() {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function formatDate(iso) {
  return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function sortedNotes(filter) {
  const query = filter.trim().toLowerCase();
  return notes
    .filter((n) => !query || n.title.toLowerCase().includes(query) || n.body.toLowerCase().includes(query))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

function renderList() {
  const visible = sortedNotes(els.search.value);
  els.list.replaceChildren();

  for (const note of visible) {
    const li = document.createElement("li");
    li.className = "note-item" + (note.id === selectedId ? " active" : "");
    li.tabIndex = 0;
    li.dataset.id = note.id;

    const title = document.createElement("div");
    title.className = "note-item-title";
    title.textContent = note.title || "Untitled";

    const preview = document.createElement("div");
    preview.className = "note-item-preview";
    preview.textContent = note.body || "No content";

    const date = document.createElement("div");
    date.className = "note-item-date";
    date.textContent = formatDate(note.updatedAt);

    li.append(title, preview, date);
    els.list.append(li);
  }

  els.emptyList.classList.toggle("hidden", visible.length > 0);
}

function renderEditor() {
  const note = notes.find((n) => n.id === selectedId);
  els.emptyState.classList.toggle("hidden", Boolean(note));
  els.form.classList.toggle("hidden", !note);
  if (!note) return;

  els.title.value = note.title;
  els.body.value = note.body;
  els.status.textContent = "Saved";
}

function selectNote(id) {
  flushSave();
  selectedId = id;
  renderList();
  renderEditor();
  if (id && window.matchMedia("(min-width: 721px)").matches) els.body.focus();
}

function createNote() {
  const now = new Date().toISOString();
  const note = { id: createId(), title: "", body: "", createdAt: now, updatedAt: now };
  notes.push(note);
  persist();
  els.search.value = "";
  selectNote(note.id);
  els.title.focus();
}

function deleteSelected() {
  const note = notes.find((n) => n.id === selectedId);
  if (!note) return;
  const label = note.title || "Untitled";
  if (!window.confirm(`Delete "${label}"? This cannot be undone.`)) return;

  clearTimeout(saveTimer);
  notes = notes.filter((n) => n.id !== selectedId);
  persist();
  selectedId = null;
  renderList();
  renderEditor();
}

// Autosave: edits are written to localStorage shortly after typing stops.
function scheduleSave() {
  els.status.textContent = "Saving...";
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, 400);
}

function flushSave() {
  if (saveTimer === null) return;
  clearTimeout(saveTimer);
  saveTimer = null;
  const note = notes.find((n) => n.id === selectedId);
  if (!note) return;
  note.title = els.title.value.trim();
  note.body = els.body.value;
  note.updatedAt = new Date().toISOString();
  persist();
  renderList();
  els.status.textContent = "Saved";
}

els.newButton.addEventListener("click", createNote);

els.search.addEventListener("input", renderList);

els.list.addEventListener("click", (event) => {
  const item = event.target.closest(".note-item");
  if (item) selectNote(item.dataset.id);
});

els.list.addEventListener("keydown", (event) => {
  const item = event.target.closest(".note-item");
  if (item && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    selectNote(item.dataset.id);
  }
});

els.title.addEventListener("input", scheduleSave);
els.body.addEventListener("input", scheduleSave);
els.deleteButton.addEventListener("click", deleteSelected);
els.form.addEventListener("submit", (event) => event.preventDefault());
window.addEventListener("beforeunload", flushSave);

renderList();
renderEditor();
