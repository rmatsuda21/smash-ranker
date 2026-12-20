import { FaGlobe, FaCheck } from "react-icons/fa6";
import cn from "classnames";
import { msg } from "@lingui/core/macro";
import { MessageDescriptor } from "@lingui/core";
import { useLingui } from "@lingui/react";

import { switchLocale } from "@/utils/locale/localeChoice";
import type { Locale } from "@/utils/locale/localePath";

import styles from "./SettingsPanel.module.scss";

const LANGUAGES: {
  value: Locale;
  label: MessageDescriptor;
  nativeLabel: string;
}[] = [
  { value: "en", label: msg`English`, nativeLabel: "English" },
  { value: "ja", label: msg`Japanese`, nativeLabel: "日本語" },
];

export const LanguagePicker = () => {
  const { _, i18n } = useLingui();
  // The language on screen, which is the address's.
  const currentLanguage = i18n.locale;

  // Moves to the same page in the other language (`/ja/...`), in place.
  const handleLanguageChange = (language: Locale) => {
    void switchLocale(language);
  };

  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <FaGlobe className={styles.sectionIcon} />
        <h3 className={styles.sectionTitle}>{_(msg`Language`)}</h3>
      </div>
      <div className={styles.optionGrid}>
        {LANGUAGES.map((lang) => (
          <button
            key={lang.value}
            className={cn(styles.optionButton, {
              [styles.selected]: currentLanguage === lang.value,
            })}
            onClick={() => handleLanguageChange(lang.value)}
            aria-pressed={currentLanguage === lang.value}
          >
            <span className={styles.optionLabel}>{lang.nativeLabel}</span>
            <span className={styles.optionSubLabel}>{_(lang.label)}</span>
            {currentLanguage === lang.value && (
              <FaCheck className={styles.checkIcon} />
            )}
          </button>
        ))}
      </div>
    </section>
  );
};
