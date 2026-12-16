/**
 * SaaS Plan Catalog, 50-Seat Founding Cohort Configuration,
 * Admin Identity, and Gemini API Credit & Rate-Limit Weights.
 */

export const ADMIN_EMAIL = "mckenneyengineers@gmail.com";
export const DEFAULT_FOUNDER_CAP = 50;

export type PlanTier =
  | "admin"
  | "founder"
  | "creator"
  | "pro"
  | "ensemble"
  | "waitlist";

export type BillingCycle = "none" | "monthly" | "annual";

export type AiActionKey =
  | "analyze_script"
  | "translate_script"
  | "score_compose"
  | "score_refine"
  | "score_adjudicate"
  | "score_transcribe"
  | "audio_critique"
  | "audio_genre_qa"
  | "analyze_voice"
  | "visual_keyframe"
  | "voice_perform"
  | "music_render"
  | "walkthrough_generate"
  | "visual_cinema";

export interface AiActionCostDef {
  key: AiActionKey;
  label: string;
  credits: number;
  category: "light" | "medium" | "heavy" | "premium";
  description: string;
}

export const AI_ACTION_COSTS: Record<AiActionKey, AiActionCostDef> = {
  analyze_script: {
    key: "analyze_script",
    label: "Script Psychometric Analysis",
    credits: 1,
    category: "light",
    description: "Extracts scenes, cast DISC profiles, and RSI coordinates.",
  },
  translate_script: {
    key: "translate_script",
    label: "Dramatic Script Translation",
    credits: 1,
    category: "light",
    description: "Translates libretto dialogue while preserving dramatic cues.",
  },
  score_compose: {
    key: "score_compose",
    label: "AI Chamber/Orchestral Composition",
    credits: 2,
    category: "light",
    description: "Generates multi-stave symbolic MusicXML score notation.",
  },
  score_refine: {
    key: "score_refine",
    label: "Score Refinement & Counterpoint",
    credits: 1,
    category: "light",
    description: "Refines orchestration density, dynamics, and voice leading.",
  },
  score_adjudicate: {
    key: "score_adjudicate",
    label: "Conductor Adjudication",
    credits: 1,
    category: "light",
    description: "Evaluates psychometric alignment and musical coherence.",
  },
  score_transcribe: {
    key: "score_transcribe",
    label: "Audio-to-Score Transcription",
    credits: 2,
    category: "light",
    description: "Transcribes rendered audio stems back into symbolic staves.",
  },
  audio_critique: {
    key: "audio_critique",
    label: "Mastering Audio Critique",
    credits: 2,
    category: "light",
    description: "Multimodal listening critique of balance, timbre, and diction.",
  },
  audio_genre_qa: {
    key: "audio_genre_qa",
    label: "Genre & Authenticity QA",
    credits: 2,
    category: "light",
    description: "Audits orchestral instrumentation against target style.",
  },
  analyze_voice: {
    key: "analyze_voice",
    label: "Voice Lab Psychometric Analysis",
    credits: 3,
    category: "medium",
    description: "Transcribes spoken recordings and extracts RSI/DISC vectors.",
  },
  visual_keyframe: {
    key: "visual_keyframe",
    label: "Observatory AI Stage Backdrop",
    credits: 6,
    category: "medium",
    description: "Generates custom 4K cinematic backdrop plates for 3D venues.",
  },
  voice_perform: {
    key: "voice_perform",
    label: "Multi-Actor Dramatic Voice Render",
    credits: 8,
    category: "medium",
    description: "Synthesizes dramatic spoken/operatic multi-actor stems.",
  },
  music_render: {
    key: "music_render",
    label: "Lyria AI Orchestral Audio Render",
    credits: 15,
    category: "heavy",
    description: "Renders studio-grade neural orchestral stems via Lyria 3.",
  },
  walkthrough_generate: {
    key: "walkthrough_generate",
    label: "Studio Guided Walkthrough Pack",
    credits: 25,
    category: "premium",
    description: "Generates narrated multi-scene audio walkthrough assets.",
  },
  visual_cinema: {
    key: "visual_cinema",
    label: "AI Cinema Clip Synthesis",
    credits: 40,
    category: "premium",
    description: "Synthesizes generative video backdrops via Gemini Omni Flash.",
  },
};

export interface PlanDefinition {
  tier: PlanTier;
  name: string;
  tagline: string;
  badge?: string;
  monthlyPriceUsd: number;
  annualMonthlyEquivalentUsd: number;
  annualTotalUsd: number;
  monthlyCredits: number;
  hourlyRequestsLimit: number;
  dailyHeavyActionLimit: number; // music_render + visual_cinema + walkthrough_generate
  dailyCinemaLimit: number; // visual_cinema per day
  maxExportResolution: "720p" | "1080p";
  seatsIncluded: number;
  cloudPresetsLimit: number;
  highlighted?: boolean;
  features: string[];
}

