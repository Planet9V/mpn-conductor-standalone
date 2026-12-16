export type UiThemeId = "cupertino" | "obsidian" | "monolith";

export interface UiThemeDefinition {
  id: UiThemeId;
  name: string;
  shortName: string;
  lineage: string;
  description: string;
  isDarkChrome: boolean;
  swatches: {
    canvas: string;
    scorePaper: string;
    accent: string;
    secondary: string;
  };
}

export const UI_THEME_STORAGE_KEY = "mpn_ui_theme_v1";
export const DEFAULT_UI_THEME: UiThemeId = "cupertino";

export const UI_THEMES: UiThemeDefinition[] = [
  {
    id: "cupertino",
    name: "Cupertino Conservatory",
    shortName: "Cupertino",
    lineage: "Architectural Grey · Pure White Depth · Dutch Orange",
    description:
      "Refined cool-neutral greys and pure white amorphic layers with crisp carbon typography and luminous Dutch Orange accents.",
    isDarkChrome: false,
    swatches: {
      canvas: "#EFEFF2",
      scorePaper: "#FFFFFF",
      accent: "#FF6200",
      secondary: "#52555F",
    },
  },
  {
    id: "obsidian",
    name: "Obsidian Podium",
    shortName: "Obsidian",
    lineage: "Carbon Black · Anodized Graphite · Dutch Orange",
    description:
      "Deep carbon black and machined graphite layers with optical white ink, glowing Dutch Orange focus outlines, and illuminated engraved scores.",
    isDarkChrome: true,
    swatches: {
      canvas: "#0B0C0E",
      scorePaper: "#FAFAF8",
      accent: "#FF6A14",
      secondary: "#B4B8C4",
    },
  },
  {
    id: "monolith",
    name: "Swiss Monolith",
    shortName: "Monolith",
    lineage: "Gallery Concrete · Stark Black & White · Dutch Orange",
    description:
      "High-contrast gallery concrete greys and razor-sharp black-and-white typographic framing accented with Dutch Orange precision.",
    isDarkChrome: false,
    swatches: {
      canvas: "#E8E9ED",
      scorePaper: "#FFFFFF",
      accent: "#D94E04",
      secondary: "#484B54",
    },
  },
];

export function resolveStoredUiTheme(raw: string | null | undefined): UiThemeId {
  if (raw === "cupertino" || raw === "obsidian" || raw === "monolith") {
    return raw;
  }
  return DEFAULT_UI_THEME;
}

export function getUiThemeDefinition(id: UiThemeId): UiThemeDefinition {
  return UI_THEMES.find((t) => t.id === id) ?? UI_THEMES[0];
}
