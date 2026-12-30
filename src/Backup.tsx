import { useRef, useState } from "react";
import { backupText, restoreBackup, type BarState } from "./store";

export function downloadData(text: string, label = "home-bar") {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  link.download = label + "-" + new Date().toISOString().slice(0, 10) + ".json";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export function Backup({ state, restore, problem }: {
  state: BarState;
  restore: (next: BarState) => boolean;
  problem: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function choose(file: File) {
    setBusy(true);
    setMessage("");
    try {
      if (file.size > 16 * 1024 * 1024) throw new Error();
      const next = restoreBackup(await file.text());
      const summary = next.items.length + " items, " + next.customRecipes.length + " custom recipes and " +
        next.savedMenus.length + " saved menus.";
      if (window.confirm(summary + "\n\nReplace this browser’s bar? This overwrites current edits. Download a backup first if you want to keep them.")) {
        if (restore(next)) window.location.reload();
        else setMessage("Restore failed. Check storage space and reload before trying again. Your saved bar is unchanged.");
      }
    } catch {
      setMessage("Choose a valid Home Bar backup up to 16 MB. Your bar is unchanged.");
    } finally {
      setBusy(false);
    }
  }
  return <details className="bar-backup">
    <summary>Account settings</summary>
    <div className="backup-options">
      <h2>Bar data</h2>
      <p className="storage-note">{problem ? "Changes in this tab may be temporary." : "Saved in this browser only."} Use a backup to move your bar to another device.</p>
      <button className="collection-action" onClick={() => downloadData(backupText(state))}>Download backup</button>
      <button className="collection-action" disabled={busy} onClick={() => input.current?.click()}>Restore backup</button>
      <input hidden ref={input} type="file" accept=".json,application/json" onChange={event => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (file) void choose(file);
      }} />
      {message && <p role="alert">{message}</p>}
    </div>
  </details>;
}
