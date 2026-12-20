import { GameId } from "@/types/Game";
import { CharacerData } from "@/types/top8/Player";
import { getCharactersForGame } from "@/utils/top8/characterCatalog";
import { getCharacterSearchTerms } from "@/utils/top8/getCharacterName";
import { isNoCharacter, noCharacters } from "@/utils/top8/playerCharacters";

// 0 for a name that starts with the text, 1 for one with a word that does,
// 2 for one that only contains it; -1 for no match.
const rank = (term: string, text: string): number => {
  const at = term.indexOf(text);
  if (at < 0) return -1;
  if (at === 0) return 0;
  return /[\s.&/-]/.test(term[at - 1]) ? 1 : 2;
};

/** The ids of a game's characters whose name (in either language) matches
 *  what was typed, best match first. */
export const searchCharacters = (
  game: GameId,
  query: string,
  limit = 6,
): string[] => {
  const text = query.trim().toLowerCase();
  if (!text) return [];

  const found: { id: string; rank: number; name: string }[] = [];
  for (const character of getCharactersForGame(game)) {
    let best = -1;
    for (const term of getCharacterSearchTerms(character.id)) {
      const score = rank(term.toLowerCase(), text);
      if (score >= 0 && (best < 0 || score < best)) best = score;
    }
    if (best >= 0)
      found.push({ id: character.id, rank: best, name: character.name });
  }

  return found
    .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name))
    .slice(0, limit)
    .map((entry) => entry.id);
};

/** A player's characters without the "no character" entry. */
export const listCharacters = (characters: CharacerData[]): CharacerData[] =>
  characters.filter((character) => !isNoCharacter(character));

/** `characters` with one more, at its default costume. */
export const addCharacter = (
  characters: CharacerData[],
  id: string,
): CharacerData[] => {
  const kept = listCharacters(characters);
  if (kept.some((character) => character.id === id)) return kept;
  return [...kept, { id, alt: 0 }];
};

/** `characters` without the one at `index` of `listCharacters`; a player
 *  left with none holds the "no character" entry. */
export const removeCharacterAt = (
  characters: CharacerData[],
  index: number,
): CharacerData[] => {
  const kept = listCharacters(characters).filter((_, at) => at !== index);
  return kept.length > 0 ? kept : noCharacters();
};
