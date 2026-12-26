/** Dates of references, as APA 7 writes them: "2024", "2024, May", "2024, May 1". */

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "5", "05", "may" and "Sept." → the name of the month, or ''. */
const monthName = (month: string): string =>
  MONTHS[Number(month) - 1] ?? MONTHS.find((name) => month.length > 2 && name.toLowerCase().startsWith(month.slice(0, 3).toLowerCase())) ?? '';

export interface FoundDate {
  year: string;
  /** With month and day, where the file has them. */
  full: string;
}

export function dateFrom(year: string, month = '', day = ''): FoundDate {
  const name = monthName(month);
  const inMonth = name && Number(day) > 0 ? `${name} ${Number(day)}` : name;
  return { year, full: year && inMonth ? `${year}, ${inMonth}` : year };
}

/** "June 9, 2021", "9 June 2021", "June 2021"; null for any other text. */
function dateInWords(text: string): FoundDate | null {
  const [, before, month = '', after, year] = /^(\d{1,2}\s+)?(\p{L}{3,})\.?(\s+\d{1,2})?,?\s+(\d{4})$/u.exec(text) ?? [];
  return year && monthName(month) ? dateFrom(year, month, before ?? after) : null;
}
/** "June 9, 2021" → "2021, June 9"; any other text stays. */
export const yearFirst = (text: string): string => dateInWords(text)?.full ?? text;

/** Reads "2024-05-01", "2024/05/01/", "2024///", "2024-05-01/2024-05-03" and "May 1, 2024". Words such as "in press" stay as they are. */
export function readDate(text: string): FoundDate {
  const [, year, month, day] = /^(\d{4})(?:[/-](\d{1,2}))?(?:[/-](\d{1,2}))?/.exec(text) ?? [];
  return year && !/^\d{4}[a-z]/.test(text) ? dateFrom(year, month, day) : (dateInWords(text) ?? { year: text, full: text });
}
