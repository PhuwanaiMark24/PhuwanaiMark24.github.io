"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { deleteMessage } from "@/lib/db";
import { describeError } from "@/lib/describe-error";

// A Message id is a UUID. Anything else is not an id we gave out.
const idSchema = z.uuid();

// Where the Owner lands after a delete: the list, with or without an error.
const LIST_PATH = "/admin";
const ERROR_PATH = "/admin?error=delete";

// The Server Action behind a Delete button (ADR-0003). First it checks that
// the Owner is logged in, because anyone who knows the address of a Server
// Action can call it. Then the id from the form is checked, as every FormData
// value is untrusted. Deleting a Message that is already gone
// counts as done: the Owner wanted it gone and it is.
export async function deleteMessageAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const parsed = idSchema.safeParse(formData.get("id"));
  if (!parsed.success) {
    redirect(ERROR_PATH);
  }

  try {
    await deleteMessage(parsed.data);
  } catch (error) {
    // Log the error's name only: a message can repeat what a Visitor wrote.
    console.error(`Deleting a message failed: ${describeError(error)}`);
    redirect(ERROR_PATH);
  }

  revalidatePath(LIST_PATH);
  // redirect() works by throwing, so it comes last.
  redirect(LIST_PATH);
}
