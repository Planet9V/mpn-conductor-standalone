import { promises as fs } from "fs";
import path from "path";
import { WikiHub, type RepoDocumentItem } from "@/components/WikiHub";

const DOC_REGISTRY: Array<{
  slug: string;
  title: string;
  category: string;
  relPath: string;
}> = [
  {
    slug: "musicality-2026",
    title: "100-Point Musicality & P57 Assessment (Feb 2026)",
    category: "AEON Primary Research (RSCH)",
    relPath: "public/assets/aistudio/100_Musicality_Assessment_20_FEB_2026_779f6d8b.md",
  },
  {
    slug: "rsch-39",
    title: "RSCH-39: Musical Psychometric Notation (MPN)",
    category: "AEON Primary Research (RSCH)",
    relPath: "public/assets/aistudio/RSCH-39-MUSICAL_PSYCHOMETRIC_NOTATION_efe21e5a.md",
  },
  {
    slug: "rsch-41",
    title: "RSCH-41: The Seven-Staff Fugue",
    category: "AEON Primary Research (RSCH)",
    relPath: "public/assets/aistudio/RSCH-41-SEVEN_STAFF_FUGUE_a351f5cd.md",
  },
  {
    slug: "rsch-43",
    title: "RSCH-43: Psychometric Calculus & Script Graphs",
    category: "AEON Primary Research (RSCH)",
    relPath: "public/assets/aistudio/RSCH-43-PSYCHOMETRIC_CALCULUS_c4646849.md",
  },
  {
    slug: "rsch-37",
    title: "RSCH-37: McKenney-Lacan Enhancement Analysis",
    category: "AEON Primary Research (RSCH)",
    relPath: "public/assets/aistudio/RSCH-37-MCKENNEY_LACAN_ENHANCEMENT_ANALYSIS_f0ff4386.md",
  },
  {
    slug: "rsch-33",
    title: "RSCH-33: Dark Triad Tensor Extension",
    category: "AEON Primary Research (RSCH)",
    relPath: "public/assets/aistudio/RSCH-33-DARK_TRIAD_a2cdd2e9.md",
  },
  {
    slug: "rsch-34",
    title: "RSCH-34: Kahneman-Tversky Cognitive Bias Catalog",
    category: "AEON Primary Research (RSCH)",
    relPath: "public/assets/aistudio/RSCH-34-COGNITIVE_BIAS_0bb259bc.md",
  },
  {
    slug: "overview",
    title: "System Overview & Vision",
    category: "Core Specification",
    relPath: "README.md",
  },
  {
    slug: "architecture",
    title: "MPN Conductor Architecture",
    category: "Architecture",
    relPath: "docs/ARCHITECTURE.md",
  },
  {
    slug: "wizard-guide",
    title: "Wizard Implementation Guide",
    category: "Orchestration",
    relPath: "docs/WIZARD_COMPLETE_IMPLEMENTATION_GUIDE.md",
  },
  {
    slug: "playback-engine",
    title: "Playback Engine Specification",
    category: "Audio Synthesis",
    relPath: "docs/PLAYBACK_ENGINE.md",
  },
  {
    slug: "mckenney-lacan",
    title: "McKenney-Lacan Wiki Integration",
    category: "Theoretical Foundations",
    relPath: "docs/MCKENNEY_LACAN_WIKI_INTEGRATION_SUMMARY.md",
  },
  {
    slug: "phd-critique",
    title: "PhD Review Critique & SWOT",
    category: "Peer Review",
    relPath: "docs/MCKENNEY_LACAN_PHD_REVIEW_CRITIQUE.md",
  },
];

async function readDocSafely(relPath: string): Promise<string> {
  try {
    const abs = path.join(/*turbopackIgnore: true*/ process.cwd(), relPath);
    return await fs.readFile(abs, "utf-8");
  } catch {
    return "Document not found in repository workspace.";
  }
}

export default async function WikiPage() {
  const repoDocs: RepoDocumentItem[] = await Promise.all(
    DOC_REGISTRY.map(async (item) => ({
      slug: item.slug,
      title: item.title,
      category: item.category,
      content: await readDocSafely(item.relPath),
    }))
  );

  return <WikiHub repoDocs={repoDocs} />;
}
