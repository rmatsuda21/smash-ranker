import { createContext, useContext } from "react";

export type RecapStoryControls = {
  // Stop the story advancing (and taps navigating) while a slide has
  // something of its own to do, like the globe being explored.
  setLocked: (locked: boolean) => void;
  // Stop the story advancing while the viewer is looking through something
  // on a slide; taps still move between slides.
  setPaused: (paused: boolean) => void;
  replay: () => void;
};

export const RecapStoryContext = createContext<RecapStoryControls>({
  setLocked: () => {},
  setPaused: () => {},
  replay: () => {},
});

export const useRecapStory = () => useContext(RecapStoryContext);
