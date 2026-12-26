/** Tells the name of a group from the name of a person: "Mayo Clinic", "Statistics Canada", "The MathWorks, Inc.". */

/** Scripts that have no initials. */
const WRITTEN_IN_FULL = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

/** Words that names of several words have only when they belong to a group, in English and in French. */
const WORDS = [
  'of|for|and|the|without|associated|panel|climate',
  'government|congress|senate|army|navy|treasury',
  'inc|ltd|llc|llp|plc|pbc|corp|gmbh|company|companies|corporation',
  'organi[sz]ations?|society|association|institut(?:es?|ion)|cent(?:er|re)s?|departments?|ministry|agency|authority|administration|office|bureau|board|services?',
  'committee|council|commission|parliament|secretariat|union|federation|alliance|coalition|partnership|collaborat(?:ion|ive)|cooperative|consortium|network|group|team|forum|task force',
  'universit(?:y|ies)|colleges?|schools?|academ(?:y|ies)|hospitals?|clinics?|laborator(?:y|ies)|librar(?:y|ies)|museums?|observatory|biobank|registry',
  'foundation|trust|fund|bank|initiative|project|program(?:me)?|survey|investigators|collaborators|contributors|developers|editors|authors',
  'national|nations|international|world|united|global|federal|american|canadian|european|british|australian|african|asian',
  'research|substance|health(?:care)?|medic(?:al|ine)|sciences?|statistics|systems|technolog(?:y|ies)|software|media|news|times|rights|revenue|trends|parenthood|permanente',
  'diabetes|cancer|dementia|autism|epilepsy|asthma|nhs',
  'soci[ée]t[ée]|universit[ée]|instituts?|h[ôo]pita(?:l|ux)|[ée]coles?|minist[èe]re|gouvernement|conseil|agence|fondation|fonds|r[ée]seau|[ée]quipe|groupe|recherche|santé|autorit[ée]',
];
const GROUP = new RegExp(String.raw`(?<!\p{L})(?:${WORDS.join('|')})(?!\p{L})`, 'iu');
/** "Parkinson’s UK", "Many Labs 2" */
const NOT_OF_A_PERSON = /[’']s\s|\s\d+(?:\s|$)/;
/** "Genome Canada", "Alzheimer Europe": as a last word only, since people are called America and Asia, too. */
const PLACE_LAST = /\s(?:Canada|America|Europe|Australia|Zealand|Africa|Asia)$/;
/** "U.S. Fish and Wildlife Service", "UK Biobank" */
const COUNTRY_FIRST = /^(?:U\.\s?[SKN]\.|US|UK|UN|EU)\s/;
export const isOfCountry = (name: string): boolean => COUNTRY_FIRST.test(name);

/** Of the words above, those that are surnames as well: "Jane R. Bank", "S. Service". */
const isSurnameToo = (word: string): boolean => /^(?:banks?|board|college|conseil|council|fund|service|times|trust|union)$/i.test(word);
/** Initials right before the last word show a person: "U. S. Rao", "J R Bank", "Jane R. School". "Vitamin D Council" has a letter in its name. */
const INITIALS_AND_LAST = /^(?:(?:(?:(?:\p{Lu}\p{Ll}?\.-?)+|\p{Lu}) )+|(\S.*) (?:\p{Lu}\.-?)+ )(\S+)$/u;

export function isGroup(name: string): boolean {
  if (WRITTEN_IN_FULL.test(name)) return true;
  const [, begin, last = ''] = INITIALS_AND_LAST.exec(name) ?? [];
  // "U.S. Congress" and "Office of U.S. Naps" are groups all the same
  if (last) return GROUP.test(begin ?? last) && (begin !== undefined || !isSurnameToo(last));
  return /\S\s+\S/.test(name) && [GROUP, NOT_OF_A_PERSON, PLACE_LAST, COUNTRY_FIRST].some((sign) => sign.test(name));
}

/** Groups that write themselves with their letters. A form that asks for commas gets "WHO, UNICEF", which is not "Doe, JA". */
const KNOWN_BY_LETTERS =
  /^(?:WHO|PAHO|UNICEF|UNESCO|UNAIDS|UNHCR|UNDP|UNEP|UNFPA|FAO|IFAD|WFP|ILO|IMF|OECD|IPCC|IAEA|IUCN|WWF|IEEE|NASA|NOAA|USGS|USDA|NIH|NIMH|NSF|CDC|ECDC|FDA|EPA)$/;
export const areTwoGroups = (one: string, other: string): boolean =>
  KNOWN_BY_LETTERS.test(one) || (KNOWN_BY_LETTERS.test(other) && /^\p{Lu}{3,}$/u.test(one));

/** What stands behind the name of a company: "Inc.", "LLC". "Jane Co" is a person. */
const LEGAL_FORM = String.raw`(?:(?:inc|llc|llp|ltd|plc|pbc|corp|gmbh|company)\.?|co\.)`;
export const isLegalForm = (part: string): boolean => new RegExp(`^${LEGAL_FORM}$`, 'i').test(part);
/** "Merck & Co., Inc." → "Merck" */
export const withoutLegalForm = (name: string): string => name.replace(new RegExp(String.raw`(?:(?:\s*,\s*|\s+)(?:(?:&|and)\s+(?:${LEGAL_FORM}|co)|${LEGAL_FORM}))+$`, 'i'), '');

const LAST_WORD = new RegExp(
  '^(?:team|organi[sz]ation|association|group|consortium|collaboration|network|institute|society|committee|foundation|commission|initiative|agency' +
    '|investigators|collaborators|nations|university|academy|federation|alliance|administration|department|ministry|government|authority)$',
  'i',
);
/** Words that end the names of groups. */
export const isLastWordOfGroup = (word: string): boolean => LAST_WORD.test(word) || /^cent(?:er|re)$/i.test(word) || isSurnameToo(word);

/** Google Scholar turns the names of groups around: "Team, R Core", "Bank, World". "Center, Jane R." and "Bank, Jane" are people. */
export function isGroupTurnedAround(last: string, first: string): boolean {
  if (isSurnameToo(last)) return GROUP.test(first);
  return LAST_WORD.test(last) || (/^cent(?:er|re)$/i.test(last) && !/(?:^|\s)\p{Lu}{1,3}\.?$|\p{Lu}\.$/u.test(first));
}
