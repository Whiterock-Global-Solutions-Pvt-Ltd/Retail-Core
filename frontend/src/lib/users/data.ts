/**
 * Read functions for Users & Roles. Used by server components (pages).
 * They read the in-memory mock data today; swap the bodies for Django API calls later.
 */
import type { AppUser, AuditEntry, Role } from "@/types/users";
import { connection } from "next/server";
import { mockAudit, mockRoles, mockUsers } from "@/lib/mock-users";

export async function getUsers(): Promise<AppUser[]> {
  await connection(); // read at request time, not at build (Cache Components)
  // Django: GET /api/users/
  return [...mockUsers].sort((a, b) => a.id.localeCompare(b.id));
}

export async function getUser(id: string): Promise<AppUser | null> {
  await connection(); // read at request time, not at build (Cache Components)
  // Django: GET /api/users/<id>/   (return null on 404)
  return mockUsers.find((u) => u.id === id) ?? null;
}

export async function getRoles(): Promise<Role[]> {
  await connection(); // read at request time, not at build (Cache Components)
  // Django: GET /api/roles/
  return [...mockRoles];
}

/** Newest first. */
export async function getAuditLog(): Promise<AuditEntry[]> {
  await connection(); // read at request time, not at build (Cache Components)
  // Django: GET /api/audit-logs/?…filters   (page on the server once the log is large)
  return [...mockAudit].sort((a, b) => b.at.localeCompare(a.at) || b.id.localeCompare(a.id));
}

export async function getAuditEntry(id: string): Promise<AuditEntry | null> {
  await connection(); // read at request time, not at build (Cache Components)
  // Django: GET /api/audit-logs/<id>/
  return mockAudit.find((e) => e.id === id) ?? null;
}