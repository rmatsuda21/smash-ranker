import { useRef, useState } from "react";
import { msg } from "@lingui/core/macro";
import type { MessageDescriptor } from "@lingui/core";
import { useLingui } from "@lingui/react";
import { Trans } from "@lingui/react/macro";
import { LuKeyboard } from "react-icons/lu";

import { Button } from "@/components/shared/Button/Button";
import { Popover } from "@/components/shared/Popover/Popover";

import styles from "./StudioApp.module.scss";

const isMac =
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad/.test(navigator.platform);
const MOD = isMac ? "⌘" : "Ctrl";

const SHORTCUTS: { keys: string[]; label: MessageDescriptor }[] = [
  { keys: ["←", "↑", "→", "↓"], label: msg`Move the selected part by 1` },
  { keys: ["Shift", "←"], label: msg`Move it by 10` },
  { keys: ["Alt"], label: msg`Hold while dragging to stop it snapping` },
  { keys: [MOD, "D"], label: msg`Duplicate` },
  { keys: ["Delete"], label: msg`Delete` },
  { keys: ["Esc"], label: msg`Deselect` },
  { keys: [MOD, "Z"], label: msg`Undo` },
  { keys: ["Shift", MOD, "Z"], label: msg`Redo` },
  { keys: [MOD, "S"], label: msg`Save template` },
];

/** The header's keyboard button: what the keys do in the studio. */
export const ShortcutsButton = () => {
  const { _ } = useLingui();
  const anchorRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        ref={anchorRef}
        variant="ghost"
        size="sm"
        tooltip={_(msg`Keyboard shortcuts`)}
        aria-label={_(msg`Keyboard shortcuts`)}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <LuKeyboard />
      </Button>
      <Popover
        anchorRef={anchorRef}
        open={open}
        onClose={() => setOpen(false)}
        placement="bottom-end"
        minWidth={300}
      >
        <div className={styles.shortcuts}>
          <h3 className={styles.shortcutsTitle}>
            <Trans>Keyboard shortcuts</Trans>
          </h3>
          <dl className={styles.shortcutList}>
            {SHORTCUTS.map(({ keys, label }) => (
              <div key={label.id} className={styles.shortcut}>
                <dt>{_(label)}</dt>
                <dd>
                  {keys.map((key) => (
                    <kbd key={key}>{key}</kbd>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </Popover>
    </>
  );
};
