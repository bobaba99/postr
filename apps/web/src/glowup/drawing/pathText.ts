/** Reads the text of an SVG path, command by command. */

/** How many numbers each path command takes. */
const NUMBERS: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };

/** Reads a path command by command; a repeated command may leave its letter out. */
export function* commandsOf(path: string): Generator<[command: string, numbers: number[]]> {
  const NUMBER = /^[\s,]*([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)/i;
  const FLAG = /^[\s,]*([01])/; // the two switches of an arc may be written without a space after them
  let at = 0;
  let command = '';
  while (at < path.length) {
    const letter = /^[\s,]*([a-zA-Z])/.exec(path.slice(at));
    if (letter) {
      command = letter[1]!;
      at += letter[0].length;
      if (NUMBERS[command.toUpperCase()] === 0) {
        yield [command, []];
        continue;
      }
    }
    const count = NUMBERS[command.toUpperCase()];
    if (!count) return;
    const numbers: number[] = [];
    for (let i = 0; i < count; i += 1) {
      const isFlag = command.toUpperCase() === 'A' && (i === 3 || i === 4);
      const found = (isFlag ? FLAG : NUMBER).exec(path.slice(at));
      if (!found) return;
      numbers.push(Number(found[1]));
      at += found[0].length;
    }
    yield [command, numbers];
    if (command === 'M') command = 'L';
    if (command === 'm') command = 'l';
    if (!path.slice(at).trim()) return;
  }
}
