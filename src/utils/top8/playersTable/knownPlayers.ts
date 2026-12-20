import { CharacerData, TeammateInfo } from "@/types/top8/Player";
import { LocalPlayer } from "@/utils/results/playerData";
import { getCountryCode } from "@/utils/countries";
import { isKnownCharacter } from "@/utils/top8/characterCatalog";
import { noCharacters } from "@/utils/top8/playerCharacters";

// A player of the dataset, ready to be searched by tag.
export type KnownPlayer = {
  id: string;
  tag: string;
  search: string;
  prefix: string;
  country: string;
  characters: string[];
};

// Characters a player uses less than this share of the time are left out.
const MIN_CHARACTER_SHARE = 15;
const MAX_CHARACTERS = 3;

/** The dataset as a list to search, most active players first. */
export const buildKnownPlayers = (
  players: Iterable<LocalPlayer>,
): KnownPlayer[] =>
  [...players]
    .filter((player) => typeof player.tag === "string" && player.tag)
    .sort((a, b) => (b.tc ?? 0) - (a.tc ?? 0))
    .map((player) => ({
      id: String(player.pid),
      tag: player.tag,
      search: player.tag.toLowerCase(),
      prefix: player.pfx ?? "",
      country: (player.cc && getCountryCode(player.cc)) || "",
      characters: (player.chars ?? [])
        .filter(
          (character, index) =>
            index === 0 || character.pct >= MIN_CHARACTER_SHARE,
        )
        .map((character) => String(character.id))
        .filter(isKnownCharacter)
        .slice(0, MAX_CHARACTERS),
    }));

/** Players whose tag starts with what was typed, most active first. */
export const searchKnownPlayers = (
  players: KnownPlayer[],
  query: string,
  limit = 5,
): KnownPlayer[] => {
  const text = query.trim().toLowerCase();
  if (!text) return [];

  const found: KnownPlayer[] = [];
  for (const player of players) {
    if (!player.search.startsWith(text)) continue;
    found.push(player);
    if (found.length === limit) break;
  }
  return found;
};

/** What picking a known player writes to a row. */
export const knownPlayerFields = (
  player: KnownPlayer,
): Partial<TeammateInfo> => {
  const characters: CharacerData[] = player.characters.map((id) => ({
    id,
    alt: 0,
  }));
  return {
    gamerTag: player.tag,
    name: player.tag,
    prefix: player.prefix,
    country: player.country,
    characters: characters.length > 0 ? characters : noCharacters(),
  };
};

let known: Promise<KnownPlayer[]> | undefined;

/** The searchable list, built once from the dataset the recap also reads.
 *  Empty when the dataset cannot be loaded. */
export const loadKnownPlayers = (): Promise<KnownPlayer[]> => {
  known ??= import("@/utils/results/playerData")
    .then(({ getLocalPlayersData }) => getLocalPlayersData())
    .then((data) => buildKnownPlayers(data.values()));
  return known;
};
