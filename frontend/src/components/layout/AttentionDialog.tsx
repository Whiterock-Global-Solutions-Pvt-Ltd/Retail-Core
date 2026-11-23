"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { useApp } from "@/components/providers/AppProvider";
import { useToday } from "@/lib/utils/use-today";
import { playChime } from "@/lib/utils/chime";
import type { AppNotification } from "@/lib/notifications";

const TONE_DOT: Record<AppNotification["tone"], string> = {
  info: "bg-brand",
  warning: "bg-amber-500",
  danger: "bg-red-600",
};
/** Fired when the dialog is dismissed (so every reader re-checks) and by "Show today's summary" in the bell menu. */
const SEEN_EVENT = "rc:attention-seen";
export const SHOW_ATTENTION_EVENT = "rc:attention-show";

/** Called on sign-in: forget "seen today" so the dialog opens after every login. */
export function resetAttentionDialog() {
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith("rc.attentionSeen.")) localStorage.removeItem(key);
    }
  } catch {}
}

/** Open the "Needs your attention" dialog now, e.g. from the bell menu. */
export function showAttentionDialog() {
  window.dispatchEvent(new Event(SHOW_ATTENTION_EVENT));
}

/** Re-read when another tab changes it, when it is dismissed here, or when the window regains focus. */
function subscribeSeen(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(SEEN_EVENT, onChange);
  window.addEventListener("focus", onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(SEEN_EVENT, onChange);
    window.removeEventListener("focus", onChange);
  };
}

/** The day this user last dismissed the dialog; null on the server, so nothing shows until the browser has checked. */
function useSeenDay(key: string): string | null {
  return useSyncExternalStore(
    subscribeSeen,
    () => {
      try {
        return localStorage.getItem(key) ?? "";
      } catch {
        return "";
      }
    },
    () => null,
  );
}

const TONE_ORDER: Record<AppNotification["tone"], number> = { danger: 0, warning: 1, info: 2 };

/**
 * "Needs your attention today": shown once per day per user, on the first page they open.
 * Lists only things someone has to act on (the same items as the bell), most urgent first.
 * Not shown at all when nothing needs attention.
 */
export function AttentionDialog() {
  const { user, notifications, alertSound } = useApp();
  const router = useRouter();
  const today = useToday();
  const key = `rc.attentionSeen.${user.id}`;
  const seenDay = useSeenDay(key);
  // Opened on purpose from the bell menu (shown even if already seen today).
  const [requested, setRequested] = useState(false);
  const firstToday = today !== "" && seenDay !== null && seenDay !== today;
  const open = notifications.length > 0 && (requested || firstToday);

  useEffect(() => {
    const show = () => setRequested(true);
    window.addEventListener(SHOW_ATTENTION_EVENT, show);
    return () => window.removeEventListener(SHOW_ATTENTION_EVENT, show);
  }, []);

  // Play the chime once each time the dialog appears.
  useEffect(() => {
    if (open && alertSound) playChime();
  }, [open, alertSound]);

  const dismiss = () => {
    try {
      localStorage.setItem(key, today);
    } catch {}
    setRequested(false);
    window.dispatchEvent(new Event(SEEN_EVENT));
  };
  const items = [...notifications].sort((a, b) => TONE_ORDER[a.tone] - TONE_ORDER[b.tone]);
  const first = user.fullName.split(" ")[0];

  return (
    <Modal
      open={open}
      onClose={dismiss}
      title={`Good day, ${first} – needs your attention today`}
      description="Shown once a day. You can always find these under the bell in the top bar."
      footer={
        <>
          <Button variant="secondary" onClick={dismiss}>
            Dismiss for today
          </Button>
          <Button
            onClick={() => {
              dismiss();
              router.push("/dashboard");
            }}
          >
            Go to dashboard
          </Button>
        </>
      }
    >
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {items.map((n) => (
          <li key={n.id}>
            <Link
              href={n.href}
              onClick={dismiss}
              className="flex items-center gap-3 rounded-lg border border-line px-3 py-2.5 no-underline hover:bg-gray-50"
            >
              <span className={`size-2.5 shrink-0 rounded-full ${TONE_DOT[n.tone]}`} aria-hidden="true" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm font-semibold text-ink">{n.title}</span>
                <span className="text-xs text-muted">{n.detail}</span>
              </span>
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-ink-2">{n.count}</span>
              <ChevronRight className="size-4 text-muted" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
