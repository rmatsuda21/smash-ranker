import { useState, type CSSProperties } from "react";
import cn from "classnames";
import { Trans } from "@lingui/react/macro";
import { useLingui } from "@lingui/react";

import { useRecapStory } from "@/components/recap/RecapStory/RecapStoryContext";
import { TypeEmblem } from "@/components/recap/TypeEmblem";
import {
  PLAYER_TYPES,
  type PlayerTypeDefinition,
} from "@/consts/recap/playerTypes";
import type { Recap, RecapTypeId } from "@/types/recap/Recap";
import { fitSize } from "@/utils/recap/recapText";
import { getCharacter } from "@/utils/top8/characterCatalog";

import styles from "../recap.module.scss";

const colors = (type: PlayerTypeDefinition) =>
  ({ "--bg": type.bg, "--fg": type.fg, "--a": type.accent }) as CSSProperties;

// Why the player got their type, in their own numbers.
const Reason = ({ recap }: { recap: Recap }) => {
  const { i18n } = useLingui();
  const main = recap.characters[0];
  const character = main ? getCharacter(main.id) : undefined;
  const mainName =
    (i18n.locale.startsWith("ja") && character?.nameJa) ||
    character?.name ||
    "";
  const mainGames = main?.games ?? 0;
  const recorded = recap.recordedGames;
  const characters = recap.characterCount;
  const deciderWins = recap.deciders.wins;
  const deciders = recap.deciders.wins + recap.deciders.losses;
  const home = recap.cities.find((city) => city.isHome);
  const homeName = home?.name ?? "";
  const homeCount = home?.count ?? 0;
  const cities = recap.cities.length;
  const countries = recap.countryCount;
  const distance = recap.distanceKm.toLocaleString(i18n.locale);
  const weeks = recap.streak.length;
  const upsets = recap.upsetCount;

  switch (recap.type) {
    case "loyal":
      return (
        <Trans>
          {mainGames} of your {recorded} recorded games were on {mainName}.
          Nobody else got a look in.
        </Trans>
      );
    case "lab":
      return (
        <Trans>
          {characters} different characters each took at least 5% of your games.
        </Trans>
      );
    case "closer":
      return (
        <Trans>
          Last game, last stock. You won {deciderWins} of the {deciders} sets
          that went the distance.
        </Trans>
      );
    case "local":
      return (
        <Trans>
          {homeCount} tournaments in {homeName}. Everyone there knows your name.
        </Trans>
      );
    case "road":
      return (
        <Trans>
          {cities} cities in {countries} countries, about {distance} km on the
          road.
        </Trans>
      );
    case "iron":
      return (
        <Trans>{weeks} weeks in a row without missing a tournament.</Trans>
      );
    case "slayer":
      return (
        <Trans>{upsets} upsets this year. Seeds mean nothing to you.</Trans>
      );
    case "rookie":
      return <Trans>Your first year of brackets, and you showed up.</Trans>;
    default:
      return (
        <Trans>
          You beat the players you are meant to beat, and very few get past you.
        </Trans>
      );
  }
};

// What earns a type, for the cards that are not the player's own. The
// numbers are the rules of `pickType`.
const About = ({ type }: { type: RecapTypeId }) => {
  switch (type) {
    case "loyal":
      return <Trans>One character for nine games in ten, or more.</Trans>;
    case "lab":
      return (
        <Trans>Five or more characters, each in at least 5% of games.</Trans>
      );
    case "closer":
      return (
        <Trans>Wins 70% or more of the sets that go to the last game.</Trans>
      );
    case "local":
      return (
        <Trans>Four tournaments in five are played in one home city.</Trans>
      );
    case "road":
      return <Trans>Three countries or ten cities in one year.</Trans>;
    case "iron":
      return <Trans>Twelve weeks or more in a row without missing one.</Trans>;
    case "slayer":
      return <Trans>Ten or more upsets in one year.</Trans>;
    case "rookie":
      return <Trans>The first year of brackets.</Trans>;
    default:
      return (
        <Trans>
          Beats the players they are seeded to beat, and holds there.
        </Trans>
      );
  }
};

export const TypeSlide = ({ recap }: { recap: Recap }) => {
  const { _ } = useLingui();
  const story = useRecapStory();

  const index = Math.max(
    0,
    PLAYER_TYPES.findIndex((type) => type.id === recap.type),
  );
  // The card on show: the player's own until they tap another.
  const [shown, setShown] = useState(index);
  const [browsed, setBrowsed] = useState(false);
  const isOwn = shown === index;
  const type = PLAYER_TYPES[shown];
  const name = _(type.name);
  const lines = name.split(" ");
  const year = recap.year;

  const show = (to: number) => {
    if (to === shown) return;
    setShown(to);
    setBrowsed(true);
    // Reading the other cards takes longer than a slide lasts.
    story.setPaused(true);
  };

  return (
    <section className={cn(styles.slide, styles.gBlue, styles.type)}>
      <p className={cn(styles.kicker, styles.rise)}>
        <Trans>Your {year} player type</Trans>
      </p>
      {/* Keyed by the type, so a tap turns a fresh card over. */}
      <div
        key={type.id}
        className={cn(styles.card, browsed && styles.cardSwap)}
      >
        <div className={cn(styles.face, styles.faceBack)} />
        <div className={cn(styles.face, styles.faceFront)} style={colors(type)}>
          <p className={styles.typeNo}>
            <span className={cn(isOwn && styles.typeMine)}>
              {isOwn ? <Trans>Your type</Trans> : <Trans>Player type</Trans>}
            </span>
            <span>
              {shown + 1} / {PLAYER_TYPES.length}
            </span>
          </p>
          <div
            className={styles.emb}
            style={
              { "--emb": lines.length > 1 ? "38cqw" : "48cqw" } as CSSProperties
            }
          >
            <TypeEmblem type={type.id} />
          </div>
          <p
            className={cn(styles.disp, styles.typeName)}
            style={
              {
                "--fs": `${Math.min(...lines.map((line) => fitSize(line, 19, 64)))}cqw`,
              } as CSSProperties
            }
          >
            {lines.map((line, i) => (
              <span key={i}>
                {i > 0 && <br />}
                {line}
              </span>
            ))}
          </p>
          <p className={styles.why}>
            {isOwn ? <Reason recap={recap} /> : <About type={type.id} />}
          </p>
          <div className={styles.foil} />
        </div>
      </div>
      <div className={styles.minis}>
        {PLAYER_TYPES.map((other, i) => (
          <button
            key={other.id}
            type="button"
            className={cn(
              i === index && styles.miniMe,
              i === shown && styles.miniOn,
            )}
            style={{ ...colors(other), "--w": i } as CSSProperties}
            aria-label={_(other.name)}
            aria-pressed={i === shown}
            onClick={() => show(i)}
          >
            <TypeEmblem type={other.id} />
          </button>
        ))}
      </div>
      <p
        className={cn(styles.typeHint, styles.rise)}
        style={{ "--i": 26 } as CSSProperties}
      >
        <Trans>
          Tap a card to see the other types. The ringed one is yours.
        </Trans>
      </p>
    </section>
  );
};
