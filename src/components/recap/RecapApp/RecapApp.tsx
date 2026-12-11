import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import cn from "classnames";
import { Trans, useLingui } from "@lingui/react/macro";
import { useLocation } from "wouter";
import "@fontsource/big-shoulders-display/latin-800";
import "@fontsource/big-shoulders-display/latin-900";

import { RecapSheet } from "@/components/recap/RecapSheet";
import {
  RecapStory,
  type RecapSlideDefinition,
} from "@/components/recap/RecapStory/RecapStory";
import { BestRunSlide } from "@/components/recap/slides/BestRunSlide";
import { CoverSlide } from "@/components/recap/slides/CoverSlide";
import { GrindSlide } from "@/components/recap/slides/GrindSlide";
import { IntroSlide } from "@/components/recap/slides/IntroSlide";
import { MainSlide } from "@/components/recap/slides/MainSlide";
import { RecordSlide } from "@/components/recap/slides/RecordSlide";
import { RivalSlide } from "@/components/recap/slides/RivalSlide";
import { RoadSlide } from "@/components/recap/slides/RoadSlide";
import { TypeSlide } from "@/components/recap/slides/TypeSlide";
import { UpsetSlide } from "@/components/recap/slides/UpsetSlide";
import { DEFAULT_GAME, GAMES } from "@/consts/games";
import { RECAP_YEAR } from "@/consts/recap/recap";
import { useRecap } from "@/hooks/recap/useRecap";
import { useRecapCatalog } from "@/hooks/recap/useRecapCatalog";
import { useStartggWaiting } from "@/hooks/useStartggWaiting";
import { useStartLogin } from "@/hooks/useStartLogin";
import { useUserGameCounts } from "@/hooks/user/useUserGameCounts";
import { useAuthUser } from "@/store/authStore";
import type { GameId } from "@/types/Game";
import type { Recap, RecapPlayer } from "@/types/recap/Recap";
import { isLoginAvailable } from "@/utils/auth/oauth";
import { logEvent, logWarning } from "@/utils/observability/log";
import { buildRecapFixture } from "@/utils/recap/devFixtures";
import { fetchRecapPlayer } from "@/utils/recap/fetchRecapPlayer";
import { loadRecapGlobe } from "@/utils/recap/loadGlobe";
import { getCharactersForGame } from "@/utils/top8/characterCatalog";
import { isGameEnabled, isGameId } from "@/utils/games";
import { pickProfileGame } from "@/utils/user/profileGame";

import styles from "../recap.module.scss";

// The slides this player has something to show on, in story order.
const slidesFor = (recap: Recap): RecapSlideDefinition[] => {
  const all: (RecapSlideDefinition | false)[] = [
    {
      id: "intro",
      ground: "ink",
      wipe: "slash",
      render: () => <IntroSlide recap={recap} />,
    },
    {
      id: "grind",
      ground: "blue",
      wipe: "slash",
      render: () => <GrindSlide recap={recap} />,
    },
    recap.characters.length > 0 && {
      id: "main",
      ground: "yellow",
      wipe: "iris",
      render: () => <MainSlide recap={recap} />,
    },
    recap.setCount > 0 && {
      id: "record",
      ground: "ink",
      wipe: "shutter",
      render: () => <RecordSlide recap={recap} />,
    },
    recap.bestRun !== null && {
      id: "best",
      ground: "pink",
      wipe: "drop",
      render: () => <BestRunSlide recap={recap} />,
    },
    recap.upsets.length > 0 && {
      id: "upset",
      ground: "green",
      wipe: "slash",
      render: () => <UpsetSlide recap={recap} />,
    },
    recap.rival !== null &&
      recap.rivalSets.length > 1 && {
        id: "rival",
        ground: "blue",
        wipe: "shutter",
        render: () => <RivalSlide recap={recap} />,
      },
    recap.cities.length > 0 && {
      id: "road",
      ground: "ink",
      wipe: "drop",
      render: () => <RoadSlide recap={recap} />,
    },
    {
      id: "type",
      ground: "blue",
      wipe: "iris",
      render: () => <TypeSlide recap={recap} />,
    },
    {
      id: "cover",
      ground: "ink",
      wipe: "slash",
      render: () => <CoverSlide recap={recap} />,
    },
  ];
  return all.filter((slide): slide is RecapSlideDefinition => slide !== false);
};

// In development, `?u=<discriminator>` shows any player's recap (with the
// app's own token), to test against accounts of every size.
const devSlug = (): string | null => {
  if (!import.meta.env.DEV) return null;
  const discriminator = new URLSearchParams(window.location.search).get("u");
  return discriminator ? `user/${discriminator}` : null;
};

// `?g=<game id>` asks for the year in one game of the registry (`?g=melee`),
// so a link can be made for each game's players.
const askedGame = (): GameId | null => {
  const id = new URLSearchParams(window.location.search).get("g");
  return isGameId(id) && isGameEnabled(id) ? id : null;
};

