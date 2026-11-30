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
