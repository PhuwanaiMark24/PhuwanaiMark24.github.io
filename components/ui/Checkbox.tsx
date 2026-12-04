import type { ReactNode } from "react";

type CheckboxProps = {
  // Form field name; also used to build the ids, so keep it unique per page.
  name: string;
  // Can hold a link, e.g. to the Privacy page.
  label: ReactNode;
  defaultChecked?: boolean;
  // Shown under the checkbox and tied to it for screen readers.
  error?: string;
};

// Checkbox with a label to its right (DESIGN.md §8 Form controls).
export default function Checkbox({
  name,
  label,
  defaultChecked,
  error,
}: CheckboxProps) {
  const id = `checkbox-${name}`;
  const errorId = `${id}-error`;

  return (
    <div>
      <div className="flex items-start gap-2">
        <input
          type="checkbox"
          id={id}
          name={name}
          defaultChecked={defaultChecked}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="mt-1 size-4 shrink-0 accent-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        />
        <label htmlFor={id} className="text-small text-text">
          {label}
        </label>
      </div>
      {error && (
        <p id={errorId} className="mt-2 text-small text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
