import { logEvent } from "@/utils/observability/log";

import type { EventProps, ExportSurface } from "./events";

// A graphic was saved. The one place that logs it, on every surface: the
// event also carries the person's "has saved a graphic" state, which as
// updates of their own would be two more events per save.
export const logExportComplete = (
  props: EventProps & { export_surface: ExportSurface },
) => {
  const now = new Date().toISOString();
  logEvent("graphic_export_complete", props, {
    set: { has_exported: true, last_export_at: now },
    setOnce: { first_export_at: now },
  });
};
