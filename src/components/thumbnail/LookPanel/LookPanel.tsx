import { useEffect, useId } from "react";
import cn from "classnames";
import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react";
import { Trans } from "@lingui/react/macro";
import { FaArrowRightArrowLeft } from "react-icons/fa6";

import { Button } from "@/components/shared/Button/Button";
import { ColorInput } from "@/components/shared/ColorInput/ColorInput";
import { Input } from "@/components/shared/Input/Input";
import { Slider } from "@/components/shared/Slider/Slider";
import { TextFontSelect } from "@/components/shared/TextFontSelect/TextFontSelect";
import { AssetSelector } from "@/components/top8/AssetSelector/AssetSelector";
import { assetRepository } from "@/db/repository";
import { useLogoColors } from "@/hooks/thumbnail/useLogoColors";
import { useThumbnailStore } from "@/store/thumbnailStore";
import { MAX_LOGO_SCALE, MIN_LOGO_SCALE } from "@/consts/thumbnail/thumbnail";
import { assetSrc } from "@/utils/assetSrc";
import { getLogoPlace, isLogoMoved } from "@/utils/thumbnail/logoPlace";

import styles from "./LookPanel.module.scss";
import { TextStyleFields } from "./TextStyleFields";

// The lettering is drawn at the heaviest weight a font has.
const FONT_WEIGHTS = [900];

// Logos being moved into the image library, so one is never stored twice.
const storing = new Map<string, Promise<string | null>>();

// Saves a data URL logo to the image library and returns its address there,
// or null when it cannot be stored (it stays a data URL, which still draws).
const storeLegacyLogo = (dataUrl: string): Promise<string | null> => {
  const known = storing.get(dataUrl);
  if (known) return known;
  const promise = (async () => {
    try {
      const data = await (await fetch(dataUrl)).blob();
      const id = crypto.randomUUID();
      const src = assetSrc(id);
      await assetRepository.put({
        id,
        src,
        fileName: "logo.png",
        data,
        date: new Date(),
      });
      return src;
    } catch {
      return null;
    }
  })();
  storing.set(dataUrl, promise);
  return promise;
};

// Everything that stays the same across an event's thumbnails: colors,
// the event's name, the logo and the font.
export const LookPanel = () => {
  const { _ } = useLingui();
  const id = useId();
  const look = useThumbnailStore((s) => s.look);
  const eventIcon = useThumbnailStore((s) => s.event?.iconUrl || null);
  const updateLook = useThumbnailStore((s) => s.updateLook);
  const updateLogoPlace = useThumbnailStore((s) => s.updateLogoPlace);
  const resetLogoPlace = useThumbnailStore((s) => s.resetLogoPlace);

  const logo = look.logo ?? eventIcon;
  const suggestions = useLogoColors(logo);

  // A logo from before the image library was used here is a data URL kept
  // with the look: it moves into the library, where the selector finds it.
  // Not an undo step: nothing about the thumbnail changes.
  const legacyLogo = look.logo?.startsWith("data:") ? look.logo : null;
  useEffect(() => {
    if (!legacyLogo) return;
    void storeLegacyLogo(legacyLogo).then((src) => {
      if (!src) return;
      useThumbnailStore.setState((state) =>
        state.look.logo === legacyLogo
          ? { look: { ...state.look, logo: src } }
          : {},
      );
    });
  }, [legacyLogo]);

  return (
    <div className={styles.root}>
      <section className={styles.section}>
        <h3 className={styles.heading}>
          <Trans>Colors</Trans>
        </h3>
        <div className={styles.colors}>
          <div className={styles.color}>
            <ColorInput
              color={look.left}
              onChange={(left) => updateLook({ left }, "left")}
            />
            <span>
              <Trans>Left</Trans>
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            tooltip={_(msg`Swap colors`)}
            onClick={() =>
              updateLook({ left: look.right, right: look.left }, "")
            }
          >
            <FaArrowRightArrowLeft />
          </Button>
          <div className={styles.color}>
            <ColorInput
              color={look.right}
              onChange={(right) => updateLook({ right }, "right")}
            />
            <span>
              <Trans>Right</Trans>
            </span>
          </div>
        </div>
        {suggestions.length > 0 && (
          <div className={styles.suggestions}>
            <span className={styles.suggestionsLabel}>
              <Trans>From the logo</Trans>
            </span>
            {suggestions.map(([left, right]) => (
              <button
                key={`${left}${right}`}
                type="button"
                className={cn(
                  styles.pair,
                  look.left === left && look.right === right && styles.picked,
                )}
                style={{
                  background: `linear-gradient(105deg, ${left} 50%, ${right} 50%)`,
                }}
                aria-label={_(msg`Use ${left} and ${right}`)}
                onClick={() => updateLook({ left, right }, "")}
              />
            ))}
          </div>
        )}
      </section>

      <section className={styles.section}>
        <Input
          id={`${id}-event`}
          label={_(msg`Event name`)}
          value={look.eventText}
          autoComplete="off"
          onChange={(e) =>
            updateLook({ eventText: e.currentTarget.value }, "event")
          }
        />
      </section>

      <section className={styles.section}>
        <h3 className={styles.heading}>
          <Trans>Logo</Trans>
        </h3>
        <AssetSelector
          selectedSrc={look.logo ?? undefined}
          onSelect={(src) => updateLook({ logo: src }, "")}
          onClear={() => updateLook({ logo: null }, "")}
        />
        {logo && (
          <div className={styles.logoSize}>
            <Slider
              className={styles.logoSlider}
              id={`${id}-logo-size`}
              label={_(msg`Size`)}
              labelInLine
              size="sm"
              min={MIN_LOGO_SCALE * 100}
              max={MAX_LOGO_SCALE * 100}
              step={5}
              value={Math.round(getLogoPlace(look).scale * 100)}
              onValueChange={(value) =>
                updateLogoPlace({ scale: value / 100 }, "scale")
              }
            />
            <Button
              variant="ghost"
              size="sm"
              disabled={!isLogoMoved(look)}
              onClick={resetLogoPlace}
            >
              <Trans>Reset</Trans>
            </Button>
          </div>
        )}
        {logo && (
          <p className={styles.note}>
            <Trans>Drag the logo on the thumbnail to move it.</Trans>
          </p>
        )}
        {!look.logo && eventIcon && (
          <p className={styles.eventIcon}>
            <img src={eventIcon} alt="" />
            <Trans>Using the tournament's icon.</Trans>
          </p>
        )}
      </section>

      <section className={styles.section}>
        <h3 className={styles.heading}>
          <Trans>Font</Trans>
        </h3>
        <TextFontSelect
          value={look.font}
          weights={FONT_WEIGHTS}
          onChange={(font) => updateLook({ font }, "")}
        />
      </section>

      <TextStyleFields />
    </div>
  );
};
