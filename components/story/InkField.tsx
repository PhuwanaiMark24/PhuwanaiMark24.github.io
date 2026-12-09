type InkFieldProps = {
  // The hand-lettered label above the line.
  label: string;
  // Form field name; also used to build the ids, so keep it unique per page.
  name: string;
  type?: "text" | "email";
  // true renders a <textarea> instead of an <input>.
  multiline?: boolean;
  defaultValue?: string;
  autoComplete?: string;
  // Shown under the line and tied to it for screen readers.
  error?: string;
};

const outline =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

// A field on the paper of the Contact letter (scene 6): a hand-lettered label,
// and under it a line drawn in ink where the Visitor types in the typewriter
// font. It is the story-layer twin of components/ui/Field, which is made for
// the dark pages (dark box, pale text, pale red error) and can't be read on
// paper. The label is a real <label> (no placeholder), so it stays when the
// field is filled. The line is ink at 60%: about 4 to 1 on the paper, enough for
// a control's edge (3 to 1). Text is 16px so iOS does not zoom in on focus.
export default function InkField({
  label,
  name,
  type = "text",
  multiline = false,
  defaultValue,
  autoComplete,
  error,
}: InkFieldProps) {
  const id = `letter-${name}`;
  const errorId = `${id}-error`;

  const className = `block w-full scroll-mb-24 rounded-none border-0 border-b-2 bg-transparent px-0 py-1 font-typewriter text-body text-ink ${outline} ${
    error ? "border-stamp" : "border-ink/60"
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
      <label htmlFor={id} className="block font-handwriting text-hand text-ink">
        {label}
      </label>
      {multiline ? (
        <textarea rows={3} {...fieldProps} className={`resize-none ${className}`} />
      ) : (
        <input type={type} autoComplete={autoComplete} {...fieldProps} />
      )}
      {error && (
        <p id={errorId} className="mt-1 font-typewriter text-small text-stamp">
          {error}
        </p>
      )}
    </div>
  );
}
