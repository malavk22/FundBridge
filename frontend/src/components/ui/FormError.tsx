// A message for a problem with the whole form (wrong password, server down).
// Field problems go under their own field with <Field error=...>.
export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-md border border-danger-line bg-danger-wash px-3 py-2.5 text-sm text-danger"
    >
      {message}
    </p>
  );
}
