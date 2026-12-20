import * as countryList from "country-list";
import startCase from "lodash/startCase";

export type Country = { code: string; name: string };

const formatCountryName = (name: string): string =>
  startCase(
    name
      .replace(/\s*\([^)]*\)/g, "")
      .replace(/\s+/g, " ")
      .trim(),
  );

let countries: Country[] | undefined;

/** Every country, as its two-letter code and a display name. */
export const getCountries = (): Country[] => {
  countries ??= Object.entries(countryList.getNameList()).map(
    ([name, code]) => ({ code, name: formatCountryName(name) }),
  );
  return countries;
};

export const getCountryFlagSrc = (code: string): string =>
  `/assets/flags/${code.toLowerCase()}.svg`;

/** The code of a country given by its English name ("Japan"), if known. */
export const getCountryCode = (name: string): string | undefined =>
  countryList.getCode(name) ?? undefined;

/** Countries matching what was typed: the code itself first, then names
 *  that start with the text, then names that contain it. */
export const searchCountries = (query: string, limit = 6): Country[] => {
  const text = query.trim().toLowerCase();
  if (!text) return [];

  const score = (country: Country): number => {
    const name = country.name.toLowerCase();
    if (country.code.toLowerCase() === text) return 0;
    if (name.startsWith(text)) return 1;
    if (name.includes(text)) return 2;
    return -1;
  };

  return getCountries()
    .map((country) => ({ country, score: score(country) }))
    .filter((entry) => entry.score >= 0)
    .sort(
      (a, b) =>
        a.score - b.score || a.country.name.localeCompare(b.country.name),
    )
    .slice(0, limit)
    .map((entry) => entry.country);
};
