import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { userOfSession } from "./accounts.ts";
import type { User } from "./store.ts";

export const SESSION_COOKIE = "session";

export const currentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? userOfSession(token, Date.now()) : null;
});

export async function requireUser(returnTo: string): Promise<User> {
  return (await currentUser()) ?? redirect(`/login?next=${encodeURIComponent(returnTo)}`);
}

/** Only paths on this site, so a link cannot send people elsewhere after login. */
export const safePath = (path: string | undefined): string =>
  path && /^\/(?![/\\])/.test(path) ? path : "/";
