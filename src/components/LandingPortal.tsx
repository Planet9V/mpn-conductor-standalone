"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@/context/AppProviders";
import { WalkthroughCinemaTheater } from "@/components/WalkthroughCinemaTheater";
import { McKenneyLacanExplainer } from "@/components/McKenneyLacanExplainer";
import { VelvetDisclosureItem } from "@/components/VelvetDisclosure";
import venueStageSpotlight from "@/assets/images/venue_stage_spotlight_1797284764550.jpg";
import venueRehearsalEnsemble from "@/assets/images/venue_rehearsal_ensemble_1797284764219.jpg";
import venueDramaticStage from "@/assets/images/venue_dramatic_stage_1797284766068.jpg";
import venueConservatoryLibrary from "@/assets/images/venue_conservatory_library_1797284766454.jpg";

function GoogleBadgeIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.45c-.28 1.49-1.12 2.75-2.38 3.6v2.99h3.85c2.25-2.07 3.57-5.12 3.57-8.62Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.85-2.99c-1.07.72-2.44 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.28v3.08A11.99 11.99 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.25 14.28A7.2 7.2 0 0 1 4.87 12c0-.79.14-1.56.38-2.28V6.64H1.28A12 12 0 0 0 0 12c0 1.94.46 3.78 1.28 5.36l3.97-3.08Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A11.99 11.99 0 0 0 1.28 6.64l3.97 3.08C6.2 6.87 8.86 4.75 12 4.75Z"
      />
    </svg>
  );
}

const HOUSE_FOUNDATIONS = [
  {
    index: "01",
    title: "Dramatic Interpretation",
    body: "Every scene is read for character temperament, unspoken motive, and emotional turning points—shaping harmonic color, tempo, and counterpoint measure by measure.",
  },
  {
    index: "02",
    title: "Orchestra & Living Voices",
    body: "Seventeen musical traditions cast twenty-three authentic instruments automatically, while up to sixteen voices speak your lines or sing aloud in six European languages.",
  },
  {
    index: "03",
    title: "Private Conservatory Archive",
    body: "Complimentary membership via Google opens every rehearsal room, engraved score desk, and study hall—preserving every production privately across visits.",
  },
];

const REPERTOIRE_PREVIEW = [
  {
    id: "chamber",
    name: "Classical Chamber",
    ensemble: "String Quartet · Concert Grand · Solo Woodwinds",
    character:
      "Luminous string articulation, poised Classical phrasing, and transparent conversational voice-leading for intimate drama.",
  },
  {
    id: "baroque",
    name: "Baroque Counterpoint",
    ensemble: "Harpsichord · Violin · Cello · Continuo Bass",
    character:
      "Crisp fugal architecture, terraced dynamics, and contrapuntal tension suited to tragedy and rhetorical confrontation.",
  },
  {
    id: "jazz-noir",
    name: "Jazz Noir",
    ensemble: "Tenor Saxophone · Muted Trumpet · Upright Bass · Brushed Drums",
    character:
      "Late-night harmonic color, swung pulse, and brooding solo brass lines tailored to psychological mystery and monologue.",
  },
  {
    id: "symphonic",
    name: "Symphonic Theater",
    ensemble: "Full Strings · French Horns · Harp · Timpani & Brass",
    character:
      "Expansive concert-hall sweep, dramatic orchestral swells, and sweeping thematic leitmotifs for large-scale staging.",
  },
  {
    id: "gamelan",
    name: "Gamelan & Minimalism",
    ensemble: "Bronze Metallophones · Low Gongs · Layered Percussion",
    character:
      "Interlocking ceremonial patterns, shimmering overtones, and hypnotic rhythmic momentum for ritual and avant-garde staging.",
  },
];

