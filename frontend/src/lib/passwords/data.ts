/**
 * Read functions for the Password Wallet. Used by server components (pages).
 * They read the in-memory mock data today; swap the bodies for Django API calls later.
 */
import { connection } from "next/server";
import { walletStore } from "@/lib/mock/passwords";
import type { StoredWalletEntry, WalletEntry } from "@/types/passwords";

// Django: GET /api/passwords/ — the list has no passwords in it
export async function getWalletEntries(): Promise<WalletEntry[]> {
  await connection(); // read at request time, not at build (Cache Components)
  return (
    walletStore
      // Take the password out, so it never reaches the browser with the list
      .map((stored): WalletEntry => {
        const entry: Partial<StoredWalletEntry> = { ...stored };
        delete entry.password;
        return entry as WalletEntry;
      })
      .sort((a, b) => a.name.localeCompare(b.name))
  );
}
