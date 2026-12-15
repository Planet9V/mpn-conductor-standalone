export type CinemaVenueId =
  | "obsidian_gallery"
  | "opera_house"
  | "grand_theater"
  | "autumn_park"
  | "midnight_nightclub"
  | "conservatory_classroom";

export type CinemaBackdropMode =
  | "venue_3d"
  | "ai_plate_blend"
  | "ai_cinema_blend";

export type SculptureMaterialId =
  | "brushed_bronze_obsidian"
  | "smoked_crystal"
  | "celestial_gold"
  | "liquid_mercury";

export type CameraChoreographyId =
  | "museum_orbit"
  | "proscenium_dolly"
  | "crane_sweep"
  | "reactive_cut";

export type ShotTransitionId =
  | "crossfade_glide"
  | "dramatic_push"
  | "catastrophe_cut";

export type LookPresetId =
  | "chiaroscuro_silver"
  | "candlelight_amber"
  | "velvet_noir"
  | "twilight_gold"
  | "anamorphic_bronze";

export type SubtitleStyleId = "classic_serif" | "clean_cinema";

export type ExportResolutionId = "1080p" | "720p";

export interface CinemaDirectorConfig {
  venueId: CinemaVenueId;
  backdropMode: CinemaBackdropMode;
  aiBackdropOpacity: number;
  customVenuePrompt: string;
  materialPreset: SculptureMaterialId;
  sculptureScale: number;
  foldComplexity: number;
  overlayFilamentIntensity: number;
  cameraMode: CameraChoreographyId;
  cameraSpeed: number;
  shotTransitionStyle: ShotTransitionId;
  fov: number;
  lookPreset: LookPresetId;
  bloomStrength: number;
  filmGrain: number;
  vignette: number;
  exposure: number;
  fogDensity: number;
  letterbox: boolean;
  showOpeningTitle: boolean;
  showClosingCredits: boolean;
  showSubtitles: boolean;
  subtitleStyle: SubtitleStyleId;
  voiceReactivity: number;
  orchestraReactivity: number;
  catastropheResponse: number;
}

export interface CinemaVenueSpec {
  id: CinemaVenueId;
  label: string;
  shortLabel: string;
  atmosphere: string;
  swatchBg: string;
  swatchAccent: string;
  aiPromptContext: string;
  defaultLook: LookPresetId;
}

export interface SculptureMaterialSpec {
  id: SculptureMaterialId;
  label: string;
  description: string;
  swatchPrimary: string;
  swatchSecondary: string;
}

export interface LookPresetSpec {
  id: LookPresetId;
  label: string;
  description: string;
  swatch: string;
  tintRgb: [number, number, number];
  keyColor: string;
  fillColor: string;
  rimColor: string;
  bloomDefault: number;
  grainDefault: number;
  vignetteDefault: number;
  exposureDefault: number;
}

export interface HouseDirectorPreset {
  id: string;
  name: string;
  tagline: string;
  config: CinemaDirectorConfig;
}

