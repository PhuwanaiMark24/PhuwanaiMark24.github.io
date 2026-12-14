"use client";

import { useActionState } from "react";
import Button from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import { adminCopy } from "@/content/admin";
import { ADMIN_LOGIN_ERROR } from "@/lib/admin-login-schema";
import { loginAdmin, type AdminLoginState } from "@/lib/admin-login-action";

const initialState: AdminLoginState = { status: "idle" };

// The /admin login form. A Client Component because useActionState is a hook.
// The form still works with JavaScript off: `action` is a Server Action, so
// the browser posts it as a normal form and the server answers with a page.
export default function AdminLoginForm() {
  // state: what the last try returned. pending: true while a try runs.
  const [state, formAction, pending] = useActionState(loginAdmin, initialState);

  // A wrong password shows under the field. The other two are about the whole
  // form, so they show in red below the button.
  let alertText: string | undefined;
  if (state.status === "rate-limited") alertText = adminCopy.rateLimited;
  if (state.status === "failed") alertText = adminCopy.failed;

  return (
    // noValidate: the server's answer is the only error message.
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <Field
        label={adminCopy.passwordLabel}
        name="password"
        type="password"
        autoComplete="current-password"
        error={state.status === "wrong" ? ADMIN_LOGIN_ERROR : undefined}
      />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? adminCopy.checking : adminCopy.submit}
        </Button>
      </div>
      {alertText && (
        <p role="alert" className="text-body text-danger">
          {alertText}
        </p>
      )}
    </form>
  );
}
