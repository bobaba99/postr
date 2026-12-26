/** Tells the name of a group from the name of a person: "Mayo Clinic", "Statistics Canada", "The MathWorks, Inc.". */

/** Scripts that have no initials. */
const WRITTEN_IN_FULL = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

/** Words that names of several words have only when they belong to a group, in English and in French. */
const WORDS = [
  'of|for|and|the|without|associated|panel|climate',
  'inc|ltd|llc|llp|plc|pbc|corp|gmbh|company|companies|corporation',
  'organi[sz]ations?|society|association|institut(?:es?|ion)|cent(?:er|re)s?|departments?|ministry|agency|authority|administration|office|bureau|board|services?',
  'committee|council|commission|parliament|secretariat|union|federation|alliance|coalition|partnership|collaborat(?:ion|ive)|cooperative|consortium|network|group|team|forum|task force',
  'universit(?:y|ies)|colleges?|schools?|academ(?:y|ies)|hospitals?|clinics?|laborator(?:y|ies)|librar(?:y|ies)|museums?|observatory|biobank|registry',
  'foundation|trust|fund|bank|initiative|project|program(?:me)?|survey|investigators|collaborators|contributors|developers|editors|authors',
  'national|nations|international|world|united|global|federal|american|canadian|european|british|australian|african|asian',
  'research|substance|health(?:care)?|medic(?:al|ine)|sciences?|statistics|systems|technolog(?:y|ies)|software|media|news|times|rights|revenue|trends|parenthood|permanente',
  'diabetes|cancer|dementia|autism|epilepsy|asthma|nhs',
  'soci[ée]t[ée]|universit[ée]|instituts?|h[ôo]pita(?:l|ux)|[ée]coles?|minist[èe]re|gouvernement|conseil|agence|fondation|fonds|r[ée]seau|[ée]quipe|groupe|recherche|sant[ée]',
];
const GROUP = new RegExp(String.raw`(?<!\p{L})(?:${WORDS.join('|')})(?!\p{L})`, 'iu');
/** "Parkinson’s UK", "Many Labs 2" */
const NOT_OF_A_PERSON = /[’']s\s|\s\d+(?:\s|$)/;
/** "Genome Canada", "Alzheimer Europe": as a last word only, since people are called America and Asia, too. */
const PLACE_LAST = /\s(?:Canada|America|Europe|Australia|Zealand|Africa|Asia)$/;
/** "U.S. Fish and Wildlife Service", "UK Biobank" */
const COUNTRY_FIRST = /^(?:U\.\s?[SKN]\.|US|UK|UN|EU)\s/;

export const isGroup = (name: string): boolean =>
  WRITTEN_IN_FULL.test(name) || (/\S\s+\S/.test(name) && [GROUP, NOT_OF_A_PERSON, PLACE_LAST, COUNTRY_FIRST].some((sign) => sign.test(name)));

/** Of the words above, those that are surnames as well: "Bank S", "Service R". */
export const isSurnameToo = (word: string): boolean => /^(?:banks?|board|college|council|service|times|trust|union)$/i.test(word);

/** What stands behind the name of a company: "Inc.", "LLC". "Jane Co" is a person. */
const LEGAL_FORM = String.raw`(?:(?:inc|llc|llp|ltd|plc|pbc|corp|gmbh|company)\.?|co\.)`;
export const isLegalForm = (part: string): boolean => new RegExp(`^${LEGAL_FORM}$`, 'i').test(part);
/** "Merck & Co., Inc." → "Merck" */
export const withoutLegalForm = (name: string): string => name.replace(new RegExp(String.raw`(?:(?:\s*,\s*|\s+)(?:(?:&|and)\s+(?:${LEGAL_FORM}|co)|${LEGAL_FORM}))+$`, 'i'), '');

/** Google Scholar turns the names of groups around: "Team, R Core", "Organization, World Health". */
export const isLastWordOfGroup = (word: string): boolean =>
  /^(?:team|organi[sz]ation|association|group|consortium|collaboration|network|institute|society|committee|foundation|commission|initiative|agency|cent(?:er|re)|investigators|collaborators)$/i.test(word);