// In development, `?s=<slide id>` opens on one slide and holds it there.
const devSlide = (): string | null =>
  import.meta.env.DEV
    ? new URLSearchParams(window.location.search).get("s")
    : null;

// In development, `?n=<tag>` shows the recap under another name and
// `?c=<character id>` with another main, to check how slides hold a long
// name or a character of another shape.
const devOverrides = (recap: Recap): Recap => {
  if (!import.meta.env.DEV) return recap;
  const params = new URLSearchParams(window.location.search);
  const tag = params.get("n");
  const characterId = params.get("c");
  if (!tag && !characterId) return recap;
  return {
    ...recap,
    player: tag ? { ...recap.player, tag } : recap.player,
    characters:
      characterId && recap.characters.length > 0
        ? [
            { ...recap.characters[0], id: characterId },
            ...recap.characters.slice(1),
          ]
        : recap.characters,
  };
};

// In development, `?fx=<name>` plays a made-up year from
// `src/utils/recap/devFixtures.ts` (nothing is fetched), and
// `?sheet=<height over width>` lays every slide out at once.
const devFixture = (): Recap | null => {
  if (!import.meta.env.DEV) return null;
  const name = new URLSearchParams(window.location.search).get("fx");
  return name ? buildRecapFixture(name, RECAP_YEAR) : null;
};
// In development, `?mains=<game id>` with `?sheet=` shows the most-played
// slide once for every character of that game, to check the art of all of
// them against the slide's text.
const devMainSlides = (recap: Recap): RecapSlideDefinition[] | null => {
  if (!import.meta.env.DEV || recap.characters.length === 0) return null;
  const game = new URLSearchParams(window.location.search).get("mains");
  if (!game || !(game in GAMES)) return null;
  const [main, ...others] = recap.characters;
  return getCharactersForGame(game as GameId).map((character) => ({
    id: `main-${character.id}`,
    ground: "yellow",
    wipe: "iris",
    render: () => (
      <MainSlide
        recap={{
          ...recap,
          characters: [{ ...main, id: character.id }, ...others],
        }}
      />
    ),
  }));
};
const devSheet = (): number | null => {
  if (!import.meta.env.DEV) return null;
  const ratio = Number(
    new URLSearchParams(window.location.search).get("sheet"),
  );
  return ratio > 0 ? ratio : null;
};

