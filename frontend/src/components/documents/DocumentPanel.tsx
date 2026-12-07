"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Download, ExternalLink, File, FileImage, FileSpreadsheet, FileText, FileType2, Lock, Trash2 } from "lucide-react";
import { Alert, ConfirmDialog, FileUploadField } from "@/components";
import { useApp } from "@/components/providers/AppProvider";
import { cn } from "@/lib/utils";
import { DOC_ACCEPT, DOC_AREA, MAX_DOC_MB, newDocsProblem, toNewDoc, type DocFile, type DocOwner } from "@/lib/documents";
import { addDocuments, deleteDocument } from "@/lib/documents/actions";

/** Icon, colour and label for a file, from its extension. */
function fileKind(name: string) {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "pdf") return { label: "PDF", Icon: FileType2, tone: "bg-red-50 text-red-700" };
  if (["doc", "docx", "odt", "rtf", "txt"].includes(ext)) return { label: "Word", Icon: FileText, tone: "bg-blue-50 text-blue-700" };
  if (["xls", "xlsx", "csv", "ods"].includes(ext)) return { label: ext === "csv" ? "CSV" : "Excel", Icon: FileSpreadsheet, tone: "bg-green-50 text-green-700" };
  if (["png", "jpg", "jpeg", "gif", "webp", "heic"].includes(ext)) return { label: "Image", Icon: FileImage, tone: "bg-purple-50 text-purple-700" };
  return { label: ext ? ext.toUpperCase() : "File", Icon: File, tone: "bg-gray-100 text-gray-700" };
}

const sizeLabel = (kb: number) => (kb < 1024 ? `${kb} KB` : `${(kb / 1024).toFixed(1)} MB`);
const dateLabel = (d: string) =>
  new Date(d.length === 10 ? `${d}T00:00:00` : d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const iconButton =
  "inline-flex size-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-2 transition-colors hover:bg-brand-soft hover:text-brand disabled:pointer-events-none disabled:opacity-40";

interface DocumentPanelProps {
  owner: DocOwner;
  /** The record the documents belong to, e.g. "SHP-KAN-001" */
  ownerId: string;
  documents: DocFile[];
  /** Shown in the empty state, e.g. "Registration, lease, certificates." */
  emptyHint?: string;
  /** Type given to new uploads, e.g. "Other" */
  uploadType?: string;
  /** Called after an upload or delete, e.g. to update a count in a tab */
  onChange?: (documents: DocFile[]) => void;
}

/**
 * A record's documents with View / Download, Upload and Delete. Each part shows only if the user's role
 * allows it (the module's Documents row in Users & Roles); the server checks again.
 */
export function DocumentPanel({ owner, ownerId, documents: initial, emptyHint, uploadType, onChange }: DocumentPanelProps) {
  const rights = useApp().access(DOC_AREA[owner]);
  const router = useRouter();
  const [documents, setDocuments] = useState(initial);
  const [toDelete, setToDelete] = useState<DocFile | null>(null);
  const [flash, setFlash] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [uploadKey, setUploadKey] = useState(0);

  function update(next: DocFile[]) {
    setDocuments(next);
    onChange?.(next);
  }

  if (!rights.view) {
    return (
      <p className="m-0 flex items-center gap-2 rounded-lg border border-dashed border-line-strong px-4 py-3 text-sm text-muted">
        <Lock className="size-4 shrink-0" aria-hidden="true" />
        You don&apos;t have permission to see these documents.
      </p>
    );
  }

  function upload(picked: File[]) {
    const files = picked.map((f) => toNewDoc(f, uploadType));
    const problem = newDocsProblem(files, documents);
    if (problem) return setFlash({ tone: "danger", text: problem });
    start(async () => {
      const res = await addDocuments(owner, ownerId, files);
      if (!res.ok) return setFlash({ tone: "danger", text: res.error });
      update([...documents, ...files.map((f) => ({ ...f, uploadedAt: new Date().toISOString() }))]);
      setFlash({ tone: "success", text: res.message });
      setUploadKey((k) => k + 1);
      router.refresh();
    });
  }

  function remove(doc: DocFile) {
    start(async () => {
      const res = await deleteDocument(owner, ownerId, doc.name);
      if (!res.ok) return setFlash({ tone: "danger", text: res.error });
      update(documents.filter((d) => d.name !== doc.name));
      setFlash({ tone: "success", text: res.message });
      router.refresh();
    });
  }

  const missingFiles = documents.some((d) => !d.url);

  return (
    <div className="flex flex-col gap-3" aria-busy={pending}>
      {flash && <Alert tone={flash.tone}>{flash.text}</Alert>}

      {documents.length === 0 ? (
        <div className="flex flex-col items-center gap-1 rounded-xl border border-dashed border-line-strong px-4 py-5 text-center">
          <FileText className="size-5 text-muted" aria-hidden="true" />
          <p className="m-0 text-sm font-medium">No documents yet</p>
          {emptyHint && <p className="m-0 text-xs text-muted">{emptyHint}</p>}
        </div>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
          {documents.map((d) => {
            const kind = fileKind(d.name);
            const meta = [
              d.type,
              kind.label,
              d.sizeKb !== undefined ? sizeLabel(d.sizeKb) : null,
              d.uploadedAt ? dateLabel(d.uploadedAt) : null,
              d.uploadedBy,
            ].filter(Boolean);
            return (
              <li key={d.name} className="flex items-center gap-2.5 rounded-lg border border-line/70 bg-surface px-2.5 py-1.5">
                <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-md", kind.tone)} aria-hidden="true">
                  <kind.Icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="m-0 truncate text-sm font-medium" title={d.name}>
                    {d.name}
                  </p>
                  <p className="m-0 text-[11px] leading-tight text-muted">{meta.join(" · ")}</p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  {d.url ? (
                    <>
                      <a href={d.url} target="_blank" rel="noopener noreferrer" aria-label={`View ${d.name}`} title="View" className={iconButton}>
                        <ExternalLink className="size-4" aria-hidden="true" />
                      </a>
                      <a href={d.url} download={d.name} aria-label={`Download ${d.name}`} title="Download" className={iconButton}>
                        <Download className="size-4" aria-hidden="true" />
                      </a>
                    </>
                  ) : (
                    <button type="button" disabled className={iconButton} aria-label={`Download ${d.name}`} title="Download">
                      <Download className="size-4" aria-hidden="true" />
                    </button>
                  )}
                  {rights.delete && (
                    <button
                      type="button"
                      onClick={() => setToDelete(d)}
                      disabled={pending}
                      aria-label={`Delete ${d.name}`}
                      title="Delete"
                      className={cn(iconButton, "hover:bg-red-50 hover:text-red-700")}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {missingFiles && documents.length > 0 && (
        <p className="m-0 text-xs text-muted">Only file names are saved for now. View and Download work once file uploads are connected to the server.</p>
      )}

      {rights.add && (
        <FileUploadField
          key={uploadKey}
          label={documents.length ? "Upload more documents" : "Upload documents"}
          accept={DOC_ACCEPT}
          multiple
          showNames={false}
          hint={`PDF, Word, Excel or image · up to ${MAX_DOC_MB} MB each`}
          onFiles={upload}
        />
      )}

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={() => toDelete && remove(toDelete)}
        title="Delete document?"
        message={`“${toDelete?.name ?? ""}” will be removed. This is recorded in the audit log.`}
        confirmLabel="Delete"
        danger
      />
    </div>
  );
}
