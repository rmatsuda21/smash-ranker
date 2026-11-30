import type { CSSProperties } from "react";

import type { RecapSlideDefinition } from "@/components/recap/RecapStory/RecapStory";

import styles from "./recap.module.scss";

const PHONE_WIDTH = 300;

// Development only (`/recap?sheet=<height over width>`): every slide of a
// recap side by side, each in a phone of the given proportions and at the
// end of its animations, so a change can be checked on all of them at once.
// Each phone carries its slide's id as `data-slide`.
export const RecapSheet = ({
  slides,
  ratio,
}: {
  slides: RecapSlideDefinition[];
  ratio: number;
}) => (
  <div
    className={styles.root}
    style={{
      display: "flex",
      flexWrap: "wrap",
      alignContent: "flex-start",
      placeItems: "flex-start",
      gap: 12,
      padding: 12,
      overflow: "auto",
    }}
  >
    <style>
      {"*{animation-delay:0s!important;animation-duration:0.01ms!important}"}
    </style>
    {slides.map((slide) => (
      <div
        key={slide.id}
        data-slide={slide.id}
        className={styles.phone}
        style={
          {
            flex: "none",
            width: PHONE_WIDTH,
            height: Math.round(PHONE_WIDTH * ratio),
            borderRadius: 0,
            cursor: "default",
          } as CSSProperties
        }
      >
        {slide.render()}
      </div>
    ))}
  </div>
);
