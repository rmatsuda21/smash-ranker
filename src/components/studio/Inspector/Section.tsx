import { useId, type ReactNode } from "react";
import { LuChevronDown } from "react-icons/lu";
import cn from "classnames";

import { EditorCard } from "@/components/top8/EditorForm/EditorForm";
import { useStudioStore } from "@/store/studioStore";

import styles from "./Inspector.module.scss";

type Props = {
  /** Names the section so that folding it is remembered. Without one the
   *  section is always open. */
  id?: string;
  title?: ReactNode;
  children: ReactNode;
};

/** A card of the inspector. One with an id folds away under its title, and
 *  stays folded for every element until it is opened again. */
export const Section = ({ id, title, children }: Props) => {
  const bodyId = useId();
  const folded = useStudioStore((s) => (id ? s.folded.includes(id) : false));
  const toggle = useStudioStore((s) => s.toggleFolded);

  if (!id || !title) {
    return <EditorCard title={title}>{children}</EditorCard>;
  }

  return (
    <EditorCard>
      <h4 className={styles.sectionTitle}>
        <button
          type="button"
          className={cn(styles.sectionToggle, { [styles.folded]: folded })}
          aria-expanded={!folded}
          aria-controls={bodyId}
          onClick={() => toggle(id)}
        >
          {title}
          <LuChevronDown aria-hidden />
        </button>
      </h4>
      {!folded && (
        <div id={bodyId} className={styles.sectionBody}>
          {children}
        </div>
      )}
    </EditorCard>
  );
};