export const PLAN_CATALOG: Record<PlanTier, PlanDefinition> = {
  founder: {
    tier: "founder",
    name: "Founder Free",
    tagline: "Limited to the first 50 registered Founding Composers.",
    badge: "50 Seats Max",
    monthlyPriceUsd: 0,
    annualMonthlyEquivalentUsd: 0,
    annualTotalUsd: 0,
    monthlyCredits: 150,
    hourlyRequestsLimit: 20,
    dailyHeavyActionLimit: 6,
    dailyCinemaLimit: 1,
    maxExportResolution: "720p",
    seatsIncluded: 1,
    cloudPresetsLimit: 5,
    features: [
      "150 AI studio credits / month (locked forever)",
      "Unlimited local score engraving & Exact Score WAV (0 credits)",
      "Unlimited 3D Observatory Cinema Stage & 720p HD exports",
      "Up to 5 cloud-synced Director presets",
      "20 AI requests/hour rate protection",
    ],
  },
  creator: {
    tier: "creator",
    name: "Creator",
    tagline: "For independent playwrights, composers, and visual storytellers.",
    badge: "Most Popular",
    monthlyPriceUsd: 19,
    annualMonthlyEquivalentUsd: 15,
    annualTotalUsd: 180,
    monthlyCredits: 800,
    hourlyRequestsLimit: 60,
    dailyHeavyActionLimit: 25,
    dailyCinemaLimit: 6,
    maxExportResolution: "1080p",
    seatsIncluded: 1,
    cloudPresetsLimit: 30,
    highlighted: true,
    features: [
      "800 AI studio credits / month (~35 full scene productions)",
      "1080p Full HD Cinema Master export & unlimited local vault",
      "Up to 30 cloud-synced Director presets & session archives",
      "60 AI requests/hour + priority Lyria 3 orchestral queue",
      "Rollover top-up packs available anytime",
    ],
  },
  pro: {
    tier: "pro",
    name: "Conservatory Pro",
    tagline: "For film scorers, theater directors, and heavy multimedia studios.",
    badge: "Studio Power",
    monthlyPriceUsd: 49,
    annualMonthlyEquivalentUsd: 39,
    annualTotalUsd: 468,
    monthlyCredits: 2500,
    hourlyRequestsLimit: 120,
    dailyHeavyActionLimit: 80,
    dailyCinemaLimit: 20,
    maxExportResolution: "1080p",
    seatsIncluded: 1,
    cloudPresetsLimit: 100,
    features: [
      "2,500 AI studio credits / month (~110+ full scene productions)",
      "1080p Full HD Cinema Master + 20 AI cinema clips/day",
      "100 cloud Director presets & multi-act program archives",
      "120 AI requests/hour burst capacity",
      "Commercial performance & broadcast rights",
    ],
  },
  ensemble: {
    tier: "ensemble",
    name: "Ensemble & School",
    tagline: "For conservatories, drama departments, and repertory companies.",
    badge: "5 Seats",
    monthlyPriceUsd: 129,
    annualMonthlyEquivalentUsd: 99,
    annualTotalUsd: 1188,
    monthlyCredits: 8000,
    hourlyRequestsLimit: 240,
    dailyHeavyActionLimit: 200,
    dailyCinemaLimit: 50,
    maxExportResolution: "1080p",
    seatsIncluded: 5,
    cloudPresetsLimit: 250,
    features: [
      "8,000 shared AI credits / month across 5 composer seats",
      "240 AI requests/hour burst rate for live classroom workshops",
      "1080p Full HD Cinema Masters & shared stage presets",
      "Dedicated onboarding & curriculum repertoire templates",
      "Additional seats available on annual license",
    ],
  },
  waitlist: {
    tier: "waitlist",
    name: "Waitlist Guest",
    tagline: "Founding cohort is at capacity. Join the waitlist or upgrade.",
    monthlyPriceUsd: 0,
    annualMonthlyEquivalentUsd: 0,
    annualTotalUsd: 0,
    monthlyCredits: 0,
    hourlyRequestsLimit: 0,
    dailyHeavyActionLimit: 0,
    dailyCinemaLimit: 0,
    maxExportResolution: "720p",
    seatsIncluded: 1,
    cloudPresetsLimit: 0,
    features: [
      "Access to public showcase, pricing, and documentation",
      "Priority email invitation as Founder seats open",
      "Instant unlock upon Founder admission or paid tier upgrade",
    ],
  },
  admin: {
    tier: "admin",
    name: "Conservatory Admin",
    tagline: "Unrestricted administrative access for platform governance.",
    badge: "Admin",
    monthlyPriceUsd: 0,
    annualMonthlyEquivalentUsd: 0,
    annualTotalUsd: 0,
    monthlyCredits: 999999,
    hourlyRequestsLimit: 9999,
    dailyHeavyActionLimit: 9999,
    dailyCinemaLimit: 9999,
    maxExportResolution: "1080p",
    seatsIncluded: 1,
    cloudPresetsLimit: 500,
    features: [
      "Unlimited AI credits & zero rate-limit throttling",
      "Founder cohort cap & waitlist governance console",
      "Member tier management & bonus credit allocation",
      "Does not consume a Founder seat",
    ],
  },
};

export interface CreditTopUpPack {
  id: string;
  name: string;
  credits: number;
  priceUsd: number;
  description: string;
}

export const CREDIT_TOP_UP_PACKS: CreditTopUpPack[] = [
  {
    id: "topup_400",
    name: "Encore Pack",
    credits: 400,
    priceUsd: 12,
    description: "Non-expiring top-up credits usable across all Gemini & Lyria tools.",
  },
  {
    id: "topup_1200",
    name: "Repertory Pack",
    credits: 1200,
    priceUsd: 29,
    description: "Best-value non-expiring credit reserve for full-act productions.",
  },
];

export const PUBLIC_PRICING_TIERS: PlanTier[] = [
  "founder",
  "creator",
  "pro",
  "ensemble",
];

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === ADMIN_EMAIL;
}

export function getPlanDefinition(tier: PlanTier | string | null | undefined): PlanDefinition {
  if (tier && tier in PLAN_CATALOG) {
    return PLAN_CATALOG[tier as PlanTier];
  }
  return PLAN_CATALOG.founder;
}

export function getCurrentBillingPeriodKey(date: Date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function getActionCost(action: AiActionKey): number {
  return AI_ACTION_COSTS[action]?.credits ?? 1;
}

export function isHeavyAction(action: AiActionKey): boolean {
  return (
    action === "music_render" ||
    action === "visual_cinema" ||
    action === "walkthrough_generate"
  );
}