const useLookedUpPlayer = (slug: string | null) => {
  const [result, setResult] = useState<{
    slug: string;
    player: RecapPlayer | null;
  }>();
  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    fetchRecapPlayer(slug)
      .then((player) => {
        if (!cancelled) setResult({ slug, player });
      })
      .catch((err: unknown) => {
        logWarning("recap player lookup failed", {
          area: "recap",
          error: err instanceof Error ? err.message : String(err),
        });
        if (!cancelled) setResult({ slug, player: null });
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);
  return result?.slug === slug ? result : undefined;
};

const Status = ({ children }: { children: React.ReactNode }) => (
  <div className={styles.phone} style={{ cursor: "default" }}>
    <section className={cn(styles.slide, styles.gInk, styles.status)}>
      {children}
    </section>
  </div>
);

// The yearly recap: loads the logged-in player's year, then plays it as a
// story.
export const RecapApp = () => {
  const [, navigate] = useLocation();
  const startLogin = useStartLogin();
  const { i18n } = useLingui();
  const user = useAuthUser();
  const [fixture] = useState(devFixture);
  const [otherSlug] = useState(devSlug);
  const lookedUp = useLookedUpPlayer(otherSlug);
  const gameCounts = useUserGameCounts();
  const catalogReady = useRecapCatalog();
  // A big year is more requests than start.gg takes in a minute.
  const paced = useStartggWaiting();

  const player = useMemo((): RecapPlayer | null => {
    if (fixture) return null;
    if (otherSlug) return lookedUp?.player ?? null;
    if (!user?.playerId) return null;
    return {
      userId: user.id,
      playerId: user.playerId,
      slug: user.slug,
      tag: user.gamerTag,
      avatarUrl: user.avatarUrl,
    };
  }, [fixture, otherSlug, lookedUp, user]);
  // The recap is about one game: the one the address asks for, when the
  // player has events in it, and otherwise the one the profile opens on.
  const [asked] = useState(askedGame);
  const [missingSeen, setMissingSeen] = useState(false);
  const fallbackGame = pickProfileGame(gameCounts);
  // The asked game is loaded even when start.gg counts no events in it: a
  // tournament hidden from listings is not counted, and the recap finds it.
  const game = otherSlug
    ? (asked ?? DEFAULT_GAME)
    : asked && gameCounts && (gameCounts[asked] > 0 || !missingSeen)
      ? asked
      : fallbackGame;
  const gameKnown = otherSlug !== null || gameCounts !== null;

  const {
    status,
    progress,
    recap: loaded,
  } = useRecap(gameKnown ? player : null, game, RECAP_YEAR);
  const recap = useMemo(() => {
    const source = fixture ?? loaded;
    return source ? devOverrides(source) : null;
  }, [fixture, loaded]);
  const slides = useMemo(
    () => (recap ? (devMainSlides(recap) ?? slidesFor(recap)) : []),
    [recap],
  );
  const close = () => navigate(user ? "/me" : "/");
  // A link that asks for a game the player has nothing in says so, with a
  // way to the year of the game they do play.
  const missingGame =
    !otherSlug &&
    loaded?.tournaments === 0 &&
    asked === game &&
    game !== fallbackGame &&
    gameCounts &&
    gameCounts[game] === 0 &&
    gameCounts[fallbackGame] > 0
      ? game
      : null;

  // Fetched while the year loads, so the globe slide never waits for them.
  // A failure here is reported by the globe itself when it asks again.
  const hasPlayer = player !== null;
  useEffect(() => {
    if (hasPlayer) loadRecapGlobe().catch(() => {});
  }, [hasPlayer]);
  const year = RECAP_YEAR;

  useEffect(() => {
    if (recap) logEvent("recap_open", { game, slide_count: slides.length });
    // Once per recap shown.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recap]);

  let body: React.ReactNode;
  const sheet = devSheet();
  if (recap && sheet) {
    body = <RecapSheet slides={slides} ratio={sheet} />;
  } else if (!fixture && !otherSlug && !user) {
    body = (
      <Status>
        <h1>
          <Trans>Recap {year}</Trans>
        </h1>
        <p>
          <Trans>Log in with start.gg to see your year in bracket.</Trans>
        </p>
        {isLoginAvailable() && (
          <button
            type="button"
            className={styles.action}
            onClick={() => {
              logEvent("user_login_start", { source: "recap" });
              // Back to the recap itself once start.gg hands the user over.
              startLogin(window.location.pathname + window.location.search);
            }}
          >
            <Trans>Log in with start.gg</Trans>
          </button>
        )}
        <button
          type="button"
          className={isLoginAvailable() ? styles.actionQuiet : styles.action}
          onClick={close}
        >
          <Trans>Go to the home page</Trans>
        </button>
      </Status>
    );
  } else if (status === "error" || (lookedUp && !lookedUp.player)) {
    body = (
      <Status>
        <h1>
          <Trans>That didn't load</Trans>
        </h1>
        <p>
          <Trans>start.gg did not answer. Try again in a minute.</Trans>
        </p>
        <button
          type="button"
          className={styles.action}
          onClick={() => window.location.reload()}
        >
          <Trans>Try again</Trans>
        </button>
      </Status>
    );
  } else if (!recap) {
    body = (
      <Status>
        <h1>
          <Trans>Counting your sets</Trans>
        </h1>
        <div className={styles.meter}>
          <b style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
        <p>
          {paced ? (
            <Trans>
              That's a big year. start.gg only lets us read so fast, so this
              takes a minute or two.
            </Trans>
          ) : (
            <Trans>Reading every bracket you entered in {year}.</Trans>
          )}
        </p>
      </Status>
    );
  } else if (missingGame) {
    const askedName = i18n._(GAMES[missingGame].label);
    const playedName = i18n._(GAMES[fallbackGame].label);
    body = (
      <Status>
        <h1>
          <Trans>No {askedName} recap</Trans>
        </h1>
        <p>
          <Trans>
            This account has no {askedName} tournaments on start.gg, so there is
            no {askedName} year to show.
          </Trans>
        </p>
        <button
          type="button"
          className={styles.action}
          onClick={() => setMissingSeen(true)}
        >
          <Trans>See your {playedName} recap</Trans>
        </button>
        <button type="button" className={styles.actionQuiet} onClick={close}>
          <Trans>Back</Trans>
        </button>
      </Status>
    );
  } else if (recap.tournaments === 0) {
    body = (
      <Status>
        <h1>
          <Trans>Nothing yet</Trans>
        </h1>
        <p>
          <Trans>
            No tournaments on start.gg for {year}. Enter one and your recap
            starts here.
          </Trans>
        </p>
        <button type="button" className={styles.action} onClick={close}>
          <Trans>Back</Trans>
        </button>
      </Status>
    );
  } else {
    body = (
      <RecapStory
        slides={slides}
        onClose={close}
        holdOn={devSlide()}
        onSlide={(id, index) => {
          if (index === slides.length - 1) {
            logEvent("recap_finish", { game, slide_id: id });
          }
        }}
      />
    );
  }

  // Rendered on the body, not inside the layout: the layout's scrolling
  // `main` is a stacking context of its own on iOS, which would leave the
  // site header drawn over the story.
  return createPortal(
    // The year loads in the meantime; only the words wait for their catalog.
    <div className={styles.root}>{catalogReady ? body : null}</div>,
    document.body,
  );
};