export const CINEMA_VENUES: CinemaVenueSpec[] = [
  {
    id: "obsidian_gallery",
    label: "Obsidian Sculpture Gallery",
    shortLabel: "Gallery",
    atmosphere: "Honed basalt plinth, architectural concrete walls, focused gallery beam",
    swatchBg: "#111318",
    swatchAccent: "#C9A46C",
    aiPromptContext:
      "Minimalist European architectural concrete museum gallery with honed dark basalt plinth and dramatic overhead spotlight beam",
    defaultLook: "chiaroscuro_silver",
  },
  {
    id: "opera_house",
    label: "Grand Opera House",
    shortLabel: "Opera House",
    atmosphere: "Gilded tiered balconies, crimson velvet proscenium, warm orchestral chandelier glow",
    swatchBg: "#1A0E12",
    swatchAccent: "#D8A85B",
    aiPromptContext:
      "Monumental European grand opera house with gilded curved balconies, deep velvet proscenium drapes, and warm amber stage shafts",
    defaultLook: "candlelight_amber",
  },
  {
    id: "grand_theater",
    label: "Black-Box Dramatic Theater",
    shortLabel: "Theater",
    atmosphere: "Timber stage planks, pleated charcoal curtains, crisp theatrical follow-spot",
    swatchBg: "#0D0F14",
    swatchAccent: "#94A3B8",
    aiPromptContext:
      "Intimate National Theatre dark timber stage with pleated velvet curtains, suspended theatrical light rigs, and angled spotlight haze",
    defaultLook: "anamorphic_bronze",
  },
  {
    id: "autumn_park",
    label: "Twilight Park Pavilion",
    shortLabel: "Park",
    atmosphere: "Open-air lantern promenade, sculpted tree silhouettes, drifting evening mist",
    swatchBg: "#121A1B",
    swatchAccent: "#E2A65B",
    aiPromptContext:
      "Poetic twilight European botanical park pavilion with glowing wrought-iron lanterns, silhouetted cypress and autumn trees, and soft lake mist",
    defaultLook: "twilight_gold",
  },
  {
    id: "midnight_nightclub",
    label: "Midnight Jazz Nightclub",
    shortLabel: "Nightclub",
    atmosphere: "Smoked cobalt uplights, reflective dark floor, intimate stage alcove",
    swatchBg: "#0A1020",
    swatchAccent: "#5FA8D3",
    aiPromptContext:
      "Refined subterranean midnight jazz lounge with smoked cobalt architectural uplighting, glossy dark reflection floor, and warm brass accents",
    defaultLook: "velvet_noir",
  },
  {
    id: "conservatory_classroom",
    label: "Conservatory Recital Hall",
    shortLabel: "Classroom",
    atmosphere: "Pale limestone colonnade, warm oak acoustic slats, tall northern windows",
    swatchBg: "#1D1B18",
    swatchAccent: "#D6C5A9",
    aiPromptContext:
      "Sunlit European conservatory recital room and masterclass studio with pale limestone arches, fluted oak acoustic walls, and slanted daylight shafts",
    defaultLook: "chiaroscuro_silver",
  },
];

export const SCULPTURE_MATERIALS: SculptureMaterialSpec[] = [
  {
    id: "brushed_bronze_obsidian",
    label: "Brushed Bronze & Obsidian",
    description: "Anisotropic champagne bronze ribbons cradling smoked obsidian glass",
    swatchPrimary: "#B89362",
    swatchSecondary: "#12141A",
  },
  {
    id: "smoked_crystal",
    label: "Smoked Crystal & Platinum",
    description: "Optical faceted smoked quartz shells framed in cool satin platinum",
    swatchPrimary: "#CBD5E1",
    swatchSecondary: "#1E293B",
  },
  {
    id: "celestial_gold",
    label: "Celestial Burnished Gold",
    description: "Warm museum brass and deep amber glass with luminous golden core waves",
    swatchPrimary: "#E0B462",
    swatchSecondary: "#2A1B10",
  },
  {
    id: "liquid_mercury",
    label: "Liquid Mercury Monolith",
    description: "Mirror-polished chrome ribbons with deep sapphire-black core reflections",
    swatchPrimary: "#E2E8F0",
    swatchSecondary: "#0F172A",
  },
];

export const CAMERA_CHOREOGRAPHIES: Array<{
  id: CameraChoreographyId;
  label: string;
  description: string;
}> = [
  {
    id: "museum_orbit",
    label: "Museum Orbit",
    description: "Unhurried 360° gallery arc around the floating sculpture",
  },
  {
    id: "proscenium_dolly",
    label: "Proscenium Dolly",
    description: "Slow anamorphic push-in and breathing pull-back along center stage",
  },
  {
    id: "crane_sweep",
    label: "Dramatic Crane",
    description: "Sweeping vertical rise and high-angle architectural reveal",
  },
  {
    id: "reactive_cut",
    label: "Reactive Cinema",
    description: "Fluidly shifts angles on dramatic peaks and scene transitions",
  },
];

export const SHOT_TRANSITIONS: Array<{
  id: ShotTransitionId;
  label: string;
}> = [
  { id: "crossfade_glide", label: "Smooth Glide" },
  { id: "dramatic_push", label: "Dramatic Push" },
  { id: "catastrophe_cut", label: "Catastrophe Cut" },
];

