/** Authors as people type them into References › Manual Entry. */
import { describe, expect, it } from 'vitest';
import { namesIn } from '../names';

describe('the same two people, however they are typed', () => {
  it.each([
    'Smith J, Doe A', 'Smith J., Doe A.', 'Smith J and Doe A', 'Smith J & Doe A', 'Smith J, and Doe A',
    'Smith, J., Doe, A.', 'Smith, J., & Doe, A.', 'Smith, J. and Doe, A.', 'Smith, J.; Doe, A.', 'J. Smith, A. Doe', 'J. Smith and A. Doe',
    '  Smith,  J. ,&  Doe,A. ',
  ])('%s', (typed) => {
    expect(namesIn(typed).map((name) => name.replace(/\./g, ''))).toEqual(['Smith, J', 'Doe, A']);
  });
  it.each([
    'Jane Smith, Alice Doe', 'Jane Smith and Alice Doe', 'Smith, Jane; Doe, Alice', 'Smith, Jane; and Doe, Alice', 'Smith, Jane; & Doe, Alice',
    'Smith, Jane and Doe, Alice', 'Smith, Jane & Doe, Alice',
  ])('%s', (typed) => {
    expect(namesIn(typed)).toEqual(['Smith, Jane', 'Doe, Alice']);
  });
});

