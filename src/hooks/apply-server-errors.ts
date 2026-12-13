import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import type { FieldErrors } from "@/types/action";

/** Maps field errors returned by a Server Action onto React Hook Form fields. */
export function applyServerErrors<T extends FieldValues>(setError: UseFormSetError<T>, fieldErrors?: FieldErrors) {
  if (!fieldErrors) return;
  for (const [name, messages] of Object.entries(fieldErrors)) {
    if (messages?.[0]) setError(name as Path<T>, { type: "server", message: messages[0] });
  }
}
