// What people type in a website field: "krishigrid.in". The server wants a full address with https://.
export function normaliseWebsite(input: string): string {
  const text = input.trim();
  if (!text) return '';
  return /^https?:\/\//i.test(text) ? text : `https://${text}`;
}