const PROGRAMME_NOTES = [
  {
    id: "dramatic-architecture",
    index: "01",
    title: "How a Written Scene Becomes an Orchestral Score",
    subtitle: "Character temperament, dramatic pressure, and living cadence",
    body: "Great drama moves through poise, gathering pressure, sudden revelation, and resolution. Inside the Conservatory, every line of dialogue is examined for psychological tension and dramatic shift—translating the playwright's arc directly into engraved multi-stave music that breathes alongside the performance.",
    href: "/wiki",
    linkLabel: "Read the Conservatory Monograph",
  },
  {
    id: "seventeen-traditions",
    index: "02",
    title: "Seventeen Musical Traditions, Cast Automatically",
    subtitle: "Authentic ensembles without manual configuration",
    body: "Switching from Classical Chamber Drama to Baroque Counterpoint, Jazz Noir, Impressionist Strings, or Gamelan immediately recasts the orchestra with faithful instruments and rhythmic phrasing—while always preserving a single-click Revert Cast safeguard for your own custom ensemble choices.",
    href: "/wiki",
    linkLabel: "Browse the Repertoire Catalogue",
  },
  {
    id: "six-languages",
    index: "03",
    title: "Spoken Rehearsals and Sung Librettos in Six Languages",
    subtitle: "English, Dutch, German, French, Italian, and Spanish",
    body: "Stage directions shape orchestral color while up to sixteen distinct dramatic voices deliver the spoken dialogue in bar-locked alignment with the score. Whenever a scene calls for song, transition smoothly into sung vocal libretto performance across six European languages.",
    href: "/wiki",
    linkLabel: "Explore the Vocal & Libretto Guide",
  },
  {
    id: "complimentary-admission",
    index: "04",
    title: "Complimentary Admission & Private Archival Preservation",
    subtitle: "Personal stewardship for playwrights, composers, and scholars",
    body: "Signing in with your Google account grants immediate, complimentary access to every hall of the Conservatory—the Studio, Observatory, Orchestration Guide, Script Library, and Voice Room. Your manuscripts, vocal castings, and conductor scores remain strictly private to your account.",
    href: "/wiki",
    linkLabel: "Visit the Public Reference Archive",
  },
];

