// Keeps only the digits, at most 6. Used on code fields so a pasted "123 456" or "Code: 123456" works.
export function sixDigits(text: string) {
  return text.replace(/\D/g, '').slice(0, 6);
}
