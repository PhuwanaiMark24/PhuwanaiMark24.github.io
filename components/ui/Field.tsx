type FieldProps = {
  label: string;
  // Form field name; also used to build the ids, so keep it unique per page.
  name: string;
  type?: "text" | "email" | "password";
  // true renders a <textarea> instead of an <input>.
  multiline?: boolean;
  defaultValue?: string;
  autoComplete?: string;
  // Shown under the field and tied to it for screen readers.
  error?: string;
};

// Label + input (or textarea) + error text (DESIGN.md §8 Form controls).
// The label always sits above the field; no placeholder text.
export default function Field({
  label,
  name,
  type = "text",
  multiline = false,
  defaultValue,
  autoComplete,
  error,
}: FieldProps) {
  const id = `field-${name}`;
  const errorId = `${id}-error`;

  const className = `w-full rounded-md border bg-surface px-4 py-2 text-body text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
    error ? "border-danger" : "border-border-strong"
  }`;

  // Props shared by <input> and <textarea>.
  const fieldProps = {
    id,
    name,
    defaultValue,
    className,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? errorId : undefined,
  };

  return (
    <div>
      <label htmlFor={id} className="block text-small text-text">
        {label}
      </label>
      <div className="mt-2">
        {multiline ? (
          <textarea rows={6} {...fieldProps} />
        ) : (
          <input type={type} autoComplete={autoComplete} {...fieldProps} />
        )}
      </div>
      {error && (
        <p id={errorId} className="mt-2 text-small text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