export const LOOK_PRESETS: LookPresetSpec[] = [
  {
    id: "chiaroscuro_silver",
    label: "Chiaroscuro Silver",
    description: "High-contrast gallery silver key light and deep velvety blacks",
    swatch: "#D4D4D8",
    tintRgb: [1.0, 0.99, 0.97],
    keyColor: "#FFF7EC",
    fillColor: "#8FA8C8",
    rimColor: "#E8DFD1",
    bloomDefault: 0.42,
    grainDefault: 0.14,
    vignetteDefault: 0.46,
    exposureDefault: 1.08,
  },
  {
    id: "candlelight_amber",
    label: "Candlelight Amber",
    description: "Warm golden concert-hall glow reminiscent of 35mm European drama",
    swatch: "#E2A85C",
    tintRgb: [1.06, 0.97, 0.87],
    keyColor: "#FFD79E",
    fillColor: "#6B7C99",
    rimColor: "#F5C27A",
    bloomDefault: 0.52,
    grainDefault: 0.18,
    vignetteDefault: 0.52,
    exposureDefault: 1.12,
  },
  {
    id: "velvet_noir",
    label: "Velvet Noir Cobalt",
    description: "Deep midnight steel-blue shadows with crisp metallic rim light",
    swatch: "#60A5FA",
    tintRgb: [0.92, 0.97, 1.08],
    keyColor: "#DBEAFE",
    fillColor: "#3B5B8C",
    rimColor: "#93C5FD",
    bloomDefault: 0.56,
    grainDefault: 0.2,
    vignetteDefault: 0.58,
    exposureDefault: 1.05,
  },
  {
    id: "twilight_gold",
    label: "Twilight Gold",
    description: "Dusk-hour warm horizon flare balanced against cool slate mist",
    swatch: "#F59E0B",
    tintRgb: [1.05, 0.98, 0.91],
    keyColor: "#FDE0A6",
    fillColor: "#5C7388",
    rimColor: "#FBBF24",
    bloomDefault: 0.48,
    grainDefault: 0.15,
    vignetteDefault: 0.44,
    exposureDefault: 1.1,
  },
  {
    id: "anamorphic_bronze",
    label: "Anamorphic Bronze",
    description: "Muted cinema teal shadows paired with brushed bronze highlights",
    swatch: "#C9A46C",
    tintRgb: [1.02, 0.99, 0.96],
    keyColor: "#FCE8CE",
    fillColor: "#4E6E78",
    rimColor: "#D9B382",
    bloomDefault: 0.46,
    grainDefault: 0.16,
    vignetteDefault: 0.5,
    exposureDefault: 1.08,
  },
];

export const DEFAULT_DIRECTOR_CONFIG: CinemaDirectorConfig = {
  venueId: "obsidian_gallery",
  backdropMode: "venue_3d",
  aiBackdropOpacity: 0.72,
  customVenuePrompt: "",
  materialPreset: "brushed_bronze_obsidian",
  sculptureScale: 1.0,
  foldComplexity: 1.0,
  overlayFilamentIntensity: 1.15,
  cameraMode: "museum_orbit",
  cameraSpeed: 0.65,
  shotTransitionStyle: "crossfade_glide",
  fov: 42,
  lookPreset: "chiaroscuro_silver",
  bloomStrength: 0.44,
  filmGrain: 0.14,
  vignette: 0.48,
  exposure: 1.08,
  fogDensity: 0.35,
  letterbox: true,
  showOpeningTitle: true,
  showClosingCredits: true,
  showSubtitles: true,
  subtitleStyle: "classic_serif",
  voiceReactivity: 1.2,
  orchestraReactivity: 1.05,
  catastropheResponse: 1.1,
};

