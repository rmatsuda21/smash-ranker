import { useSyncExternalStore } from "react";

import {
  isStartggWaiting,
  subscribeStartggWaiting,
} from "@/utils/startgg/rateLimit";

// Whether start.gg requests are being held back for its rate limit right
// now: a loading screen can say why it is taking its time.
export const useStartggWaiting = (): boolean =>
  useSyncExternalStore(subscribeStartggWaiting, isStartggWaiting);
