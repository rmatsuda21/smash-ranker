import { Trans } from "@lingui/react/macro";

import { useEditorStore } from "@/store/editorStore";
import { Modal } from "@/components/shared/Modal/Modal";
import { Button } from "@/components/shared/Button/Button";
import { PlayersTable } from "@/components/top8/PlayersTable/PlayersTable";

import styles from "./PlayersTableModal.module.scss";

/** The players table, in a dialog over the editor. */
export const PlayersTableModal = () => {
  const dispatch = useEditorStore((state) => state.dispatch);
  const close = () =>
    dispatch({ type: "SET_PLAYERS_TABLE_OPEN", payload: false });

  return (
    <Modal
      isOpen
      onClose={close}
      aria-labelledby="players-modal-title"
      contentClassName={styles.sheet}
    >
      <div className={styles.modal}>
        <header className={styles.modalHead}>
          <h2 id="players-modal-title">
            <Trans>Players</Trans>
          </h2>
          <Button size="sm" onClick={close}>
            <Trans>Done</Trans>
          </Button>
        </header>
        <PlayersTable className={styles.modalTable} />
      </div>
    </Modal>
  );
};
