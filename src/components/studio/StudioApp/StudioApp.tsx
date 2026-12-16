import { useEffect, useRef, useState } from "react";
import cn from "classnames";
import { msg } from "@lingui/core/macro";
import type { MessageDescriptor } from "@lingui/core";
import { useLingui } from "@lingui/react";
import { Trans } from "@lingui/react/macro";
import type { Stage as KonvaStage } from "konva/lib/Stage";
import {
  LuArrowLeft,
  LuArrowRight,
  LuFolderOpen,
  LuRedo2,
  LuSave,
  LuUndo2,
} from "react-icons/lu";
import { Link } from "wouter";

import { OpenTemplateModal } from "@/components/studio/OpenTemplateModal/OpenTemplateModal";
import { Inspector } from "@/components/studio/Inspector/Inspector";
import { PartsList } from "@/components/studio/PartsList/PartsList";
import { SlotList } from "@/components/studio/PartsList/SlotList";
import { StudioStage } from "@/components/studio/StudioStage/StudioStage";
import { Button } from "@/components/shared/Button/Button";
import { Spinner } from "@/components/shared/Spinner/Spinner";
import { useToast } from "@/components/Toast/useToast";
import { useSaveStudioTemplate } from "@/hooks/studio/useSaveStudioTemplate";
import { getPreviewData } from "@/utils/studio/previewData";
import { useStudioFont } from "@/hooks/studio/useStudioFont";
import { useConfirmation } from "@/hooks/useConfirmation";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { PREF_KEYS } from "@/consts/prefKeys";
import { selectSelectedElement, useStudioStore } from "@/store/studioStore";
import { getPref, setPref } from "@/utils/prefs";
import type { Design } from "@/types/top8/Design";
import type {
  StudioDataset,
  StudioLayer,
  StudioStep,
} from "@/types/studio/Studio";

import { ShortcutsButton } from "./ShortcutsButton";
import styles from "./StudioApp.module.scss";

const STEPS: {
  id: StudioStep;
  label: MessageDescriptor;
  /** What the step is for, shown over its list. */
  about: MessageDescriptor;
}[] = [
  {
    id: "card",
    label: msg`Player card`,
    about: msg`Design the card each player is drawn on. Click a part to change it, drag it to move it, or add one.`,
  },
  {
    id: "layout",
    label: msg`Layout`,
    about: msg`Place a card for every player on the canvas. Drag a slot to move it and pull a corner to resize it.`,
  },
  {
    id: "backdrop",
    label: msg`Backdrop and titles`,
    about: msg`Add what goes around the cards: the background, the tournament's name, date and logo.`,
  },
];

const DATASETS: { id: StudioDataset; label: MessageDescriptor }[] = [
  { id: "sample", label: msg`Typical` },
  { id: "long", label: msg`Long names` },
  { id: "bare", label: msg`No sponsor, one character` },
  { id: "crowded", label: msg`Three characters` },
  { id: "doubles", label: msg`Doubles` },
];

const STEP_LAYERS: Record<StudioStep, StudioLayer[]> = {
  card: ["card"],
  layout: [],
  backdrop: ["tournament", "background"],
};

// Arrow keys move the selected part.
const NUDGES: Record<string, [number, number]> = {
  arrowleft: [-1, 0],
  arrowright: [1, 0],
  arrowup: [0, -1],
  arrowdown: [0, 1],
};

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

