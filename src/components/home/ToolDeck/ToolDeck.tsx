import cn from "classnames";

import { toolShots } from "@assets/home/shots";
import { defaultPreviews } from "@assets/previews";
import type { HomeToolId } from "@/consts/home";

import styles from "./ToolDeck.module.scss";

type Deck = { shape: "wide3" | "tall3"; cards: string[] };

// What each tool makes, back card first. Every tool is shown the same way:
// by its finished graphics, as prints on a table.
const DECKS: Record<HomeToolId, Deck> = {
  ranker: {
    shape: "wide3",
    cards: ["swiss", "neon-sign", "kagaribi"].map((id) => defaultPreviews[id]),
  },
  tier: { shape: "wide3", cards: toolShots.tiers },
  recap: { shape: "tall3", cards: toolShots.recaps },
  thumbnail: {
    shape: "wide3",
    cards: [...toolShots.thumbnails].reverse(),
  },
  predict: { shape: "tall3", cards: toolShots.predictions },
};

// A tool's graphics, fanned out. They slide apart while what holds the deck
// is pointed at, or while `open` (where nothing can be pointed at).
export const ToolDeck = ({
  tool,
  open = false,
  className,
}: {
  tool: HomeToolId;
  open?: boolean;
  className?: string;
}) => {
  const deck = DECKS[tool];
  return (
    <span
      className={cn(
        styles.deck,
        styles[deck.shape],
        open && styles.open,
        className,
      )}
      aria-hidden="true"
    >
      {deck.cards.map((src) => (
        <img
          key={src}
          className={styles.card}
          src={src}
          alt=""
          draggable={false}
        />
      ))}
    </span>
  );
};
