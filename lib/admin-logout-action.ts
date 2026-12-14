"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE_NAME, adminCookieOptions } from "@/lib/admin-cookie";
import { ADMIN_LOGIN_PATH, requireAdmin } from "@/lib/admin-auth";

// The Server Action behind the Log out button (ADR-0003). Like every admin
// action it checks the session first.
export async function logoutAdmin(): Promise<void> {
  await requireAdmin();
  // Same name, same path and same settings as when the cookie was set, with
  // maxAge 0: the browser drops it at once. A different path would leave the
  // old cookie in place.
  (await cookies()).set(ADMIN_COOKIE_NAME, "", {
    ...adminCookieOptions(),
    maxAge: 0,
  });
  // redirect() works by throwing, so it comes last.
  redirect(ADMIN_LOGIN_PATH);
}
