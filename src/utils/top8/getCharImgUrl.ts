import { CharacerData } from "@/types/top8/Player";
import { RenderStyleId } from "@/types/Game";
import { EMPTY_CHARACTER_ID } from "@/consts/top8/characters";
import { GAMES, RENDER_STYLES } from "@/consts/games";
import {
  getCharacterGame,
  getRenderSet,
  resolveRenderAlt,
} from "@/utils/top8/characterCatalog";

// The asset repo as Cloudflare serves it: every push to its `main` is
// deployed as static files, with CORS and a one-day cache (the repo's
// `_headers`). Straight from GitHub the files are kept five minutes and an
// address that asks for many is throttled; jsDelivr's mirror answers 403 for
// some files because the repo is over its 50 MB limit.
// `api/_handlers/results-image.ts` has the same address.
export const DEFAULT_ASSET_BASE =
  "https://smashrankerassets.reo-matsuda-bfa.workers.dev";

// A host given without "https://" would be read as a path on this site
// ("smash-ranker.app/<host>/stock/…"), so it is given one. An address with a
// scheme, and a path on this site ("/art"), are used as they are.
const normalizeAssetBase = (raw: string | undefined): string | null => {
  const value = raw?.trim().replace(/\/+$/, "");
  if (!value) return null;
  return /^([a-z][a-z0-9+.-]*:)?\/\//i.test(value) || value.startsWith("/")
    ? value
    : `https://${value}`;
};

// VITE_ASSET_BASE points the app at another copy, such as a local clone of
// the asset repo to check art before it is pushed.
const ASSET_BASE =
  normalizeAssetBase(import.meta.env.VITE_ASSET_BASE) ?? DEFAULT_ASSET_BASE;

export const getCharImgUrl = ({
  characterId,
  alt = 0,
  type = "main",
  style,
}: {
  characterId: string | number;
  alt?: CharacerData["alt"] | number;
  type?: "main" | "stock";
  // Render style for `type: "main"`. A character with no art in the style
  // gets its standard render, and a costume the style lacks gets the
  // style's first one. Head icons ignore it.
  style?: RenderStyleId;
}) => {
  if (characterId === EMPTY_CHARACTER_ID) return "/favicon.svg";

  const id = String(characterId);
  if (type === "main" && getRenderSet(id, style)) {
    const folder = RENDER_STYLES[style!].assetFolder;
    return `${ASSET_BASE}/${folder}/${id}/${resolveRenderAlt(id, alt, style)}.webp`;
  }

  return `${ASSET_BASE}/${type}/${id}/${alt}.webp`;
};

// The image that stands for one costume in a picker: its icon, or its render
// in a game whose icon is the same for every costume.
export const getCostumeImgUrl = (
  characterId: string | number,
  alt: number,
): string => {
  const game = getCharacterGame(String(characterId));
  const hasIcons = !game || GAMES[game].hasCostumeIcons;
  return getCharImgUrl({ characterId, alt, type: hasIcons ? "stock" : "main" });
};
