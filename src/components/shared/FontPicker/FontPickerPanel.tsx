import { type Ref, useEffect, useMemo, useRef, useState } from "react";
import { Trans, useLingui } from "@lingui/react/macro";
import { useVirtualizer } from "@tanstack/react-virtual";
import { LuSearch, LuX } from "react-icons/lu";

import {
  SUGGESTED_JAPANESE_FONTS,
  SUGGESTED_LATIN_FONTS,
} from "@/consts/fonts";
import { type Font, useFontStore } from "@/store/fontStore";
import { useRecentFontsStore } from "@/store/recentFontsStore";
import { getFont } from "@/utils/fonts/fontLoader";
import {
  filterFonts,
  type FontFilters,
  type FontStyle,
  NO_FILTERS,
  searchFonts,
  sortForBrowsing,
} from "@/utils/fonts/fontSearch";

import { FontRow } from "./FontRow";
import styles from "./FontPicker.module.scss";

// The height of `.row` and `.heading`.
const ROW_HEIGHT = 36;
const PAGE = 8;

type Row =
  | { type: "heading"; key: string; label: string }
  | { type: "font"; key: string; font: Font };

type Props = {
  ref: Ref<HTMLDivElement>;
  listId: string;
  listHeight: number;
  value: string;
  onPick: (family: string) => void;
  onClose: () => void;
};

const toFonts = (families: string[]): Font[] =>
  families.flatMap((family) => getFont(family) ?? []);

