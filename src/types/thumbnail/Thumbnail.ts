import type { GameId } from "@/types/Game";

export type ThumbnailTemplateId =
  "split" | "slash" | "banner" | "night" | "card";

// One player's half of a thumbnail.
export type ThumbnailSide = {
  name: string;
  sponsor: string;
  // Empty when the character is not known (drawn as a question mark).
  characterId: string;
  alt: number;
  // Mirrors the art. The right side already faces left without it.
  flip: boolean;
  // Where the art sits in its half, as a fraction of the half's size, and
  // how much bigger than the template's own size it is drawn.
  offset: { x: number; y: number };
  zoom: number;
};

export type ThumbnailMatch = {
  sides: [ThumbnailSide, ThumbnailSide];
  round: string;
};

// A set of a loaded event: a match plus what the list needs.
export type ThumbnailSet = ThumbnailMatch & {
  id: string;
  // Whether "Save images" includes it.
  included: boolean;
  onStream: boolean;
  top8: boolean;
};

// The texts of a thumbnail a user can restyle. The sponsor shares its line
// with the name, so it has a color of its own but takes the name's size.
export type ThumbnailTextRole = "name" | "sponsor" | "round" | "event" | "vs";

// What the user changed about one text: `size` multiplies the template's
// own size, `color` (hex, alpha allowed) is its fill, `stroke` its outline's
// color and `strokeWidth` the outline's width in template pixels at the
// template's own size (0 is no outline).
export type ThumbnailTextStyle = {
  size?: number;
  color?: string;
  stroke?: string;
  strokeWidth?: number;
};

// What a template draws a text in until the user changes it.
export type ThumbnailTextInk = {
  fill: string;
  stroke?: string;
  strokeWidth?: number;
};

export type ThumbnailTextStyles = Partial<
  Record<ThumbnailTextRole, ThumbnailTextStyle>
>;

// The thumbnail maker's tabs. Sets and Template are tabs only on a narrow
// screen.
export type ThumbnailTab = "sets" | "match" | "template" | "look";

// A text that can be moved on its own: each player's name (its sponsor
// goes with it), the round, the event and the VS.
export type ThumbnailTextSlot = "name0" | "name1" | "round" | "event" | "vs";

// A distance in template pixels.
export type ThumbnailOffset = { x: number; y: number };

// Where the user put the logo: an offset from the template's own spot, in
// template pixels, and a multiple of the template's own size.
export type ThumbnailLogoPlace = { x: number; y: number; scale: number };

// Everything that stays the same from one match of an event to the next.
export type ThumbnailLook = {
  templateId: ThumbnailTemplateId;
  left: string;
  right: string;
  font: string;
  // The logo: the address of an image in the image library (a data URL in
  // looks saved before the library was used). Without one the event's icon
  // is used.
  logo: string | null;
  eventText: string;
  // Text sizes and colors the user changed, per template: a color picked
  // against one template's ground would be wrong on another's.
  text?: Partial<Record<ThumbnailTemplateId, ThumbnailTextStyles>>;
  // The logo's position and size where the user changed them, per template
  // too: each template has its own spot for it.
  logoPlace?: Partial<Record<ThumbnailTemplateId, ThumbnailLogoPlace>>;
  // How far each text was moved from where the template draws it, per
  // template as well.
  textPlace?: Partial<
    Record<
      ThumbnailTemplateId,
      Partial<Record<ThumbnailTextSlot, ThumbnailOffset>>
    >
  >;
};

export type ThumbnailEvent = {
  slug: string;
  url: string;
  // start.gg's tournament id; missing on events saved before it was kept.
  tournamentId?: string;
  tournamentName: string;
  eventName: string;
  // ISO date, or "" when start.gg has none.
  date: string;
  iconUrl: string;
  totalSets: number;
  // How many pages of sets have been read, newest first.
  loadedPages: number;
};

export type ThumbnailSetFilter = "stream" | "top8" | "all";

export type ThumbnailGame = GameId;
