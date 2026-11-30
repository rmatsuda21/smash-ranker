import { RIVAL_DESIGN, type RivalDesign } from "@/consts/recap/recap";
import type { Recap } from "@/types/recap/Recap";

import { RivalFightCard } from "./rival/RivalFightCard";
import { RivalMomentum } from "./rival/RivalMomentum";
import { RivalSplit } from "./rival/RivalSplit";
import { RivalTape } from "./rival/RivalTape";

const DESIGNS: Record<
  RivalDesign,
  (props: { recap: Recap }) => React.ReactNode
> = {
  split: RivalSplit,
  tape: RivalTape,
  momentum: RivalMomentum,
  card: RivalFightCard,
};

// In development, `?rv=<design>` shows the slide in another of its designs.
const devDesign = (): RivalDesign | null => {
  if (!import.meta.env.DEV) return null;
  const design = new URLSearchParams(window.location.search).get("rv");
  return design && design in DESIGNS ? (design as RivalDesign) : null;
};

// The rival slide exists in four designs; `RIVAL_DESIGN` picks the one the
// story plays.
export const RivalSlide = ({ recap }: { recap: Recap }) => {
  const Design = DESIGNS[devDesign() ?? RIVAL_DESIGN];
  return <Design recap={recap} />;
};
