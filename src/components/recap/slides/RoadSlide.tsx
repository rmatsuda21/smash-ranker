import { useCallback, useState, type CSSProperties } from "react";
import cn from "classnames";
import { Trans } from "@lingui/react/macro";
import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react";

import { RecapGlobe } from "@/components/recap/RecapGlobe";
import { useRecapStory } from "@/components/recap/RecapStory/RecapStoryContext";
import type { Recap } from "@/types/recap/Recap";
import { countryName, fitSize, weekdayName } from "@/utils/recap/recapText";
import { formatOrdinal } from "@/utils/user/ordinal";

import styles from "../recap.module.scss";

const EARTH_KM = 40075;

export const RoadSlide = ({ recap }: { recap: Recap }) => {
  const { _, i18n } = useLingui();
  const story = useRecapStory();
  const [exploring, setExploring] = useState(false);
  const [selected, setSelected] = useState(-1);
  const handleSelect = useCallback((index: number) => setSelected(index), []);

  const setMode = (on: boolean) => {
    setExploring(on);
    setSelected(-1);
    story.setLocked(on);
  };

  const cities = recap.cities.length;
  const countries = recap.countryCount;
  const distance = recap.distanceKm.toLocaleString(i18n.locale);
  const laps = (recap.distanceKm / EARTH_KM).toFixed(1);
  const home = recap.cities[0].name;
  const weekday = recap.weekday
    ? weekdayName(recap.weekday.day, i18n.locale)
    : "";
  const offline = recap.offlinePercent;

  const city = recap.cities[selected];
  const cityCount = city?.count ?? 0;
  const cityBest = city?.best ? formatOrdinal(city.best, i18n.locale) : "";
  const citiesLine = cities === 1 ? _(msg`1 city`) : _(msg`${cities} cities`);
  const countriesLine =
    countries === 1 ? _(msg`1 country`) : _(msg`${countries} countries`);
  // Under this, "laps of the planet" rounds to none.
  const showLaps = recap.distanceKm >= EARTH_KM / 20;

  return (
    <section
      className={cn(styles.slide, styles.gInk, exploring && styles.exploring)}
    >
      <div className={styles.roadHead}>
        <p className={cn(styles.kicker, styles.rise)}>
          <Trans>On the road</Trans>
        </p>
        <p
          className={cn(styles.disp, styles.roadNum, styles.rise)}
          style={
            {
              "--i": 1,
              "--fs": `${Math.min(fitSize(citiesLine, 19, 84), fitSize(countriesLine, 19, 84))}cqw`,
            } as CSSProperties
          }
        >
          {citiesLine}
          <br />
          {countriesLine}
        </p>
      </div>

      <div className={styles.globeWrap}>
        <RecapGlobe
          cities={recap.cities}
          restView={recap.restView}
          exploring={exploring}
          selected={selected}
          onSelect={handleSelect}
          label={_(
            msg`Globe with routes from ${home} to the cities you played in`,
          )}
        />
      </div>

      <div className={styles.roadFoot}>
        <p className={styles.rise} style={{ "--i": 20 } as CSSProperties}>
          {showLaps ? (
            <Trans>
              <b>About {distance} km travelled.</b> That is {laps} laps of the
              planet.
            </Trans>
          ) : (
            recap.distanceKm > 0 && (
              <Trans>
                <b>About {distance} km travelled.</b>
              </Trans>
            )
          )}{" "}
          {weekday && (
            <Trans>
              {home} is home turf; {weekday} is your day.
            </Trans>
          )}
        </p>
        <div
          className={cn(styles.split, styles.rise)}
          style={{ "--i": 22 } as CSSProperties}
        >
          <b style={{ width: `${offline}%` }}>
            <Trans>{offline}% offline</Trans>
          </b>
          {offline < 100 && (
            <span>
              <Trans>online</Trans>
            </span>
          )}
        </div>
        <button
          type="button"
          className={cn(styles.exploreBtn, styles.rise)}
          style={{ "--i": 24 } as CSSProperties}
          onClick={() => setMode(true)}
        >
          <Trans>Explore the globe</Trans>
        </button>
      </div>

      {exploring && (
        <>
          <p className={styles.exHint}>
            <Trans>Drag to spin · pinch or double-tap to zoom</Trans>
          </p>
          <button
            type="button"
            className={styles.exDone}
            onClick={() => setMode(false)}
          >
            <Trans>Done</Trans>
          </button>
          <div className={styles.cityCard}>
            {city ? (
              <>
                <p className={styles.cityHead}>
                  <b>
                    {city.name} · {countryName(city.countryCode, i18n.locale)}
                  </b>
                  <span>
                    {cityCount === 1 ? (
                      cityBest ? (
                        <Trans>1 tournament · finished {cityBest}</Trans>
                      ) : (
                        <Trans>1 tournament</Trans>
                      )
                    ) : cityBest ? (
                      <Trans>
                        {cityCount} tournaments · best finish {cityBest}
                      </Trans>
                    ) : (
                      <Trans>{cityCount} tournaments</Trans>
                    )}
                  </span>
                </p>
                {/* The biggest ones played there, one line each. */}
                <ul className={styles.cityEvents}>
                  {city.events.map((event, index) => {
                    const place = event.placement
                      ? formatOrdinal(event.placement, i18n.locale)
                      : "";
                    const entrants = event.entrants.toLocaleString(i18n.locale);
                    return (
                      <li key={index}>
                        <span>{event.name}</span>
                        <b>
                          {place ? (
                            <Trans>
                              {place} of {entrants}
                            </Trans>
                          ) : (
                            <Trans>{entrants} entrants</Trans>
                          )}
                        </b>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : (
              <Trans>Tap a pin to see what you did in that city.</Trans>
            )}
          </div>
        </>
      )}
    </section>
  );
};
