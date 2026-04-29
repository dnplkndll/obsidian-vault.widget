import { React } from "uebersicht";

// ── Default settings ─────────────────────────────────────────────────────────
const DEFAULTS = {
  mode: "recent",           // "recent" | "pinned" | "daily"
  vault: `${process.env.HOME}/obsidian/dkendall/dkendall`,
  pinnedNote: "",           // relative path within vault, e.g. "welcome.md"
  noteCount: 8,
  refreshSecs: 30,
};

const STORAGE_KEY = "obsidian-vault-widget";

function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return { ...DEFAULTS, ...saved };
  } catch {
    return { ...DEFAULTS };
  }
}

function saveSettings(settings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

// ── Übersicht exports ─────────────────────────────────────────────────────────
const settings = loadSettings();

export const command = (dispatch) => {
  const s = loadSettings();
  const script = `${process.env.HOME}/.config/Übersicht/widgets/obsidian-vault.widget/lib/notes.sh`;
  return `bash "${script}" "${s.vault}" "${s.pinnedNote}"`;
};

export const refreshFrequency = (loadSettings().refreshSecs || 30) * 1000;

export const initialState = { loading: true, settings: loadSettings() };

export const updateState = (event, previousState) => {
  if (event.type === "UB/COMMAND_RAN") {
    try {
      const data = JSON.parse(event.output);
      return { ...previousState, loading: false, data, error: null };
    } catch (e) {
      return { ...previousState, loading: false, error: event.output };
    }
  }
  if (event.type === "SET_SETTINGS") {
    saveSettings(event.settings);
    return { ...previousState, settings: event.settings };
  }
  if (event.type === "TOGGLE_SETTINGS") {
    return { ...previousState, showSettings: !previousState.showSettings };
  }
  return previousState;
};

// ── Sub-components ────────────────────────────────────────────────────────────

function openNote(vault, path) {
  const vaultName = vault.split("/").pop();
  const encoded = encodeURIComponent(path.replace(/\.md$/, ""));
  window.location = `obsidian://open?vault=${encodeURIComponent(vaultName)}&file=${encoded}`;
}

function RecentNotes({ data, settings, dispatch }) {
  const notes = (data?.recent || []).slice(0, settings.noteCount);
  if (!notes.length) return <div className="empty">No notes found in vault.</div>;

  return (
    <div className="note-list">
      {notes.map((note, i) => (
        <div
          key={i}
          className="note-row"
          onClick={() => openNote(settings.vault, note.path)}
        >
          <div className="note-title">{note.title}</div>
          {note.preview && <div className="note-preview">{note.preview}</div>}
        </div>
      ))}
    </div>
  );
}

function DailyNote({ data, settings }) {
  const daily = data?.daily;
  if (!daily?.exists) {
    return (
      <div className="empty">
        <div className="empty-icon">📅</div>
        <div>No daily note for {daily?.date}</div>
        <div className="empty-hint">
          Create it in Obsidian with the Daily Notes plugin.
        </div>
      </div>
    );
  }
  const lines = (daily.content || "").split("\n").slice(0, 30);
  return (
    <div className="daily-content">
      {lines.map((line, i) => {
        if (/^#{1,3} /.test(line))
          return <div key={i} className="md-heading">{line.replace(/^#{1,3} /, "")}</div>;
        if (/^- \[x\]/.test(line))
          return <div key={i} className="md-task done">✓ {line.replace(/^- \[x\] /, "")}</div>;
        if (/^- \[ \]/.test(line))
          return <div key={i} className="md-task">{line.replace(/^- \[ \] /, "")}</div>;
        if (/^- /.test(line))
          return <div key={i} className="md-bullet">• {line.replace(/^- /, "")}</div>;
        if (line.trim() === "") return <div key={i} className="md-spacer" />;
        return <div key={i} className="md-line">{line}</div>;
      })}
    </div>
  );
}

function PinnedNote({ data, settings }) {
  const pinned = data?.pinned;
  if (!settings.pinnedNote) {
    return (
      <div className="empty">
        <div className="empty-icon">📌</div>
        <div>No pinned note set.</div>
        <div className="empty-hint">Set a note path in settings (⚙).</div>
      </div>
    );
  }
  if (!pinned?.exists) {
    return (
      <div className="empty">
        <div className="empty-icon">⚠️</div>
        <div>Note not found:</div>
        <div className="empty-hint">{settings.pinnedNote}</div>
      </div>
    );
  }
  const lines = (pinned.content || "").split("\n").slice(0, 30);
  return (
    <div className="daily-content">
      {lines.map((line, i) => {
        if (/^#{1,3} /.test(line))
          return <div key={i} className="md-heading">{line.replace(/^#{1,3} /, "")}</div>;
        if (/^- \[x\]/.test(line))
          return <div key={i} className="md-task done">✓ {line.replace(/^- \[x\] /, "")}</div>;
        if (/^- \[ \]/.test(line))
          return <div key={i} className="md-task">{line.replace(/^- \[ \] /, "")}</div>;
        if (/^- /.test(line))
          return <div key={i} className="md-bullet">• {line.replace(/^- /, "")}</div>;
        if (line.trim() === "") return <div key={i} className="md-spacer" />;
        return <div key={i} className="md-line">{line}</div>;
      })}
    </div>
  );
}

function SettingsPanel({ settings, dispatch }) {
  const [local, setLocal] = React.useState({ ...settings });

  function apply() {
    dispatch({ type: "SET_SETTINGS", settings: local });
    dispatch({ type: "TOGGLE_SETTINGS" });
  }

  return (
    <div className="settings-overlay" onClick={(e) => e.target === e.currentTarget && dispatch({ type: "TOGGLE_SETTINGS" })}>
      <div className="settings-panel">
        <div className="settings-title">Settings</div>

        <label>Display mode</label>
        <div className="mode-pills">
          {["recent", "daily", "pinned"].map((m) => (
            <button
              key={m}
              className={`pill ${local.mode === m ? "active" : ""}`}
              onClick={() => setLocal({ ...local, mode: m })}
            >
              {m === "recent" ? "Recent Notes" : m === "daily" ? "Daily Note" : "Pinned Note"}
            </button>
          ))}
        </div>

        <label>Vault path</label>
        <input
          className="settings-input"
          value={local.vault}
          onChange={(e) => setLocal({ ...local, vault: e.target.value })}
        />

        {local.mode === "pinned" && (
          <>
            <label>Pinned note (relative path)</label>
            <input
              className="settings-input"
              placeholder="e.g. welcome.md"
              value={local.pinnedNote}
              onChange={(e) => setLocal({ ...local, pinnedNote: e.target.value })}
            />
          </>
        )}

        {local.mode === "recent" && (
          <>
            <label>Number of notes</label>
            <input
              className="settings-input narrow"
              type="number"
              min="3"
              max="15"
              value={local.noteCount}
              onChange={(e) => setLocal({ ...local, noteCount: parseInt(e.target.value) })}
            />
          </>
        )}

        <label>Refresh (seconds)</label>
        <input
          className="settings-input narrow"
          type="number"
          min="10"
          max="600"
          value={local.refreshSecs}
          onChange={(e) => setLocal({ ...local, refreshSecs: parseInt(e.target.value) })}
        />

        <div className="settings-actions">
          <button className="btn-cancel" onClick={() => dispatch({ type: "TOGGLE_SETTINGS" })}>Cancel</button>
          <button className="btn-apply" onClick={apply}>Apply</button>
        </div>
      </div>
    </div>
  );
}

// ── Mode labels ───────────────────────────────────────────────────────────────
const MODE_LABEL = { recent: "Recent", daily: "Daily Note", pinned: "Pinned" };

// ── Main render ───────────────────────────────────────────────────────────────
export const render = ({ loading, data, error, settings: s = DEFAULTS, showSettings }, dispatch) => {
  const settings = s;

  return (
    <div className="widget">
      {showSettings && <SettingsPanel settings={settings} dispatch={dispatch} />}

      <div className="header">
        <div className="header-left">
          <span className="obsidian-icon">⬡</span>
          <span className="vault-name">{data?.vaultName || "Obsidian"}</span>
          <span className="mode-badge">{MODE_LABEL[settings.mode] || "Recent"}</span>
        </div>
        <button className="gear" onClick={() => dispatch({ type: "TOGGLE_SETTINGS" })}>⚙</button>
      </div>

      <div className="body">
        {loading && <div className="loading">Loading…</div>}
        {error && <div className="error">⚠ {String(error).slice(0, 120)}</div>}
        {!loading && !error && settings.mode === "recent" && <RecentNotes data={data} settings={settings} dispatch={dispatch} />}
        {!loading && !error && settings.mode === "daily"  && <DailyNote  data={data} settings={settings} />}
        {!loading && !error && settings.mode === "pinned" && <PinnedNote data={data} settings={settings} />}
      </div>
    </div>
  );
};

// ── Styles ────────────────────────────────────────────────────────────────────
export const className = `
  left: 20px;
  top: 20px;
  width: 320px;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif;
  font-size: 13px;
  color: #e8e8e8;

  .widget {
    background: rgba(28, 28, 30, 0.92);
    border-radius: 14px;
    overflow: hidden;
    box-shadow: 0 8px 32px rgba(0,0,0,0.5);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border: 1px solid rgba(255,255,255,0.08);
  }

  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 14px 10px;
    border-bottom: 1px solid rgba(255,255,255,0.07);
  }

  .header-left {
    display: flex;
    align-items: center;
    gap: 7px;
  }

  .obsidian-icon {
    font-size: 16px;
    color: #a78bfa;
  }

  .vault-name {
    font-weight: 600;
    font-size: 14px;
    color: #f0f0f0;
  }

  .mode-badge {
    font-size: 10px;
    color: #9ca3af;
    background: rgba(255,255,255,0.06);
    padding: 2px 7px;
    border-radius: 10px;
    text-transform: uppercase;
    letter-spacing: 0.4px;
  }

  .gear {
    background: none;
    border: none;
    color: #6b7280;
    font-size: 15px;
    cursor: pointer;
    padding: 2px 4px;
    border-radius: 6px;
    transition: color 0.15s;
    &:hover { color: #a78bfa; }
  }

  .body {
    padding: 8px 0 6px;
    max-height: 420px;
    overflow: hidden;
  }

  /* Recent notes */
  .note-list { display: flex; flex-direction: column; }

  .note-row {
    padding: 8px 14px;
    cursor: pointer;
    border-radius: 8px;
    margin: 1px 6px;
    transition: background 0.12s;
    &:hover { background: rgba(167,139,250,0.12); }
  }

  .note-title {
    font-weight: 500;
    font-size: 13px;
    color: #f0f0f0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .note-preview {
    font-size: 11px;
    color: #6b7280;
    margin-top: 2px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* Daily / Pinned note */
  .daily-content {
    padding: 6px 14px 8px;
    max-height: 380px;
    overflow: hidden;
  }

  .md-heading {
    font-weight: 600;
    font-size: 13px;
    color: #f0f0f0;
    margin: 8px 0 4px;
  }

  .md-task {
    color: #d1d5db;
    font-size: 12px;
    padding: 2px 0;
    &.done { color: #6b7280; text-decoration: line-through; }
  }

  .md-bullet { color: #d1d5db; font-size: 12px; padding: 2px 0; }
  .md-line   { color: #9ca3af; font-size: 12px; padding: 1px 0; }
  .md-spacer { height: 6px; }

  /* Empty states */
  .empty {
    padding: 24px 14px;
    text-align: center;
    color: #6b7280;
    font-size: 12px;
    line-height: 1.6;
  }
  .empty-icon { font-size: 24px; margin-bottom: 8px; }
  .empty-hint { font-size: 11px; color: #4b5563; margin-top: 4px; }

  .loading { padding: 20px 14px; color: #6b7280; font-size: 12px; text-align: center; }
  .error   { padding: 12px 14px; color: #f87171; font-size: 11px; }

  /* Settings overlay */
  .settings-overlay {
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.6);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 100;
    border-radius: 14px;
  }

  .settings-panel {
    background: #1c1c1e;
    border-radius: 12px;
    padding: 18px;
    width: 280px;
    border: 1px solid rgba(255,255,255,0.1);
    box-shadow: 0 20px 60px rgba(0,0,0,0.6);

    label {
      display: block;
      font-size: 11px;
      color: #9ca3af;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin: 12px 0 5px;
    }
  }

  .settings-title {
    font-weight: 600;
    font-size: 15px;
    color: #f0f0f0;
    margin-bottom: 4px;
  }

  .mode-pills {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }

  .pill {
    background: rgba(255,255,255,0.06);
    border: 1px solid rgba(255,255,255,0.1);
    border-radius: 20px;
    color: #9ca3af;
    font-size: 11px;
    padding: 4px 12px;
    cursor: pointer;
    transition: all 0.15s;
    &.active {
      background: rgba(167,139,250,0.2);
      border-color: #a78bfa;
      color: #a78bfa;
    }
    &:hover:not(.active) { color: #f0f0f0; }
  }

  .settings-input {
    width: 100%;
    background: rgba(255,255,255,0.06);
    border: 1px solid rgba(255,255,255,0.1);
    border-radius: 8px;
    color: #f0f0f0;
    font-size: 12px;
    padding: 6px 10px;
    box-sizing: border-box;
    &.narrow { width: 80px; }
    &:focus { outline: none; border-color: #a78bfa; }
  }

  .settings-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 16px;
  }

  .btn-cancel, .btn-apply {
    border: none;
    border-radius: 8px;
    font-size: 12px;
    font-weight: 500;
    padding: 6px 16px;
    cursor: pointer;
  }

  .btn-cancel {
    background: rgba(255,255,255,0.08);
    color: #9ca3af;
    &:hover { color: #f0f0f0; }
  }

  .btn-apply {
    background: #a78bfa;
    color: #fff;
    &:hover { background: #9f7aea; }
  }
`;
