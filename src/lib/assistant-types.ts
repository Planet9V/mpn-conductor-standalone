export type AssistantVoiceName = "Kore" | "Charon" | "Zephyr" | "Puck" | "Fenrir";

export const ASSISTANT_VOICES: Array<{
  id: AssistantVoiceName;
  label: string;
  tone: string;
}> = [
  { id: "Kore", label: "Kore", tone: "Warm, articulate guide" },
  { id: "Charon", label: "Charon", tone: "Deep, poised scholar" },
  { id: "Zephyr", label: "Zephyr", tone: "Crisp, bright studio assistant" },
  { id: "Puck", label: "Puck", tone: "Expressive, upbeat collaborator" },
  { id: "Fenrir", label: "Fenrir", tone: "Measured, grounded conductor" },
];

export interface AssistantAttachmentInput {
  name: string;
  mimeType: string;
  dataBase64: string;
  sizeBytes: number;
}

export interface AssistantHistoryTurn {
  role: "user" | "assistant";
  text: string;
}

export interface AssistantContextSnapshot {
  pathname: string;
  pageTitle: string;
  visibleSections: string[];
  uiTheme: "cupertino" | "obsidian" | "monolith";
  appVersion: string;
  user: {
    signedIn: boolean;
    displayName: string | null;
    email: string | null;
    planTier: string | null;
    isAdmin: boolean;
    remainingCredits: number | null;
  };
  studio: {
    title: string;
    author: string;
    activeSceneTitle: string | null;
    activeSceneIndex: number;
    sceneCount: number;
    styleId: string;
    styleName: string;
    keyRoot: string;
    timeSignature: string;
    barCount: number;
    performanceLanguage: string;
    calculusAuthority: number;
    engravingTier: string;
    actors: Array<{
      name: string;
      instrumentId: string;
      voiceName: string;
    }>;
    psychometrics: {
      trauma: number;
      entropy: number;
      stability: number;
      rsi: { real: number; symbolic: number; imaginary: number };
    };
    hasMusicAudio: boolean;
    hasVoiceAudio: boolean;
    cloudSyncStatus: string;
  };
}

export type AssistantAction =
  | {
      type: "navigate";
      path:
        | "/studio"
        | "/mpn-conductor"
        | "/scripts"
        | "/epochs"
        | "/voice-lab"
        | "/vault"
        | "/pricing"
        | "/wiki"
        | "/mpn-reference"
        | "/admin";
      label: string;
    }
  | {
      type: "set_theme";
      theme: "cupertino" | "obsidian" | "monolith";
      label: string;
    }
  | {
      type: "set_studio_param";
      param:
        | "styleId"
        | "keyRoot"
        | "timeSignature"
        | "calculusAuthority"
        | "engravingTier"
        | "performanceLanguage"
        | "barCount";
      value: string;
      label: string;
    };

export interface AssistantChatResponse {
  reply: string;
  spokenSummary: string;
  actions: AssistantAction[];
  audioBase64?: string;
  audioMimeType?: string;
  error?: string;
}

export const ALLOWED_ASSISTANT_PATHS = new Set<string>([
  "/studio",
  "/mpn-conductor",
  "/scripts",
  "/epochs",
  "/voice-lab",
  "/vault",
  "/pricing",
  "/wiki",
  "/mpn-reference",
  "/admin",
]);

export const ALLOWED_ASSISTANT_THEMES = new Set<string>([
  "cupertino",
  "obsidian",
  "monolith",
]);

export const ALLOWED_STUDIO_PARAMS = new Set<string>([
  "styleId",
  "keyRoot",
  "timeSignature",
  "calculusAuthority",
  "engravingTier",
  "performanceLanguage",
  "barCount",
]);

export const ALLOWED_ASSISTANT_VOICES = new Set<string>([
  "Kore",
  "Charon",
  "Zephyr",
  "Puck",
  "Fenrir",
]);
