/** Preprints stand alone, and the site that holds them is their source: "*Naps in cats*. bioRxiv. https://doi.org/…". */

/** "arXiv" last, since "PsyArXiv" has it in its name. */
export const PREPRINT_SITES = [
  'bioRxiv', 'medRxiv', 'PsyArXiv', 'SocArXiv', 'EarthArXiv', 'EdArXiv', 'ChemRxiv', 'Research Square', 'OSF Preprints', 'Preprints.org', 'SSRN', 'arXiv',
];

const ARXIV_NUMBER = /\b(\d{4}\.\d{4,5}|[a-z-]+(?:\.[A-Z]{2})?\/\d{7})(?:v\d+)?\b/;

/** The site that is named in the words of a file: "arXiv preprint arXiv:2301.12345 [cs]", "CoRR", "Available at SSRN 3556998". */
export const preprintSiteIn = (words: string): string | undefined =>
  // the name of arXiv in a list of computer science
  /^CoRR\b/.test(words) ? 'arXiv' : PREPRINT_SITES.find((name) => words.toLowerCase().includes(name.toLowerCase()));

/** The DOI that a site makes of its own number, or ''. */
export function doiOfPreprint(site: string, words: string): string {
  const arxiv = site === 'arXiv' && ARXIV_NUMBER.exec(words)?.[1];
  const ssrn = site === 'SSRN' && /\bSSRN\D{0,3}(\d{5,})\b/.exec(words)?.[1];
  return arxiv ? `10.48550/arXiv.${arxiv}` : ssrn ? `10.2139/ssrn.${ssrn}` : '';
}
