import { useRef, useState } from "react";
import { msg } from "@lingui/core/macro";
import type { MessageDescriptor } from "@lingui/core";
import { useLingui } from "@lingui/react";
import { Trans } from "@lingui/react/macro";
import { LuPlus } from "react-icons/lu";

import { Button } from "@/components/shared/Button/Button";
import { Popover } from "@/components/shared/Popover/Popover";
import { useStudioStore } from "@/store/studioStore";
import type { StudioLayer } from "@/types/studio/Studio";
import { createElement, type NewElementKind } from "@/utils/studio/newElements";

import styles from "./PartsList.module.scss";

type Group = {
  title: MessageDescriptor;
  /** Filled in from the tournament or its players. */
  data?: boolean;
  layers: StudioLayer[];
  /** Only for a template with two players in each slot. */
  doubles?: boolean;
  items: [NewElementKind, MessageDescriptor][];
};

const GROUPS: Group[] = [
  {
    title: msg`From the player`,
    data: true,
    layers: ["card"],
    items: [
      ["playerName", msg`Name`],
      ["playerSponsor", msg`Sponsor`],
      ["playerPlacement", msg`Placement`],
      ["character", msg`Character`],
      ["otherCharacters", msg`Other characters`],
      ["flag", msg`Country flag`],
      ["playerCountry", msg`Country`],
      ["playerTwitter", msg`Twitter handle`],
    ],
  },
  {
    title: msg`From the teammate`,
    data: true,
    doubles: true,
    layers: ["card"],
    items: [
      ["teammateName", msg`Teammate name`],
      ["teammateSponsor", msg`Teammate sponsor`],
      ["teammateCharacter", msg`Teammate character`],
      ["teammateFlag", msg`Teammate flag`],
    ],
  },
  {
    title: msg`From the tournament`,
    data: true,
    layers: ["tournament", "background"],
    items: [
      ["tournamentName", msg`Tournament name`],
      ["eventName", msg`Event`],
      ["tournamentDate", msg`Date`],
      ["tournamentCity", msg`City`],
      ["entrants", msg`Entrants`],
      ["tournamentLogo", msg`Tournament logo`],
    ],
  },
  {
    title: msg`Text and shapes`,
    layers: ["card", "tournament", "background"],
    items: [
      ["text", msg`Text`],
      ["rectangle", msg`Rectangle`],
      ["circle", msg`Circle`],
      ["slant", msg`Slanted bar`],
      ["chevron", msg`Chevron`],
      ["star", msg`Star`],
    ],
  },
  {
    title: msg`Layout`,
    layers: ["card", "tournament", "background"],
    items: [
      ["row", msg`Row`],
      ["column", msg`Column`],
      ["group", msg`Group`],
    ],
  },
  {
    title: msg`Patterns`,
    layers: ["card", "tournament", "background"],
    items: [
      ["dots", msg`Dots`],
      ["lines", msg`Lines`],
      ["burst", msg`Burst`],
      ["brick", msg`Bricks`],
    ],
  },
];

type Props = {
  layer: StudioLayer;
};

/** The button that adds an element to a layer, with everything it can add. */
export const AddMenu = ({ layer }: Props) => {
  const { _ } = useLingui();
  const anchorRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const addElement = useStudioStore((s) => s.addElement);
  const doubles = useStudioStore((s) => Boolean(s.design.doubles));

  const add = (kind: NewElementKind, name: string) => {
    const { design } = useStudioStore.getState();
    const box = layer === "card" ? design.basePlayer.size : design.canvasSize;
    addElement(layer, createElement(kind, name, design, box));
    setOpen(false);
  };

  return (
    <>
      <Button
        ref={anchorRef}
        variant="outline"
        size="sm"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <LuPlus /> <Trans>Add</Trans>
      </Button>
      <Popover
        anchorRef={anchorRef}
        open={open}
        onClose={() => setOpen(false)}
        placement="bottom-end"
        minWidth={260}
        role="menu"
      >
        <div className={styles.menu}>
          {GROUPS.filter(
            (group) =>
              group.layers.includes(layer) && (!group.doubles || doubles),
          ).map((group) => (
            <section key={group.title.id} className={styles.menuGroup}>
              <h4 className={styles.menuTitle}>{_(group.title)}</h4>
              <div className={styles.menuItems}>
                {group.items.map(([kind, label]) => (
                  <button
                    key={kind}
                    type="button"
                    role="menuitem"
                    className={group.data ? styles.dataItem : styles.item}
                    onClick={() => add(kind, _(label))}
                  >
                    {_(label)}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      </Popover>
    </>
  );
};
