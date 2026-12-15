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
    lineage: "Cool Alabaster · Pure Paper · Oxford Navy",
    description:
      "Bright, unhurried architectural luminance inspired by precision industrial studios—pairing tactile matte alabaster chrome with pure white engraved scores.",
    isDarkChrome: false,
    swatches: {
      canvas: "#F5F5F7",
      scorePaper: "#FFFFFF",
      accent: "#1D3557",
      secondary: "#475569",
    },
  },
  {
    id: "obsidian",
    name: "Obsidian Podium",
    shortName: "Obsidian",
    lineage: "Anodized Graphite · Illuminated Ivory Paper · Platinum Silver",
    description:
      "Low-glare darkened concert podium for late-night conducting and theater projection, keeping the engraved multi-stave score crisp on illuminated ivory paper.",
    isDarkChrome: true,
    swatches: {
      canvas: "#111214",
      scorePaper: "#FCFBF8",
      accent: "#F4F4F5",
      secondary: "#CBD5E1",
    },
  },
  {
    id: "monolith",
    name: "Swiss Monolith",
    shortName: "Monolith",
    lineage: "Architectural Limestone · Hairline Rules · Prussian Sapphire",
    description:
      "Zero-shadow typographic grid rooted in International Style monograph publishing—crisp limestone surfaces, razor hairlines, and authoritative sapphire accents.",
    isDarkChrome: false,
    swatches: {
      canvas: "#F2F0EC",
      scorePaper: "#FFFFFF",
      accent: "#1D3E8A",
      secondary: "#475569",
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