export function LandingPortal() {
  const router = useRouter();
  const { user, authReady, authError, signIn } = useAuth();
  const [selectedRepertoireIdx, setSelectedRepertoireIdx] = useState(0);
  const [openNoteId, setOpenNoteId] = useState<string>("dramatic-architecture");
  const [signingIn, setSigningIn] = useState(false);

  const activeRepertoire =
    REPERTOIRE_PREVIEW[selectedRepertoireIdx] ?? REPERTOIRE_PREVIEW[0];

  const handleGoogleStart = async () => {
    if (user) {
      router.push("/studio");
      return;
    }
    setSigningIn(true);
    try {
      const signedInUser = await signIn();
      if (signedInUser) {
        router.push("/studio");
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="w-full">
      {/* =====================================================================
          BAND 1: FULL-BLEED PROSCENIUM STAGE OPENING
          Zero rounded frame, zero orange text, zero redundant taglines
          ===================================================================== */}
      <section
        aria-labelledby="hero-house-heading"
        className="relative flex min-h-[82vh] w-full flex-col justify-end overflow-hidden bg-[#0a0b0d] lg:min-h-[88vh]"
      >
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <Image
            src={venueStageSpotlight}
            alt="Monumental fluted-oak concert hall and opera stage illuminated by a single silver-white theatrical beam upon a concert grand piano and conductor podium"
            priority
            fill
            sizes="100vw"
            className="folio-drift object-cover object-center"
          />
        </div>

        {/* Pure Cool-Charcoal Architectural Scrim — Preserves stage spotlight & oak acoustics */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(to top, rgba(9, 10, 13, 0.94) 0%, rgba(9, 10, 13, 0.62) 34%, rgba(9, 10, 13, 0.14) 68%, rgba(9, 10, 13, 0.34) 100%)",
          }}
        />

        {/* Bottom-Aligned Monumental Editorial Lockup */}
        <div className="relative z-10 mx-auto w-full max-w-[1320px] px-6 pb-14 pt-36 sm:px-8 sm:pb-16 lg:px-10 lg:pb-20">
          <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h1
                id="hero-house-heading"
                className="font-display text-[clamp(2.9rem,5.4vw,5.15rem)] font-normal leading-[0.99] tracking-tight text-[#f8f7f4]"
                style={{ textWrap: "balance" }}
              >
                Where Dramatic Works Find Their Orchestra
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-[#d4d4d8] sm:text-lg">
                A sanctuary for playwrights, composers, and directors—where
                scripts and theatrical visions are deeply analyzed, scored for
                live ensemble, and performed aloud by dramatic voices.
              </p>
            </div>

            <div className="flex flex-col items-start gap-4 lg:col-span-5 lg:items-end">
              <div className="flex flex-wrap items-center gap-3">
                {authReady && user ? (
                  <Link
                    href="/studio"
                    data-testid="hero-enter-studio-btn"
                    className="btn-sheen group inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap bg-[#f8f7f4] px-7 py-4 text-sm font-semibold tracking-wide text-[#0c0d10] hover:bg-white"
                  >
                    <span>Enter Conservatory Studio</span>
                    <ArrowRight className="arrow-glide h-4 w-4" />
                  </Link>
                ) : (
                  <button
                    type="button"
                    data-testid="hero-google-signin-btn"
                    disabled={signingIn}
                    onClick={() => void handleGoogleStart()}
                    className="btn-sheen group inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap bg-[#f8f7f4] px-6 py-4 text-sm font-semibold tracking-wide text-[#0c0d10] hover:bg-white disabled:opacity-60"
                  >
                    <GoogleBadgeIcon className="h-4 w-4 shrink-0" />
                    <span>
                      {signingIn
                        ? "Opening Google Sign-In…"
                        : "Sign in Free with Google"}
                    </span>
                    <ArrowRight className="arrow-glide h-4 w-4" />
                  </button>
                )}

                <a
                  href="#walkthrough-cinema"
                  className="btn-sheen inline-flex shrink-0 items-center gap-2 whitespace-nowrap border border-white/30 bg-black/35 px-6 py-4 text-sm font-medium text-[#f8f7f4] backdrop-blur-md hover:border-white hover:bg-black/55"
                >
                  <span>Watch the Film</span>
                </a>
              </div>

              <p className="text-xs text-white/55">
                Complimentary admission · Private archive preserved with your
                Google account
              </p>

              {authError && (
                <p
                  role="alert"
                  className="border border-white/25 bg-black/75 px-3.5 py-2 text-xs text-[#f4f4f5]"
                >
                  {authError}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          BAND 2: EDITORIAL STATEMENT ON PURE GALLERY WHITE
          Zero cards, zero icons, pure architectural typography & breathing room
          ===================================================================== */}
      <section className="w-full bg-white py-24 text-[#141416] sm:py-28 lg:py-32">
        <div className="mx-auto max-w-[1320px] px-6 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="text-xs font-medium tracking-wide text-[#6b6b73]">
                The Conservatory
              </p>
            </div>
            <div className="lg:col-span-8">
              <h2
                className="font-display text-3xl font-normal leading-[1.16] tracking-tight text-[#141416] sm:text-[2.5rem]"
                style={{ textWrap: "balance" }}
              >
                Before a curtain rises in any great hall, a dramatic work must
                be heard, questioned, and shaped. This is the place where
                theatrical dreams are studied and brought immediately to sound.
              </h2>
            </div>
          </div>

          <div className="mt-16 grid grid-cols-1 gap-10 border-t border-[#e5e5e8] pt-12 md:grid-cols-3 lg:mt-20">
            {HOUSE_FOUNDATIONS.map((item, idx) => (
              <div
                key={item.index}
                className="arch-cascade-item"
                style={{ "--stagger": idx } as React.CSSProperties}
              >
                <span className="font-mono-tabular text-xs text-[#8a8a93]">
                  {item.index}
                </span>
                <h3 className="mt-3 font-display text-2xl font-normal text-[#141416]">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#52525b]">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          BAND 3: FULL-BLEED OBSIDIAN SCREENING ROOM
          ===================================================================== */}
      <WalkthroughCinemaTheater />

      {/* =====================================================================
          BAND 4: THREE ARCHITECTURAL VENUE SPREADS ON PURE WHITE
          Sweeping alternating editorial spreads with pure-CSS view() drift
          ===================================================================== */}
      <section
        id="capabilities-tour"
        data-testid="capabilities-tour"
        className="w-full bg-white py-24 text-[#141416] sm:py-28 lg:py-36"
      >
        <div className="mx-auto max-w-[1320px] space-y-24 px-6 sm:px-8 lg:space-y-32 lg:px-10">
          {/* Spread 1: Live Rehearsal Hall + Interactive Repertoire Preview */}
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-7">
              <div className="folio-frame rounded-none bg-[#f2f1ee]">
                <Image
                  src={venueRehearsalEnsemble}
                  alt="String quartet and concert pianist rehearsing on a sunlit European conservatory stage overlooking limestone university architecture"
                  className="folio-drift aspect-[16/10] w-full object-cover"
                />
              </div>
              <p className="mt-3 text-xs text-[#71717a]">
                The Chamber Rehearsal Stage — Resident strings, winds, brass,
                keyboards, and percussion
              </p>
            </div>

            <div className="lg:col-span-5">
              <p className="text-xs font-medium tracking-wide text-[#6b6b73]">
                Repertoire &amp; Orchestration
              </p>
              <h2
                className="mt-2.5 font-display text-3xl font-normal leading-[1.1] tracking-tight text-[#141416] sm:text-4xl"
                style={{ textWrap: "balance" }}
              >
                Seventeen Musical Traditions, Authentically Cast
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#52525b] sm:text-[15px]">
                Move effortlessly from Baroque Counterpoint to Classical Chamber
                Drama, midnight Jazz Noir, Impressionist Strings, or Symphonic
                Theater. Each tradition casts its own authentic period and
                modern ensemble automatically—with a single-click revert for
                your personal instrumentation.
              </p>

              {/* Quiet Interactive Tradition Index */}
              <div className="mt-7 border-t border-[#e5e5e8] pt-5">
                <div
                  role="tablist"
                  aria-label="Sample musical traditions"
                  className="flex flex-wrap gap-x-5 gap-y-2"
                >
                  {REPERTOIRE_PREVIEW.map((rep, idx) => {
                    const active = idx === selectedRepertoireIdx;
                    return (
                      <button
                        key={rep.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        data-testid={`tour-chapter-0${idx + 1}`}
                        onClick={() => setSelectedRepertoireIdx(idx)}
                        className={`pb-1 text-xs font-medium transition-colors ${
                          active
                            ? "border-b border-[#141416] text-[#141416]"
                            : "text-[#71717a] hover:text-[#141416]"
                        }`}
                      >
                        {rep.name}
                      </button>
                    );
                  })}
                </div>

                <div
                  key={activeRepertoire.id}
                  data-testid="tour-active-panel"
                  className="tab-crossfade mt-4"
                >
                  <p className="font-mono-tabular text-[11px] text-[#71717a]">
                    {activeRepertoire.ensemble}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-[#3f3f46]">
                    {activeRepertoire.character}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Spread 2: The Dramatic Stage — Spoken & Sung Voices */}
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-16">
            <div className="order-2 lg:order-1 lg:col-span-5">
              <p className="text-xs font-medium tracking-wide text-[#6b6b73]">
                Theatrical Voices &amp; Libretto
              </p>
              <h2
                className="mt-2.5 font-display text-3xl font-normal leading-[1.1] tracking-tight text-[#141416] sm:text-4xl"
                style={{ textWrap: "balance" }}
              >
                Every Role Heard Aloud—Spoken or Sung in Six Languages
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#52525b] sm:text-[15px]">
                Characters never remain trapped on the page. Up to sixteen
                distinct dramatic voices speak your dialogue in measure-locked
                alignment with the orchestra while stage directions quietly
                shape musical color—or step directly into sung vocal librettos
                in English, Dutch, German, French, Italian, and Spanish.
              </p>

              <div className="mt-7 grid grid-cols-2 gap-6 border-t border-[#e5e5e8] pt-5">
                <div>
                  <div className="font-display text-2xl font-normal text-[#141416]">
                    16 Voices
                  </div>
                  <p className="mt-1 text-xs text-[#71717a]">
                    Individual vocal registers and character timbres per play
                  </p>
                </div>
                <div>
                  <div className="font-display text-2xl font-normal text-[#141416]">
                    6 Languages
                  </div>
                  <p className="mt-1 text-xs text-[#71717a]">
                    English, Dutch, German, French, Italian, and Spanish
                  </p>
                </div>
              </div>
            </div>

            <div className="order-1 lg:order-2 lg:col-span-7">
              <div className="folio-frame rounded-none bg-[#0f1012]">
                <Image
                  src={venueDramaticStage}
                  alt="Black-box theater stage illuminated by an angled spotlight beam across an open linen-bound play script and brushed-silver condenser microphone"
                  className="folio-drift aspect-[16/10] w-full object-cover"
                />
              </div>
              <p className="mt-3 text-xs text-[#71717a]">
                The Dramatic Stage — Spoken table reads and multilingual sung
                staging
              </p>
            </div>
          </div>

          {/* Spread 3: The Conservatory Library & Archival Preservation */}
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-7">
              <div className="folio-frame rounded-none bg-[#f2f1ee]">
                <Image
                  src={venueConservatoryLibrary}
                  alt="Double-height European conservatory music library with limestone arches, smoked oak bookshelves, and an open orchestral conductor score on a travertine table"
                  className="folio-drift aspect-[16/10] w-full object-cover"
                />
              </div>
              <p className="mt-3 text-xs text-[#71717a]">
                The Conservatory Archive — Print-ready scores and private
                cross-device preservation
              </p>
            </div>

            <div className="lg:col-span-5">
              <p className="text-xs font-medium tracking-wide text-[#6b6b73]">
                Engraving &amp; Stewardship
              </p>
              <h2
                className="mt-2.5 font-display text-3xl font-normal leading-[1.1] tracking-tight text-[#141416] sm:text-4xl"
                style={{ textWrap: "balance" }}
              >
                Archival Conductor Scores &amp; Permanent Preservation
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#52525b] sm:text-[15px]">
                Export crisp, multi-stave conductor scores ready for the podium,
                examine emotional turning points inside the Observatory, and
                return at any time to find every script, ensemble casting, and
                named rehearsal edition preserved privately under your Google
                account.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-6 border-t border-[#e5e5e8] pt-5">
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void handleGoogleStart()}
                  className="link-archival inline-flex items-center gap-1.5 text-sm font-medium text-[#141416]"
                >
                  <span>
                    {user
                      ? "Return to Your Studio"
                      : "Claim Your Complimentary Desk"}
                  </span>
                  <ArrowRight className="arrow-glide h-3.5 w-3.5" />
                </button>

                <Link
                  href="/wiki"
                  className="link-archival inline-flex items-center gap-1.5 text-sm font-medium text-[#52525b] hover:text-[#141416]"
                >
                  <span>Public Reference Archive</span>
                  <ArrowRight className="arrow-glide h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          BAND 4.5: MCKENNEY–LACAN THEORY & APPLIED CALCULUS EXPLAINERS
          ===================================================================== */}
      <McKenneyLacanExplainer />

      {/* =====================================================================
          BAND 5: PROGRAMME NOTES ON SOFT LIMESTONE (VELVET ACCORDIONS)
          ===================================================================== */}
      <section
        aria-labelledby="programme-notes-heading"
        className="w-full border-t border-[#e5e4df] bg-[#f4f3ef] py-20 text-[#141416] sm:py-24 lg:py-28"
      >
        <div className="mx-auto max-w-[1320px] px-6 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="text-xs font-medium tracking-wide text-[#6b6b73]">
                Programme Notes
              </p>
              <h2
                id="programme-notes-heading"
                className="mt-2 font-display text-3xl font-normal leading-[1.12] tracking-tight text-[#141416] sm:text-4xl"
              >
                Scholarship in Service of Performance
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#52525b]">
                Transparent musical theory and dramatic craft—open for every
                visitor to inspect freely in our public reference library.
              </p>
              <div className="mt-6">
                <Link
                  href="/wiki"
                  className="link-archival inline-flex items-center gap-1.5 text-sm font-medium text-[#141416]"
                >
                  <span>Open the Reference Archive</span>
                  <ArrowRight className="arrow-glide h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-8">
              <div
                data-testid="monograph-accordion"
                className="border-t border-[#dcdbd4]"
              >
                {PROGRAMME_NOTES.map((note) => (
                  <VelvetDisclosureItem
                    key={note.id}
                    testId={`monograph-toggle-${note.id}`}
                    tone="light"
                    index={note.index}
                    title={note.title}
                    subtitle={note.subtitle}
                    open={openNoteId === note.id}
                    onToggle={() =>
                      setOpenNoteId((prev) => (prev === note.id ? "" : note.id))
                    }
                  >
                    <p className="text-[#3f3f46]">{note.body}</p>
                    <div className="mt-3.5">
                      <Link
                        href={note.href}
                        className="link-archival inline-flex items-center gap-1.5 text-xs font-medium text-[#141416]"
                      >
                        <span>{note.linkLabel}</span>
                        <ArrowRight className="arrow-glide h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </VelvetDisclosureItem>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          BAND 6: QUIET CLOSING INVITATION ON DEEP OBSIDIAN
          ===================================================================== */}
      <section className="w-full bg-[#0c0d10] py-24 text-[#f8f7f4] sm:py-28">
        <div className="mx-auto max-w-[1320px] px-6 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2
                className="font-display text-4xl font-normal leading-[1.05] tracking-tight text-[#f8f7f4] sm:text-5xl lg:text-6xl"
                style={{ textWrap: "balance" }}
              >
                The House Is Open.
              </h2>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#b4b4bc]">
                Sign in free with your Google account to enter the Conservatory
                Studio, hear seventeen musical traditions perform your script,
                and keep every work preserved in your private archive.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 lg:col-span-5 lg:justify-end">
              {authReady && user ? (
                <Link
                  href="/studio"
                  className="btn-sheen group inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap bg-[#f8f7f4] px-7 py-4 text-sm font-semibold text-[#0c0d10] hover:bg-white"
                >
                  <span>Enter Conservatory Studio</span>
                  <ArrowRight className="arrow-glide h-4 w-4" />
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void handleGoogleStart()}
                  className="btn-sheen group inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap bg-[#f8f7f4] px-7 py-4 text-sm font-semibold text-[#0c0d10] hover:bg-white disabled:opacity-60"
                >
                  <GoogleBadgeIcon className="h-4 w-4 shrink-0" />
                  <span>
                    {signingIn
                      ? "Opening Google Sign-In…"
                      : "Sign in Free with Google"}
                  </span>
                  <ArrowRight className="arrow-glide h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