it.each([
  ['one person', 'Smith, Jane', ['Smith, Jane']],
  ['one person with two first names', 'Smith, Jane A.', ['Smith, Jane A.']],
  ['one person with two surnames', 'Velasco Rodríguez, María', ['Velasco Rodríguez, María']],
  ['one person with a small word', 'van Dyke, Jane', ['van Dyke, Jane']],
  ['one person with small words and two first names', 'de la Cruz, Ana María', ['de la Cruz, Ana María']],
  ['small words after the first name', 'Jane van Dyke, Ana de la Cruz', ['van Dyke, Jane', 'de la Cruz, Ana']],
  ['a hyphen in both names', 'Santos-García S, Su D-P', ['Santos-García, S', 'Su, D-P']],
  ['a "Jr."', 'John Smith Jr., Smith, B., Jr.', ['Smith, John, Jr.', 'Smith, B., Jr.']],
  ['a surname and a "Jr."', 'Smith, Jr.', ['Smith, Jr.']],
  ['a "Jr." after a comma', 'Jane Doe and John Smith, Jr.', ['Doe, Jane', 'Smith, John, Jr.']],
  ['a "Jr." after both names', 'Smith, John, Jr.', ['Smith, John, Jr.']],
  ['a "Jr." after both names of the first', 'Smith, John, Jr., & Doe, Alice', ['Smith, John, Jr.', 'Doe, Alice']],
  ['a "Jr." between the names', 'Smith Jr., John and Doe, Alice', ['Smith Jr., John', 'Doe, Alice']],
  ['a "Jr" after initials', 'Smith J Jr, Doe A', ['Smith, J, Jr', 'Doe, A']],
  ['a number after the names', 'John Smith III, Alice Doe', ['Smith, John, III', 'Doe, Alice']],
  ['a number after a comma', 'Smith, John, III and Doe, Alice, IV', ['Smith, John, III', 'Doe, Alice, IV']],
  ['surnames alone', 'Smith, Doe & Roe', ['Smith', 'Doe', 'Roe']],
  ['a number between the names', 'Smith III, John', ['Smith III, John']],
  ['initials that look like a "Jr." or a number', 'Smith JR, Ivanov IV, López Roe SR', ['Smith, JR', 'Ivanov, IV', 'López Roe, SR']],
  ['such initials beside one other person', 'Ivanov IV, Doe A', ['Ivanov, IV', 'Doe, A']],
  ['such initials after a comma', 'Ivanov, IV and Doe, Alice', ['Ivanov, IV', 'Doe, Alice']],
  ['a group', 'World Health Organization', ['World Health Organization']],
  ['a group with a country at its end', 'Cat Research UK', ['Cat Research UK']],
  ['a group that only its "of" gives away', 'Friends of Cats', ['Friends of Cats']],
  ['a group with "and" in its name', 'Centers for Nap Control and Prevention', ['Centers for Nap Control and Prevention']],
  ['a group that is a company', 'Yarn & Co., Inc.', ['Yarn & Co., Inc.']],
  ['a company after a comma', 'Catlab, LLC', ['Catlab, LLC']],
  ['a company without periods', 'Acme Yarn & Co', ['Acme Yarn & Co']],
  ['a person called Co', 'Jane Co', ['Co, Jane']],
  ['a company of two surnames', 'Doe & Roe', ['Doe & Roe']],
  ['a group named after what it does', 'Nap Statistics Canada', ['Nap Statistics Canada']],
  ['a group with a place at its end', 'Napping America', ['Napping America']],
  ['a group with a country at its beginning', 'U.S. Nap and Yarn Service', ['U.S. Nap and Yarn Service']],
  ['a group in French', 'Fonds de recherche du chat', ['Fonds de recherche du chat']],
  ['a group with a number', 'Many Cats 2', ['Many Cats 2']],
  ['a group for the good of others', 'Kittens’ Aid, Kitten’s Rest UK', ['Aid, Kittens’', 'Kitten’s Rest UK']],
  ['a group with "&" between two of its parts', 'Centers for Naps & Nap Services', ['Centers for Naps & Nap Services']],
  ['a group with "and" between more words', 'Ministry of Naps and Long-Term Rest', ['Ministry of Naps and Long-Term Rest']],
  ['a group with commas', 'National Academies of Naps, Boxes, and Yarn', ['National Academies of Naps, Boxes, and Yarn']],
  ['a group that Google Scholar turned around', 'Team, Cat Core', ['Cat Core Team']],
  ['two groups known by their letters', 'NAPS and YARN', ['NAPS', 'YARN']],
  ['two groups known by more letters', 'UNICAT and CATNAP', ['UNICAT', 'CATNAP']],
  ['a group and one known by its letters', 'World Nap Organization & YARN', ['World Nap Organization', 'YARN']],
  ['a group with "&" between its letters', 'Smith J, C&T', ['Smith, J', 'C&T']],
  ['a person and a group with "and"', 'John Smith and Acme Sleep Group', ['Smith, John', 'Acme Sleep Group']],
  ['two groups with a comma', 'World Nap Organization, Catlab', ['World Nap Organization', 'Catlab']],
  ['editors', 'Doe, A., & Roe, B. (Eds.).', ['Doe, A.', 'Roe, B.']],
  ['one editor', 'Doe, A. (Ed.)', ['Doe, A.']],
  ['a person with a surname that ends the names of groups', 'Center, J.', ['Center, J.']],
  ['a person and a company', 'Smith J, Acme, Inc.', ['Smith, J', 'Acme, Inc.']],
  ['people whose names groups have, too', 'Bank S, Service RA, America Doe, Jane Co', ['Bank, S', 'Service, RA', 'Doe, America', 'Co, Jane']],
  ['people with the initials of a country', 'Doe UK, Roe US', ['Doe, UK', 'Roe, US']],
  ['a person and a group', 'Smith J, World Bank', ['Smith, J', 'World Bank']],
  ['a group and its short name', 'World Health Organization, WHO', ['World Health Organization', 'WHO']],
  ['others', 'Smith J, Doe A, et al.', ['Smith, J', 'Doe, A', 'et al.']],
  ['others after a semicolon', 'Smith, J.; Doe, A.; et al.', ['Smith, J.', 'Doe, A.', 'et al.']],
  ['letters without initials', '山田 太郎, 王小明', ['山田 太郎', '王小明']],
  ['nothing', '  ', []],
])('reads %s', (_who, typed, names) => {
  expect(namesIn(typed)).toEqual(names);
});
