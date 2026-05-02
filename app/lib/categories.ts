// 8-color palette aligned with the app's existing tokens (mint/coral/amber etc.).
// We pick deterministically from the category name so the same name always gets the same color
// without needing a color-picker UI.
const PALETTE = [
  "#00D4A0", // mint
  "#FF6B6B", // coral
  "#F59E0B", // amber
  "#3B82F6", // blue
  "#A855F7", // purple
  "#EC4899", // pink
  "#14B8A6", // teal
  "#84CC16", // lime
];

export function pickCategoryColor(name: string): string {
  let hash = 0;
  const trimmed = name.trim().toLowerCase();
  for (let i = 0; i < trimmed.length; i++) {
    hash = (hash * 31 + trimmed.charCodeAt(i)) | 0;
  }
  const idx = Math.abs(hash) % PALETTE.length;
  return PALETTE[idx];
}
