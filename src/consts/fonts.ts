// What the font picker offers first: fonts that work at the sizes and weights
// of a tournament graphic. Picked by hand, not by use.
export const SUGGESTED_LATIN_FONTS = [
  "Bebas Neue",
  "Anton",
  "Oswald",
  "Barlow Condensed",
  "Teko",
  "Saira Condensed",
  "Archivo Black",
  "Montserrat",
  "Poppins",
  "Russo One",
  "Orbitron",
  "Black Ops One",
  "Bangers",
  "Luckiest Guy",
  "Lilita One",
  "Permanent Marker",
  "Comic Neue",
  "Press Start 2P",
];

export const SUGGESTED_JAPANESE_FONTS = [
  "Noto Sans JP",
  "Dela Gothic One",
  "M PLUS Rounded 1c",
  "RocknRoll One",
  "Reggae One",
  "Mochiy Pop One",
  "Potta One",
  "Rampart One",
  "DotGothic16",
  "Shippori Mincho",
];

// Other words a font is looked for by. Comic Sans itself belongs to Microsoft
// and is in no free catalog.
export const FONT_SEARCH_TERMS: Record<string, string> = {
  "Comic Relief": "comic sans ms",
  "Comic Neue": "comic sans ms",
  "Comic Mono": "comic sans ms",
};
