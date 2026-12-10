import { useEffect, useId, useState } from "react";
import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react";
import { Trans } from "@lingui/react/macro";
import { LuPlus, LuX } from "react-icons/lu";

import { defaultPreviews } from "@assets/previews";
import { Modal } from "@/components/shared/Modal/Modal";
import { Spinner } from "@/components/shared/Spinner/Spinner";
import { TEMPLATE_FAMILIES } from "@/consts/top8/templateCatalog";
import { templateRepository } from "@/db/repository";
import { useBlobUrl } from "@/hooks/useBlobUrl";
import { useStudioStore } from "@/store/studioStore";
import type { DBTemplate } from "@/types/Repository";
import type { Design } from "@/types/top8/Design";
import { logError } from "@/utils/observability/log";
import { createStarterDesign, STARTER_FONT } from "@/utils/studio/starter";

import styles from "./OpenTemplateModal.module.scss";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  /** Loads the pick into the studio. `templateId` is set for a saved
   *  template, which saving then writes over. */
  onOpen: (
    design: Design,
    font: string,
    templateId?: string,
  ) => void; /** A first visit: says what the studio is before offering where to start. */
  welcome?: boolean;
};

type CardProps = {
  name: string;
  src?: string | null;
  current?: boolean;
  onClick: () => void;
  children?: React.ReactNode;
};

const Card = ({ name, src, current, onClick, children }: CardProps) => (
  <button type="button" className={styles.card} onClick={onClick}>
    <span className={styles.thumb}>
      {src ? <img src={src} alt="" /> : children}
    </span>
    <span className={styles.cardName}>
      <span className={styles.cardText}>{name}</span>
      {current && (
        <span className={styles.current}>
          <Trans>open now</Trans>
        </span>
      )}
    </span>
  </button>
);

const SavedCard = ({
  template,
  ...props
}: Omit<CardProps, "name" | "src"> & { template: DBTemplate }) => {
  const src = useBlobUrl(template.previewImage);
  return <Card name={template.name} src={src} {...props} />;
};

/** Everything the studio can open: a blank template, the user's saved ones
 *  and the built-in ones. */
export const OpenTemplateModal = ({
  isOpen,
  welcome = false,
  onClose,
  onOpen,
}: Props) => {
  const { _ } = useLingui();
  const titleId = useId();
  const templateId = useStudioStore((s) => s.templateId);
  // `null` while the saved templates are being read.
  const [saved, setSaved] = useState<DBTemplate[] | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setSaved(null);
    templateRepository.getAll().then(
      (templates) => {
        if (!cancelled) setSaved(templates);
      },
      (error) => {
        logError(error, { area: "studio", stage: "list_templates" });
        if (!cancelled) setSaved([]);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} aria-labelledby={titleId}>
      <div className={styles.modal}>
        <header className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {welcome ? (
              <Trans>Make your own Top 8 template</Trans>
            ) : (
              <Trans>Open a template</Trans>
            )}
          </h2>
          <button
            type="button"
            className={styles.close}
            aria-label={_(msg`Close`)}
            onClick={onClose}
          >
            <LuX />
          </button>
        </header>

        <div className={styles.body}>
          {welcome && (
            <section className={styles.welcome}>
              <ol className={styles.welcomeSteps}>
                <li>
                  <strong>
                    <Trans>Player card</Trans>
                  </strong>
                  <Trans>Design the card each player is drawn on.</Trans>
                </li>
                <li>
                  <strong>
                    <Trans>Layout</Trans>
                  </strong>
                  <Trans>Place a card for every player on the canvas.</Trans>
                </li>
                <li>
                  <strong>
                    <Trans>Backdrop and titles</Trans>
                  </strong>
                  <Trans>Add the background, the name and the logo.</Trans>
                </li>
              </ol>
              <p className={styles.note}>
                <Trans>
                  Pick where to start. Changing a built-in template is the
                  quickest way to learn how one is put together. What you save
                  shows up under Saved in the Ranker's templates.
                </Trans>
              </p>
            </section>
          )}
          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>
              <Trans>Yours</Trans>
            </h3>
            <div className={styles.grid}>
              <Card
                name={_(msg`Blank template`)}
                onClick={() => onOpen(createStarterDesign(), STARTER_FONT)}
              >
                <LuPlus className={styles.blank} aria-hidden />
              </Card>
              {saved === null && (
                <span className={styles.loading}>
                  <Spinner size={20} />
                </span>
              )}
              {saved?.map((template) => (
                <SavedCard
                  key={template.id}
                  template={template}
                  current={template.id === templateId}
                  onClick={() =>
                    onOpen(template.design, template.font, template.id)
                  }
                />
              ))}
            </div>
            {saved?.length === 0 && (
              <p className={styles.note}>
                <Trans>
                  Templates you save here or in the Ranker show up in this list.
                </Trans>
              </p>
            )}
          </section>

          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>
              <Trans>Built in</Trans>
            </h3>
            <p className={styles.note}>
              <Trans>
                A built-in template opens as a copy: saving makes a new template
                of your own.
              </Trans>
            </p>
            <div className={styles.grid}>
              {TEMPLATE_FAMILIES.flatMap((family) =>
                family.variants.map((variant) => {
                  // A variant's own name ("Original", "Mint") says nothing
                  // without its family's.
                  const name =
                    family.variants.length > 1
                      ? `${_(family.name)} · ${_(variant.name)}`
                      : _(family.name);
                  return (
                    <Card
                      key={variant.id}
                      name={name}
                      src={defaultPreviews[variant.id]}
                      onClick={() =>
                        onOpen({ ...variant.design, name }, variant.font)
                      }
                    />
                  );
                }),
              )}
            </div>
          </section>
        </div>
      </div>
    </Modal>
  );
};