export const FontPickerPanel = ({
  ref,
  listId,
  listHeight,
  value,
  onPick,
  onClose,
}: Props) => {
  const { t, i18n } = useLingui();
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<FontFilters>(NO_FILTERS);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const fonts = useFontStore((state) => state.fonts);
  const allFonts = useMemo(() => sortForBrowsing(Array.from(fonts)), [fonts]);
  // As it was on opening, the font in use first: the list does not move
  // under the pointer while fonts are tried.
  const [recent] = useState(() => [
    value,
    ...useRecentFontsStore
      .getState()
      .families.filter((family) => family !== value),
  ]);

  const searching = search.trim() !== "";
  const rows = useMemo<Row[]>(() => {
    if (searching) {
      return searchFonts(allFonts, search, filters).map((font) => ({
        type: "font",
        key: font.fontFamily,
        font,
      }));
    }
    const suggested =
      i18n.locale === "ja"
        ? [...SUGGESTED_JAPANESE_FONTS, ...SUGGESTED_LATIN_FONTS]
        : [...SUGGESTED_LATIN_FONTS, ...SUGGESTED_JAPANESE_FONTS];
    const sections: [string, string, Font[]][] = [
      ["recent", t`Recent`, toFonts(recent)],
      ["own", t`Your fonts`, allFonts.filter((font) => font.isCustom)],
      ["suggested", t`Suggested`, toFonts(suggested)],
      ["all", t`All fonts`, allFonts.filter((font) => !font.isCustom)],
    ];
    return sections.flatMap(([id, label, inSection]) => {
      const shown = filterFonts(inSection, filters);
      if (shown.length === 0) return [];
      return [
        { type: "heading" as const, key: id, label },
        ...shown.map((font) => ({
          type: "font" as const,
          key: `${id}:${font.fontFamily}`,
          font,
        })),
      ];
    });
  }, [searching, search, filters, allFonts, recent, i18n.locale, t]);

  const count = useMemo(
    () => (searching ? rows.length : filterFonts(allFonts, filters).length),
    [searching, rows, allFonts, filters],
  );

  // The option the arrow keys are on. The focus itself stays in the search
  // field, so typing goes on working.
  const firstFont = rows.findIndex((row) => row.type === "font");
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const keyed = rows.findIndex((row) => row.key === activeKey);
  const active = keyed === -1 ? firstFont : keyed;

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => listRef.current,
    estimateSize: () => ROW_HEIGHT,
    getItemKey: (index) => rows[index].key,
    overscan: 6,
    // The popover is not laid out yet when the list mounts.
    initialRect: { width: 320, height: 360 },
  });

  useEffect(() => {
    // On a phone the keyboard would cover the list before it was seen.
    if (window.matchMedia("(pointer: coarse)").matches) return;
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(id);
  }, []);

  const backToTop = () => {
    setActiveKey(null);
    listRef.current?.scrollTo({ top: 0 });
  };

  const changeFilters = (patch: Partial<FontFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    backToTop();
  };

  const reset = () => {
    setSearch("");
    setFilters(NO_FILTERS);
    backToTop();
    inputRef.current?.focus();
  };

  const move = (by: number) => {
    const step = Math.sign(by);
    let target = Math.min(Math.max(active + by, 0), rows.length - 1);
    // Over a heading, or back when there is nothing beyond it.
    if (rows[target]?.type === "heading") target += step;
    if (rows[target]?.type !== "font") target = firstFont;
    if (target < 0) return;
    setActiveKey(rows[target].key);
    // The first font brings its heading into view with it.
    virtualizer.scrollToIndex(target === firstFont ? 0 : target);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Enter and the arrows belong to the input method while it is composing.
    if (e.nativeEvent.isComposing) return;
    const steps: Record<string, number> = {
      ArrowDown: 1,
      ArrowUp: -1,
      PageDown: PAGE,
      PageUp: -PAGE,
    };
    if (steps[e.key]) {
      e.preventDefault();
      move(steps[e.key]);
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      const row = rows[active];
      if (row?.type !== "font") return;
      onPick(row.font.fontFamily);
      onClose();
    }
  };

  const styleFilters: { id: FontStyle; label: string }[] = [
    { id: "sans-serif", label: t`Sans serif` },
    { id: "serif", label: t`Serif` },
    { id: "display", label: t({ message: "Display", context: "font style" }) },
    { id: "handwriting", label: t`Handwriting` },
    { id: "monospace", label: t`Monospace` },
  ];

  const optionId = (index: number) => `${listId}-${index}`;

  return (
    <div ref={ref} className={styles.panel} data-own-keyboard>
      <div className={styles.searchRow}>
        <div className={styles.search}>
          <LuSearch className={styles.searchIcon} aria-hidden />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              backToTop();
            }}
            onKeyDown={handleKeyDown}
            placeholder={t`Search fonts`}
            aria-label={t`Search fonts`}
            aria-expanded
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? optionId(active) : undefined}
            enterKeyHint="done"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
          />
          {search && (
            <button
              type="button"
              className={styles.clear}
              onClick={() => {
                setSearch("");
                backToTop();
                inputRef.current?.focus();
              }}
              aria-label={t`Clear search`}
            >
              <LuX aria-hidden />
            </button>
          )}
          <span className={styles.count} role="status">
            {i18n.number(count)}
          </span>
        </div>
        <button type="button" className={styles.done} onClick={onClose}>
          <Trans>Done</Trans>
        </button>
      </div>

      <div className={styles.filters} role="group" aria-label={t`Filters`}>
        <button
          type="button"
          className={styles.filter}
          aria-pressed={filters.japanese}
          onClick={() => changeFilters({ japanese: !filters.japanese })}
        >
          <Trans>Japanese</Trans>
        </button>
        {styleFilters.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className={styles.filter}
            aria-pressed={filters.style === id}
            onClick={() =>
              changeFilters({ style: filters.style === id ? null : id })
            }
          >
            {label}
          </button>
        ))}
      </div>

      <div
        ref={listRef}
        id={listId}
        className={styles.list}
        style={{ height: listHeight }}
        role="listbox"
        aria-label={t`Fonts`}
      >
        {rows.length === 0 ? (
          <div className={styles.empty}>
            <p>
              <Trans>No fonts match</Trans>
            </p>
            <button type="button" className={styles.reset} onClick={reset}>
              <Trans>Show all fonts</Trans>
            </button>
          </div>
        ) : (
          <div
            className={styles.rows}
            role="presentation"
            style={{ height: virtualizer.getTotalSize() }}
          >
            {virtualizer.getVirtualItems().map(({ index, key, start }) => {
              const row = rows[index];
              const style = { transform: `translateY(${start}px)` };
              return row.type === "heading" ? (
                <div
                  key={key}
                  className={styles.heading}
                  style={style}
                  role="presentation"
                >
                  {row.label}
                </div>
              ) : (
                <FontRow
                  key={key}
                  id={optionId(index)}
                  font={row.font}
                  style={style}
                  selected={row.font.fontFamily === value}
                  active={index === active}
                  position={index + 1}
                  total={rows.length}
                  onPick={() => {
                    setActiveKey(row.key);
                    onPick(row.font.fontFamily);
                    // Puts a phone's keyboard away, so the graphic is seen.
                    if (window.matchMedia("(pointer: coarse)").matches) {
                      inputRef.current?.blur();
                    }
                  }}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
