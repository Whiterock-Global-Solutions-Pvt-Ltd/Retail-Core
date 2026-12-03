import Link from "next/link";
import type { ReactNode } from "react";
import { Download, ExternalLink, File, FileImage, FileSpreadsheet, FileText, FileType2, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DocumentItem {
  name: string;
  /** Link to the stored file. Without it the card shows, but there's nothing to open yet. */
  url?: string;
  /** Size in bytes, if known. */
  size?: number;
  /** What the document is, e.g. "Trade licence". Shown before the file format. */
  type?: string;
}

/** Icon, colour and label for a file, from its extension. */
function fileKind(name: string): { label: string; icon: ReactNode; tone: string } {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "pdf") return { label: "PDF", icon: <FileType2 className="size-4" />, tone: "bg-red-50 text-red-700" };
  if (["doc", "docx", "odt", "rtf", "txt"].includes(ext))
    return { label: ext === "txt" ? "Text" : "Word", icon: <FileText className="size-4" />, tone: "bg-blue-50 text-blue-700" };
  if (["xls", "xlsx", "csv", "ods"].includes(ext))
    return { label: ext === "csv" ? "CSV" : "Excel", icon: <FileSpreadsheet className="size-4" />, tone: "bg-green-50 text-green-700" };
  if (["png", "jpg", "jpeg", "gif", "webp", "heic", "svg"].includes(ext))
    return { label: "Image", icon: <FileImage className="size-4" />, tone: "bg-purple-50 text-purple-700" };
  return { label: ext ? ext.toUpperCase() : "File", icon: <File className="size-4" />, tone: "bg-gray-100 text-gray-700" };
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const iconButton =
  "inline-flex size-9 items-center justify-center rounded-lg border border-line bg-surface text-ink-2 transition-colors hover:bg-brand-soft hover:text-brand";

/**
 * Uploaded documents as file cards: type icon, name, and View / Download when a file link exists.
 * `addHref`: where to add documents (shown in the empty state). Plain markup, so server pages can use it.
 */
export function DocumentList({ documents, addHref }: { documents: (DocumentItem | string)[]; addHref?: string }) {
  const items = documents.map((d) => (typeof d === "string" ? { name: d } : d));

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-line-strong px-4 py-6 text-center">
        <span className="flex size-10 items-center justify-center rounded-full bg-brand-soft text-brand" aria-hidden="true">
          <FileText className="size-5" />
        </span>
        <p className="m-0 text-sm font-medium">No documents yet</p>
        <p className="m-0 text-xs text-muted">Registration, lease, licences and similar files.</p>
        {addHref && (
          <Link href={addHref} className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-brand no-underline hover:underline">
            <Plus className="size-4" aria-hidden="true" />
            Add documents
          </Link>
        )}
      </div>
    );
  }

  const missingFiles = items.some((d) => !d.url);

  return (
    <div className="flex flex-col gap-2">
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
        {items.map((d) => {
          const kind = fileKind(d.name);
          return (
            <li key={d.name} className="flex items-center gap-2.5 rounded-lg border border-line/70 bg-surface px-2.5 py-1.5 transition-colors hover:bg-brand-soft/40">
              <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-md", kind.tone)} aria-hidden="true">
                {kind.icon}
              </span>
              <div className="min-w-0 flex-1">
                <p className="m-0 truncate text-sm font-medium" title={d.name}>
                  {d.name}
                </p>
                <p className="m-0 text-[11px] leading-tight text-muted">
                  {d.type && <span className="font-semibold text-ink-2">{d.type} · </span>}
                  {kind.label}
                  {d.size !== undefined && ` · ${formatSize(d.size)}`}
                </p>
              </div>
              {d.url && (
                <div className="flex shrink-0 gap-1.5">
                  <a href={d.url} target="_blank" rel="noopener noreferrer" aria-label={`View ${d.name}`} title="View" className={iconButton}>
                    <ExternalLink className="size-4" aria-hidden="true" />
                  </a>
                  <a href={d.url} download={d.name} aria-label={`Download ${d.name}`} title="Download" className={iconButton}>
                    <Download className="size-4" aria-hidden="true" />
                  </a>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {missingFiles && (
        <p className="m-0 text-xs text-muted">Only file names are saved for now. View and Download appear once file uploads are connected to the server.</p>
      )}
      {addHref && (
        <Link href={addHref} className="inline-flex w-fit items-center gap-1 text-sm font-semibold text-brand no-underline hover:underline">
          <Plus className="size-4" aria-hidden="true" />
          Add more
        </Link>
      )}
    </div>
  );
}
