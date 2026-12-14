// A contact sheet of the thumbnail maker's default art placement: every
// character of a game as the painter places it before a player moves or
// resizes anything. Development only (`/tools/thumbnail-audit.html`).
//
//   ?game=ultimate|melee|rivals2   the game (default ultimate)
//   &template=night                the template (default night)
//   &cols=5                        cells to a row
//   &from=0&count=40               a slice of the character list
//   &alt=0                         the costume
//   &flip=1                        mirror both sides
//   &frames=1                      outline the box and the face frame
//   &pair=1                        a different character on each side
import { DEFAULT_FLAGS } from "@/hooks/useFeatureFlags";
import { DEFAULT_LOOK } from "@/store/thumbnailStore";
import type { GameId } from "@/types/Game";
import type { ThumbnailTemplateId } from "@/types/thumbnail/Thumbnail";
import { isGameId, setGameFlags } from "@/utils/games";
import { loadThumbnailAssets } from "@/utils/thumbnail/assets";
import { drawThumbnail } from "@/utils/thumbnail/drawThumbnail";
import { makeSide } from "@/utils/thumbnail/match";
import { placeArt, type ThumbnailScene } from "@/utils/thumbnail/painter";
import { getThumbnailTemplate } from "@/utils/thumbnail/templates";
import { getCharactersForGame } from "@/utils/top8/characterCatalog";
import { getCharacterCrop } from "@/utils/top8/getCharacterCrop";

const params = new URLSearchParams(window.location.search);
const number = (key: string, fallback: number) => {
  const value = Number(params.get(key));
  return params.has(key) && Number.isFinite(value) ? value : fallback;
};

const gameParam = params.get("game");
const game: GameId = isGameId(gameParam) ? gameParam : "ultimate";
const templateId = (params.get("template") ?? "night") as ThumbnailTemplateId;
const cols = number("cols", 5);
const alt = number("alt", 0);
const flip = params.get("flip") === "1";
const frames = params.get("frames") === "1";
const pair = params.get("pair") === "1";
// The round, the event and a logo, to see the text over the art.
const text = params.get("text") === "1";

const sampleLogo = () => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#8f9cf5";
  ctx.fillRect(0, 0, 64, 64);
  return canvas.toDataURL();
};
const logoSrc = text ? sampleLogo() : null;

// Every game counts as on here, whatever its flag says.
setGameFlags(
  Object.fromEntries(
    Object.keys(DEFAULT_FLAGS).map((key) => [key, true]),
  ) as typeof DEFAULT_FLAGS,
);

const all = getCharactersForGame(game);
const from = number("from", 0);
const characters = all.slice(from, from + number("count", all.length));
const template = getThumbnailTemplate(templateId);

const CELL_WIDTH = 640;
const root = document.getElementById("root")!;
document.body.style.cssText =
  "margin:0;background:#111;color:#fff;font:12px system-ui";
root.style.cssText = `display:grid;grid-template-columns:repeat(${cols},1fr);gap:4px;padding:4px`;

const outline = (
  ctx: CanvasRenderingContext2D,
  color: string,
  x: number,
  y: number,
  w: number,
  h: number,
) => {
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y, w, h);
};

const cells = pair ? Math.ceil(characters.length / 2) : characters.length;
for (let i = 0; i < cells; i++) {
  const left = characters[pair ? i * 2 : i];
  const right = characters[pair ? i * 2 + 1 : i] ?? left;
  const scene: ThumbnailScene = {
    match: {
      sides: [
        makeSide({ name: left.name, characterId: left.id, alt, flip }),
        makeSide({ name: right.name, characterId: right.id, alt, flip }),
      ],
      round: text ? "Winners Round 1" : "",
    },
    look: {
      ...DEFAULT_LOOK,
      templateId,
      left: "#7ad7f0",
      right: "#e8a7f0",
      eventText: text ? "彩-aya- #10" : "",
    },
    logoSrc,
  };

  const cell = document.createElement("div");
  const canvas = document.createElement("canvas");
  canvas.width = CELL_WIDTH;
  canvas.height = (CELL_WIDTH * 9) / 16;
  canvas.style.cssText = "width:100%;display:block";
  const label = document.createElement("div");
  label.textContent = pair
    ? `${left.id} ${left.name} / ${right.id} ${right.name}`
    : `${left.id} ${left.name}`;
  cell.append(canvas, label);
  root.append(cell);

  void loadThumbnailAssets(scene).then((assets) => {
    drawThumbnail(canvas, scene, assets);
    if (!frames) return;
    const ctx = canvas.getContext("2d")!;
    const k = canvas.width / 1280;
    ctx.save();
    ctx.scale(k, k);
    assets.art.forEach((image, index) => {
      const box = template.artBoxes[index];
      outline(ctx, "#00ff66", box.x, box.y, box.w, box.h);
      if (!image) return;
      const side = scene.match.sides[index];
      const placed = placeArt(
        image,
        getCharacterCrop(side.characterId, side.alt),
        box,
        flip,
      );
      const centre = placed.face.x + placed.face.w / 2 - placed.origin.x;
      const size = placed.face.w * placed.scale;
      outline(
        ctx,
        "#ff3355",
        placed.anchor.x + (flip ? -centre : centre) * placed.scale - size / 2,
        placed.anchor.y + (placed.face.y - placed.origin.y) * placed.scale,
        size,
        size,
      );
    });
    ctx.restore();
  });
}