export const HOUSE_DIRECTOR_PRESETS: HouseDirectorPreset[] = [
  {
    id: "house-obsidian-gallery",
    name: "Obsidian Sculpture Gallery",
    tagline: "Signature brushed bronze & glass Thom Fold under gallery beam",
    config: { ...DEFAULT_DIRECTOR_CONFIG },
  },
  {
    id: "house-opera-premiere",
    name: "Grand Opera Premiere",
    tagline: "Gilded balconies, warm candlelight amber, sweeping crane choreography",
    config: {
      ...DEFAULT_DIRECTOR_CONFIG,
      venueId: "opera_house",
      materialPreset: "celestial_gold",
      cameraMode: "crane_sweep",
      lookPreset: "candlelight_amber",
      bloomStrength: 0.52,
      filmGrain: 0.18,
      vignette: 0.52,
      exposure: 1.14,
      overlayFilamentIntensity: 1.25,
    },
  },
  {
    id: "house-dramatic-theater",
    name: "Black-Box Stage Study",
    tagline: "Dark timber theater, anamorphic bronze grade, reactive camera cuts",
    config: {
      ...DEFAULT_DIRECTOR_CONFIG,
      venueId: "grand_theater",
      materialPreset: "brushed_bronze_obsidian",
      cameraMode: "reactive_cut",
      shotTransitionStyle: "catastrophe_cut",
      lookPreset: "anamorphic_bronze",
      bloomStrength: 0.46,
      filmGrain: 0.18,
      voiceReactivity: 1.35,
      orchestraReactivity: 1.0,
    },
  },
  {
    id: "house-midnight-club",
    name: "Midnight Jazz Noir",
    tagline: "Smoked cobalt nightclub reflections, liquid mercury sculpture, slow dolly",
    config: {
      ...DEFAULT_DIRECTOR_CONFIG,
      venueId: "midnight_nightclub",
      materialPreset: "liquid_mercury",
      cameraMode: "proscenium_dolly",
      lookPreset: "velvet_noir",
      bloomStrength: 0.62,
      filmGrain: 0.22,
      vignette: 0.58,
      fogDensity: 0.48,
      orchestraReactivity: 1.3,
    },
  },
  {
    id: "house-autumn-park",
    name: "Twilight Park Elegy",
    tagline: "Open-air lantern pavilion, evening mist, lyrical golden twilight",
    config: {
      ...DEFAULT_DIRECTOR_CONFIG,
      venueId: "autumn_park",
      materialPreset: "smoked_crystal",
      cameraMode: "museum_orbit",
      cameraSpeed: 0.48,
      lookPreset: "twilight_gold",
      bloomStrength: 0.5,
      fogDensity: 0.45,
      voiceReactivity: 1.25,
    },
  },
  {
    id: "house-recital-classroom",
    name: "Conservatory Recital",
    tagline: "Pale limestone arches, chamber clarity, crisp silver studio light",
    config: {
      ...DEFAULT_DIRECTOR_CONFIG,
      venueId: "conservatory_classroom",
      materialPreset: "smoked_crystal",
      cameraMode: "proscenium_dolly",
      lookPreset: "chiaroscuro_silver",
      bloomStrength: 0.36,
      filmGrain: 0.1,
      vignette: 0.38,
      exposure: 1.16,
      fogDensity: 0.22,
    },
  },
];

const VENUE_SET = new Set<string>(CINEMA_VENUES.map((v) => v.id));
const BACKDROP_SET = new Set<string>([
  "venue_3d",
  "ai_plate_blend",
  "ai_cinema_blend",
]);
const MATERIAL_SET = new Set<string>(SCULPTURE_MATERIALS.map((m) => m.id));
const CAMERA_SET = new Set<string>(CAMERA_CHOREOGRAPHIES.map((c) => c.id));
const TRANSITION_SET = new Set<string>(SHOT_TRANSITIONS.map((t) => t.id));
const LOOK_SET = new Set<string>(LOOK_PRESETS.map((l) => l.id));
const SUBTITLE_SET = new Set<string>(["classic_serif", "clean_cinema"]);