export const StudioApp = () => {
  const { _ } = useLingui();
  const { showToast } = useToast();
  const isWide = useMediaQuery("(min-width: 1024px)");
  const previewRef = useRef<KonvaStage>(null);

  const design = useStudioStore((s) => s.design);
  const font = useStudioStore((s) => s.font);
  const step = useStudioStore((s) => s.step);
  const slot = useStudioStore((s) => s.slot);
  const dataset = useStudioStore((s) => s.dataset);
  const selection = useStudioStore((s) => s.selection);
  const dirty = useStudioStore((s) => s.dirty);
  const canUndo = useStudioStore((s) => s.past.length > 0);
  const canRedo = useStudioStore((s) => s.future.length > 0);
  const setStep = useStudioStore((s) => s.setStep);
  const setSlot = useStudioStore((s) => s.setSlot);
  const setOwnCard = useStudioStore((s) => s.setOwnCard);
  const setDataset = useStudioStore((s) => s.setDataset);
  const editDesign = useStudioStore((s) => s.editDesign);
  const removeElement = useStudioStore((s) => s.removeElement);
  const duplicateElement = useStudioStore((s) => s.duplicateElement);
  const editElement = useStudioStore((s) => s.editElement);
  const select = useStudioStore((s) => s.select);
  const undo = useStudioStore((s) => s.undo);
  const redo = useStudioStore((s) => s.redo);

  const load = useStudioStore((s) => s.load);
  // A first visit starts on the picker, as a welcome.
  const [welcome, setWelcome] = useState(
    () => getPref(PREF_KEYS.STUDIO_WELCOME_SEEN) === undefined,
  );
  const [pickerOpen, setPickerOpen] = useState(welcome);

  const closePicker = () => {
    setPickerOpen(false);
    if (welcome) {
      setWelcome(false);
      setPref(PREF_KEYS.STUDIO_WELCOME_SEEN, "1");
    }
  };

  const open = (next: Design, nextFont: string, templateId?: string) => {
    load(next, nextFont, templateId);
    closePicker();
  };

  // Opening replaces the draft and its undo history, so it asks first.
  const { confirm: confirmOpen, confirmationDialog } = useConfirmation(open, {
    title: _(msg`Open this template?`),
    description: _(
      msg`It replaces what is in the studio now. Changes you have not saved are lost.`,
    ),
  });

  const fontFamily = useStudioFont(font, design, getPreviewData(dataset));
  const { save, saving } = useSaveStudioTemplate(previewRef);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // A text field keeps its own keys.
      if (isTyping(event.target)) return;
      const key = event.key.toLowerCase();
      if (event.metaKey || event.ctrlKey) {
        if (key === "s") {
          event.preventDefault();
          saveRef.current();
        } else if (key === "d" && selection) {
          event.preventDefault();
          duplicateElement(selection.layer, selection.id);
        } else if (key === "z") {
          event.preventDefault();
          if (event.shiftKey) redo();
          else undo();
        } else if (key === "y") {
          event.preventDefault();
          redo();
        }
        return;
      }
      if (!selection) return;
      if (key === "backspace" || key === "delete") {
        event.preventDefault();
        removeElement(selection.layer, selection.id);
      } else if (key === "escape") {
        select(null);
      } else if (key in NUDGES) {
        const element = selectSelectedElement(useStudioStore.getState());
        if (!element) return;
        event.preventDefault();
        const [dx, dy] = NUDGES[key];
        const by = event.shiftKey ? 10 : 1;
        editElement(
          selection.layer,
          selection.id,
          {
            position: {
              x: element.position.x + dx * by,
              y: element.position.y + dy * by,
            },
          },
          "nudge",
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    undo,
    redo,
    selection,
    removeElement,
    duplicateElement,
    editElement,
    select,
  ]);

  const handleSave = async () => {
    const outcome = await save();
    if (outcome === "saved") {
      showToast(_(msg`Template saved`), {
        variant: "success",
        description: _(msg`Find it under Saved in the Ranker's templates.`),
      });
    } else if (outcome === "full") {
      showToast(_(msg`Storage is full. Delete a saved template or image.`), {
        variant: "error",
      });
    } else {
      showToast(_(msg`Couldn't save the template. Try again.`), {
        variant: "error",
      });
    }
  };

  const saveRef = useRef(handleSave);
  useEffect(() => {
    saveRef.current = handleSave;
  });

  if (!isWide) {
    return (
      <div className={styles.narrow}>
        <h1>
          <Trans>Template Studio</Trans>
        </h1>
        <p>
          <Trans>
            The studio needs a wider screen for now. Open it on a computer or a
            tablet held sideways.
          </Trans>
        </p>
      </div>
    );
  }

  const layers = STEP_LAYERS[step];
  const slotIndex = Math.min(slot, design.players.length - 1);
  const slotNumber = slotIndex + 1;
  const ownCard = Boolean(design.players[slotIndex]?.elements);
  const stepIndex = STEPS.findIndex(({ id }) => id === step);
  const nextStep = STEPS[stepIndex + 1];

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.identity}>
          <Link
            href="/ranker"
            className={styles.back}
            aria-label={_(msg`Back to the Ranker`)}
          >
            <LuArrowLeft />
          </Link>
          <input
            className={styles.name}
            aria-label={_(msg`Template name`)}
            value={design.name}
            placeholder={_(msg`Untitled template`)}
            onChange={(event) =>
              editDesign({ name: event.target.value }, "name")
            }
          />
        </div>

        <nav className={styles.steps} aria-label={_(msg`Steps`)}>
          {STEPS.map(({ id, label }, index) => (
            <button
              key={id}
              type="button"
              className={cn(styles.step, { [styles.current]: step === id })}
              aria-current={step === id ? "step" : undefined}
              onClick={() => setStep(id)}
            >
              <span className={styles.stepNumber}>{index + 1}</span>
              {_(label)}
            </button>
          ))}
        </nav>

        <div className={styles.actions}>
          <Button
            variant="ghost"
            size="sm"
            disabled={!canUndo}
            tooltip={_(msg`Undo`)}
            aria-label={_(msg`Undo`)}
            onClick={undo}
          >
            <LuUndo2 />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={!canRedo}
            tooltip={_(msg`Redo`)}
            aria-label={_(msg`Redo`)}
            onClick={redo}
          >
            <LuRedo2 />
          </Button>
          <ShortcutsButton />
          <span className={styles.saveState} aria-live="polite">
            {dirty ? <Trans>Unsaved changes</Trans> : null}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPickerOpen(true)}
          >
            <LuFolderOpen /> <Trans>Open</Trans>
          </Button>
          <Button size="sm" loading={saving} onClick={handleSave}>
            <LuSave /> <Trans>Save template</Trans>
          </Button>
        </div>
      </header>

      <div className={styles.workspace}>
        <aside className={styles.left}>
          <div className={styles.guide}>
            <span className={styles.guideStep}>
              <Trans>
                Step {stepIndex + 1} of {STEPS.length}
              </Trans>
            </span>
            <p className={styles.guideText}>{_(STEPS[stepIndex].about)}</p>
          </div>
          <div className={styles.leftBody}>
            {step === "layout" ? <SlotList /> : <PartsList layers={layers} />}
          </div>
          <div className={styles.guideFoot}>
            {nextStep ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setStep(nextStep.id)}
              >
                <Trans>Next: {_(nextStep.label)}</Trans> <LuArrowRight />
              </Button>
            ) : (
              <Button size="sm" loading={saving} onClick={handleSave}>
                <LuSave /> <Trans>Save template</Trans>
              </Button>
            )}
          </div>
        </aside>

        <main className={styles.centre}>
          <div className={styles.tryBar}>
            <span className={styles.tryLabel}>
              <Trans>Try it with</Trans>
            </span>
            {DATASETS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                className={cn(styles.chip, { [styles.on]: dataset === id })}
                aria-pressed={dataset === id}
                onClick={() => setDataset(id)}
              >
                {_(label)}
              </button>
            ))}
          </div>

          <div className={styles.stageArea}>
            {fontFamily ? (
              <StudioStage fontFamily={fontFamily} />
            ) : (
              <div className={styles.loading}>
                <Spinner size={25} />
              </div>
            )}
          </div>

          {step === "card" && (
            <div className={styles.slotStrip}>
              <span
                className={styles.tryLabel}
                title={_(
                  msg`A slot is one player's place in the graphic: slot 1 is the winner.`,
                )}
              >
                <Trans>Show the card of slot</Trans>
              </span>
              {design.players.map((player, index) => (
                <button
                  key={index}
                  type="button"
                  className={cn(styles.chip, {
                    [styles.on]: slot === index,
                    [styles.own]: Boolean(player.elements),
                  })}
                  aria-pressed={slot === index}
                  title={player.elements ? _(msg`Has its own card`) : undefined}
                  onClick={() => setSlot(index)}
                >
                  {index + 1}
                </button>
              ))}
              <span
                className={styles.cardStatus}
                title={
                  ownCard
                    ? _(msg`Changes here stay on this slot's card.`)
                    : _(
                        msg`Changes here reach every slot that has no card of its own.`,
                      )
                }
              >
                {ownCard ? (
                  <Trans>Editing slot {slotNumber}'s own card</Trans>
                ) : (
                  <Trans>Editing the shared card</Trans>
                )}
              </span>
              <Button
                variant="outline"
                size="sm"
                tooltip={
                  ownCard
                    ? _(
                        msg`Throws away this slot's own card and draws the shared one again.`,
                      )
                    : _(
                        msg`Makes a copy of the shared card for this slot alone, to make the winner look different, for example.`,
                      )
                }
                onClick={() => setOwnCard(slotIndex, !ownCard)}
              >
                {ownCard ? (
                  <Trans>Use the shared card</Trans>
                ) : (
                  <Trans>Give slot {slotNumber} its own card</Trans>
                )}
              </Button>
            </div>
          )}
        </main>

        <aside className={styles.right}>
          {fontFamily && (
            <Inspector fontFamily={fontFamily} previewRef={previewRef} />
          )}
        </aside>
      </div>

      <OpenTemplateModal
        isOpen={pickerOpen}
        welcome={welcome}
        onClose={closePicker}
        // Nothing to lose: no question.
        onOpen={dirty ? confirmOpen : open}
      />
      {confirmationDialog}
    </div>
  );
};
