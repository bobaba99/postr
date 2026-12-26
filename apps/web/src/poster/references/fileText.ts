/** The words of a chosen file: UTF-8 as a rule, UTF-16 with its mark, or the letters of an old Windows program. */
export const textOfFile = (bytes: ArrayBuffer): string => lettersOf(bytes).replaceAll('\0', ''); // the database refuses a poster with this sign

function lettersOf(bytes: ArrayBuffer): string {
  const [first, second] = new Uint8Array(bytes);
  if (first === 0xff && second === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (first === 0xfe && second === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  const text = new TextDecoder().decode(bytes);
  // a file with letters that UTF-8 can read is UTF-8, also when one of them is broken
  const isWindows = text.includes('\uFFFD') && !/[\u0080-\uFFFC]/.test(text);
  return isWindows ? new TextDecoder('windows-1252').decode(bytes) : text;
}