function clampNum(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

/**
 * Strictly sanitizes and bounds a CinemaDirectorConfig payload so Firestore
 * security rules and the 3D engine always receive valid ranges and enums.
 */
export function sanitizeDirectorConfig(
  raw: Partial<CinemaDirectorConfig> | null | undefined
): CinemaDirectorConfig {
  const src = raw ?? {};
  return {
    venueId:
      typeof src.venueId === "string" && VENUE_SET.has(src.venueId)
        ? (src.venueId as CinemaVenueId)
        : DEFAULT_DIRECTOR_CONFIG.venueId,
    backdropMode:
      typeof src.backdropMode === "string" && BACKDROP_SET.has(src.backdropMode)
        ? (src.backdropMode as CinemaBackdropMode)
        : DEFAULT_DIRECTOR_CONFIG.backdropMode,
    aiBackdropOpacity: clampNum(
      src.aiBackdropOpacity,
      0,
      1,
      DEFAULT_DIRECTOR_CONFIG.aiBackdropOpacity
    ),
    customVenuePrompt: String(src.customVenuePrompt ?? "")
      .trim()
      .slice(0, 320),
    materialPreset:
      typeof src.materialPreset === "string" &&
      MATERIAL_SET.has(src.materialPreset)
        ? (src.materialPreset as SculptureMaterialId)
        : DEFAULT_DIRECTOR_CONFIG.materialPreset,
    sculptureScale: clampNum(
      src.sculptureScale,
      0.55,
      1.6,
      DEFAULT_DIRECTOR_CONFIG.sculptureScale
    ),
    foldComplexity: clampNum(
      src.foldComplexity,
      0.4,
      1.8,
      DEFAULT_DIRECTOR_CONFIG.foldComplexity
    ),
    overlayFilamentIntensity: clampNum(
      src.overlayFilamentIntensity,
      0.2,
      2.0,
      DEFAULT_DIRECTOR_CONFIG.overlayFilamentIntensity
    ),
    cameraMode:
      typeof src.cameraMode === "string" && CAMERA_SET.has(src.cameraMode)
        ? (src.cameraMode as CameraChoreographyId)
        : DEFAULT_DIRECTOR_CONFIG.cameraMode,
    cameraSpeed: clampNum(
      src.cameraSpeed,
      0,
      2.0,
      DEFAULT_DIRECTOR_CONFIG.cameraSpeed
    ),
    shotTransitionStyle:
      typeof src.shotTransitionStyle === "string" &&
      TRANSITION_SET.has(src.shotTransitionStyle)
        ? (src.shotTransitionStyle as ShotTransitionId)
        : DEFAULT_DIRECTOR_CONFIG.shotTransitionStyle,
    fov: clampNum(src.fov, 30, 62, DEFAULT_DIRECTOR_CONFIG.fov),
    lookPreset:
      typeof src.lookPreset === "string" && LOOK_SET.has(src.lookPreset)
        ? (src.lookPreset as LookPresetId)
        : DEFAULT_DIRECTOR_CONFIG.lookPreset,
    bloomStrength: clampNum(
      src.bloomStrength,
      0,
      1.5,
      DEFAULT_DIRECTOR_CONFIG.bloomStrength
    ),
    filmGrain: clampNum(
      src.filmGrain,
      0,
      0.6,
      DEFAULT_DIRECTOR_CONFIG.filmGrain
    ),
    vignette: clampNum(
      src.vignette,
      0,
      1.0,
      DEFAULT_DIRECTOR_CONFIG.vignette
    ),
    exposure: clampNum(
      src.exposure,
      0.6,
      1.8,
      DEFAULT_DIRECTOR_CONFIG.exposure
    ),
    fogDensity: clampNum(
      src.fogDensity,
      0,
      1.0,
      DEFAULT_DIRECTOR_CONFIG.fogDensity
    ),
    letterbox:
      typeof src.letterbox === "boolean"
        ? src.letterbox
        : DEFAULT_DIRECTOR_CONFIG.letterbox,
    showOpeningTitle:
      typeof src.showOpeningTitle === "boolean"
        ? src.showOpeningTitle
        : DEFAULT_DIRECTOR_CONFIG.showOpeningTitle,
    showClosingCredits:
      typeof src.showClosingCredits === "boolean"
        ? src.showClosingCredits
        : DEFAULT_DIRECTOR_CONFIG.showClosingCredits,
    showSubtitles:
      typeof src.showSubtitles === "boolean"
        ? src.showSubtitles
        : DEFAULT_DIRECTOR_CONFIG.showSubtitles,
    subtitleStyle:
      typeof src.subtitleStyle === "string" && SUBTITLE_SET.has(src.subtitleStyle)
        ? (src.subtitleStyle as SubtitleStyleId)
        : DEFAULT_DIRECTOR_CONFIG.subtitleStyle,
    voiceReactivity: clampNum(
      src.voiceReactivity,
      0,
      2.0,
      DEFAULT_DIRECTOR_CONFIG.voiceReactivity
    ),
    orchestraReactivity: clampNum(
      src.orchestraReactivity,
      0,
      2.0,
      DEFAULT_DIRECTOR_CONFIG.orchestraReactivity
    ),
    catastropheResponse: clampNum(
      src.catastropheResponse,
      0,
      2.0,
      DEFAULT_DIRECTOR_CONFIG.catastropheResponse
    ),
  };
}

export function getVenueSpec(venueId: CinemaVenueId): CinemaVenueSpec {
  return CINEMA_VENUES.find((v) => v.id === venueId) ?? CINEMA_VENUES[0];
}

export function getLookPresetSpec(lookPreset: LookPresetId): LookPresetSpec {
  return LOOK_PRESETS.find((l) => l.id === lookPreset) ?? LOOK_PRESETS[0];
}
