// Keys for small client-side preferences stored in localStorage
// (see src/utils/prefs.ts).
export const PREF_KEYS = {
  NEEDS_TOURNAMENT_LOAD_CONFIRMATION: "needs-tournament-load-confirmation",
  LANGUAGE: "language",
  THEME: "theme",
  ACCENT_COLOR: "accent-color",
  CUSTOM_ACCENT_COLOR: "custom-accent-color",
  // Which game the profile page shows.
  PROFILE_GAME: "profile-game",
  // The feature flags the server last answered with (JSON), used when the
  // flags request is slow or fails.
  FEATURE_FLAGS: "feature-flags",
  // How tall the home page's tournaments were last time, and at which window
  // width (JSON), so their placeholder can be as tall.
  HOME_TOURNAMENTS_HEIGHT: "home-tournaments-height",
  // The costume picked for the recap cover, as "<character id>:<alt>".
  RECAP_COVER_ALT: "recap-cover-alt",
  // Set once the ranker's walkthrough has been shown.
  RANKER_TOUR_SEEN: "ranker-tour-seen",
  THUMBNAIL_TOUR_SEEN: "thumbnail-tour-seen",
  STUDIO_WELCOME_SEEN: "studio-welcome-seen",
  // Set once the stored SVGs with no size of their own have been given one.
  STORED_SVGS_SIZED: "stored-svgs-sized",
};
