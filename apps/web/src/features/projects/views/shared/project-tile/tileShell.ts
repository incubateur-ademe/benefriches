import type { ClassValue } from "@/shared/views/clsx";

// Shared by the project tile and the new-project tile so both keep the same size in a grid.
export const TILE_SHELL_CLASSES: ClassValue[] = [
  "h-full",
  "min-h-70",
  "rounded-lg",
  "p-4",
  "flex",
  "flex-col",
];

// Dashed call-to-action tile: the new-project tile and the « Mes évaluations » empty state.
export const DASHED_ACTION_TILE_CLASSES: ClassValue[] = [
  ...TILE_SHELL_CLASSES,
  "items-center justify-center gap-3 text-center",
  "border border-dashed border-(--border-action-high-blue-france)",
  "text-(--text-action-high-blue-france) font-bold",
  "bg-none hover:bg-(--background-default-grey-hover)",
];
