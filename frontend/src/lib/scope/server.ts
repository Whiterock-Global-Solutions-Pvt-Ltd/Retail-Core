/**
 * Reads the top-bar Business / Shop scope on the server (pages, layouts).
 * Reading cookies makes the caller render per request, so call it inside <Suspense> (Cache Components).
 */
import { cookies } from "next/headers";
import { mockShops } from "@/lib/mock/data";
import { SCOPE_COOKIE, parseScope, type Scope } from "@/lib/scope";

export async function getScope(): Promise<Scope> {
  const store = await cookies();
  // Replace mockShops with the signed-in user's shops from the API.
  return parseScope(store.get(SCOPE_COOKIE)?.value, mockShops);
}
