type AvatarProps = {
  initials: string;
  // "company": outlined square with the initials in ink. "person": solid black circle.
  shape?: 'company' | 'person';
  size?: number;
};

export function Avatar({ initials, shape = 'company', size = 36 }: AvatarProps) {
  const isPerson = shape === 'person';
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center font-semibold ${
        isPerson ? 'bg-ink text-white' : 'border border-ink text-ink'
      }`}
      style={{
        width: size,
        height: size,
        fontSize: size / 3,
        borderRadius: isPerson ? '50%' : size >= 56 ? 14 : 8,
      }}
    >
      {initials}
    </span>
  );
}
