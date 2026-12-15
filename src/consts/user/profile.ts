// Address parameters of the profile page that only a dev build reads.

// `/me?user=1` shows the page with a made-up player (nobody can log in on a
// plain `bun dev`).
export const PROFILE_SAMPLE_PARAM = "user";
// `&load=hold` keeps the sample player's page in its loading state;
// `&load=<number>` plays the load again (the number only has to change).
export const PROFILE_LOAD_PARAM = "load";
export const PROFILE_LOAD_HOLD = "hold";
