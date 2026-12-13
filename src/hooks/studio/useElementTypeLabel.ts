import { useCallback } from "react";
import { msg } from "@lingui/core/macro";
import type { MessageDescriptor } from "@lingui/core";
import { useLingui } from "@lingui/react";

import type { ElementConfig } from "@/types/top8/Design";

const LABELS: Record<ElementConfig["type"], MessageDescriptor> = {
  text: msg`Text`,
  smartText: msg`Text`,
  image: msg`Image`,
  customImage: msg`Image`,
  backgroundImage: msg`Background image`,
  svg: msg`Artwork`,
  group: msg`Group`,
  flexGroup: msg`Stack`,
  flexGrid: msg`Grid`,
  rect: msg`Rectangle`,
  polygon: msg`Shape`,
  pattern: msg`Pattern`,
  characterImage: msg`Character`,
  altCharacterImage: msg`Other characters`,
  customAltCharacterImage: msg`Other characters`,
  teamMembers: msg`Team players`,
  tournamentIcon: msg`Tournament logo`,
  playerFlag: msg`Country flag`,
};

/** What kind of thing an element is, in the user's words. */
export const useElementTypeLabel = () => {
  const { _ } = useLingui();
  return useCallback((element: ElementConfig) => _(LABELS[element.type]), [_]);
};
