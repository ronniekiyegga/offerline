"use client";

import { FileSpreadsheet } from "lucide-react";
import { useRef, useState } from "react";
import { applicationsApi, type CsvPreview } from "@/lib/applications/api-client";
import { Modal, ModalActions, modalField, modalPrimaryButton, modalSecondaryButton } from "./modal";

type Props = { mode: "import" | "export"; onClose: () => void; onImported: (count: number) => void };

export function CsvDialog({ mode, onClose, onImported }: Props) {
  const [csv, setCsv] = useState("");
  const [preview, setPreview] = useState<CsvPreview | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);

  async function run(action: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try { await action(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Please try again."); }
    finally { pending.current = false; setBusy(false); }
  }

  async function readFile(file: File | undefined) {
    if (pending.current) return;
    setPreview(null);
    setCsv("");
    if (!file) return;
    await run(async () => {
      if (file.size > 1024 * 1024) throw new Error("CSV files must be 1 MB or smaller.");
      const contents = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
      const result = await applicationsApi.importCsv(contents, false);
      setCsv(contents);
      setPreview(result);
    });
  }

  async function exportFile() {
    const { csv: contents } = await applicationsApi.exportCsv();
    const url = URL.createObjectURL(new Blob([contents], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `offerline-applications-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onClose();
  }

  return <Modal open onOpenChange={(open) => { if (!open && !pending.current) onClose(); }} icon={<FileSpreadsheet />}
    title={mode === "import" ? "Import applications" : "Export applications"}
    description={mode === "import" ? "Preview your CSV before adding applications." : "Download all active and closed applications, including notes and the current next step. History and completed steps are not included."}>
    {mode === "import" && <div className="mt-5 space-y-4 text-ui">
      <p className="text-modal-muted">UTF-8 CSV · up to 500 rows · 1 MB maximum. Company and role are required. Optional columns: jobUrl, location, workMode, stage, notes, nextStep, nextStepDueDate (YYYY-MM-DD).</p>
      <p className="text-modal-muted">Matching company, role and job link are skipped, including duplicates within the file. Existing applications are never overwritten.</p>
      <label className="block">CSV file<input type="file" accept=".csv,text/csv" disabled={busy} className={modalField}
        onChange={(event) => void readFile(event.target.files?.[0])} /></label>
      {preview && <div>
        <p role="status">{preview.ready} new · {preview.duplicates} duplicates · {preview.invalid} invalid</p>
        {preview.invalid > 0 && <p className="mt-2 text-modal-muted">Fix the invalid rows and choose the corrected file. Nothing has been imported.</p>}
        <ul aria-label="CSV preview" className="mt-3 max-h-56 space-y-3 overflow-y-auto rounded-control border border-modal-field-edge p-3">
          {preview.rows.map((row) => <li key={row.row} className="break-words">
            <p>Row {row.row}: {row.company || "(missing company)"} · {row.role || "(missing role)"} — {row.status}</p>
            {row.errors.map((message, index) => <p key={index} className="text-[#ff9aa9]">{message}</p>)}
          </li>)}
        </ul>
      </div>}
    </div>}
    {error && <p role="alert" className="mt-4 text-ui text-[#ff9aa9]">{error}</p>}
    {busy && <p role="status" className="mt-4 text-ui text-modal-muted">{mode === "export" ? "Preparing export…" : "Processing CSV…"}</p>}
    <ModalActions>
      <button type="button" className={modalSecondaryButton} disabled={busy} onClick={onClose}>Cancel</button>
      <button type="button" className={modalPrimaryButton} disabled={busy || (mode === "import" && (!preview || preview.invalid > 0 || preview.ready === 0))}
        onClick={() => void run(async () => {
          if (mode === "export") await exportFile();
          else {
            const result = await applicationsApi.importCsv(csv, true);
            onImported(result.added);
            onClose();
          }
        })}>{mode === "export" ? "Download CSV" : "Import applications"}</button>
    </ModalActions>
  </Modal>;
}
