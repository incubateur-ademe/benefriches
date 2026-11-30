import type { ComponentType } from "react";
import { lazy } from "react";

// Pages for developers only, keyed by URL path and not linked from the UI.
// `import.meta.env.DEV` is `false` in production builds: Vite drops this map and the page chunks.
export const devPagesByPath: Partial<Record<string, ComponentType>> = import.meta.env.DEV
  ? {
      "/dev/comparaison-tuiles": lazy(
        () => import("@/features/my-evaluations/views/dev-tiles-comparison/DevTilesComparisonPage"),
      ),
    }
  : {};
