'use client';

import Link from 'next/link';
import { ArrowLeft, Book, Search, Tag, Brain, Music, Cpu, Layers, Database, Zap } from 'lucide-react';
import { useState } from 'react';

/**
 * System Glossary & Vocabulary - EXHAUSTIVE EDITION
 * 
 * Comprehensive definitions spanning all domains:
 * - Psychoanalytic Theory (Lacan, Freud)
 * - Psychometric Models (DISC, OCEAN, Dark Triad)
 * - Music Theory (Modes, Leitmotifs, Counterpoint)
 * - Machine Learning (Diffusion, Transformers, LoRA)
 * - Physics (Hamiltonian, Entropy, Phase Space)
 * - Implementation (API, Docker, TypeScript)
 * 
 * Updated: 2026-02-05 06:50 NZDT
 * Version: 3.0.0
 */

interface TermData {
    term: string;
    definition: string;
    category: string;
    tags: string[];
    relatedTerms?: string[];
    citation?: string;
}

const CATEGORIES = {
    PSYCHOLOGY: { name: 'Psychology', icon: Brain, color: 'purple' },
    MUSIC: { name: 'Music Theory', icon: Music, color: 'amber' },
    AI: { name: 'AI/ML', icon: Cpu, color: 'emerald' },
    PHYSICS: { name: 'Physics/Math', icon: Zap, color: 'blue' },
    ARCHITECTURE: { name: 'Architecture', icon: Layers, color: 'cyan' },
    DATA: { name: 'Data/DevOps', icon: Database, color: 'pink' },
};

const GLOSSARY_TERMS: TermData[] = [
    // ============ PSYCHOANALYTIC THEORY ============
    {
        term: 'RSI (Real, Symbolic, Imaginary)',
        definition: "Jacques Lacan's tripartite model of the psyche. The Real represents unprocessable trauma and raw experience (chaos/noise). The Symbolic represents language, law, and social structure (structure/melody). The Imaginary represents the ego's self-image and fantasy (harmony/coherence). In MPN, represented as a normalized 3D vector where r + s + i = 1.",
        category: 'PSYCHOLOGY',
        tags: ['Lacan', 'Core'],
        relatedTerms: ['Borromean Knot', 'Object petit a'],
        citation: 'Lacan, J. (1966). Écrits. Paris: Seuil.',
    },
    {
        term: 'Object petit a (objet a)',
        definition: "The 'unattainable object of desire' in Lacanian theory—not what is desired but rather the cause of desire itself. In MPN, modeled as divergence between internal model and external reality (prediction error), or musically as a perpetually delayed cadence that drives compositional tension.",
        category: 'PSYCHOLOGY',
        tags: ['Lacan', 'Theory'],
        relatedTerms: ['RSI', 'Variational Free Energy'],
        citation: 'Lacan, J. (1964). The Four Fundamental Concepts of Psychoanalysis.',
    },
    {
        term: 'Barred Subject ($)',
        definition: "In Lacanian theory, the divided subject divided by language and the symbolic order. Represented as $ in psychoanalytic notation. The subject is 'barred' (crossed through) because it can never achieve complete self-identity; it is always split between conscious and unconscious registers. In MPN, models the fundamental gap between intention and expression.",
        category: 'PSYCHOLOGY',
        tags: ['Lacan', 'Theory'],
        relatedTerms: ['RSI', 'Master Signifier'],
    },
    {
        term: 'Borromean Knot',
        definition: "Lacan's topological representation of RSI as three interlocking rings where removal of any single ring separates all three. This emphasizes the irreducible interdependence of the psychic registers. Used in MPN to validate that psychometric states maintain proper RSI balance.",
        category: 'PSYCHOLOGY',
        tags: ['Lacan', 'Topology'],
        relatedTerms: ['RSI'],
    },
    {
        term: 'The Big Other (Autre)',
        definition: "The Lacanian symbolic order itself—language, law, culture—as the locus from which signification is validated. In theatrical contexts, the audience collectively instantiates the Big Other: the performer's actions are validated through audience reception.",
        category: 'PSYCHOLOGY',
        tags: ['Lacan', 'Theory'],
        relatedTerms: ['RSI', 'Gaze'],
    },
    {
        term: 'Four Discourses',
        definition: "Lacan's structural analysis of four fundamental discourse types: Master (imperious command), University (systematizing knowledge), Hysteric (questioning authority), and Analyst (enabling subject's own speech). Each discourse has a specific agent-truth-other-surplus structure. In MPN, character types map to dominant discourse modalities.",
        category: 'PSYCHOLOGY',
        tags: ['Lacan', 'Structure'],
        relatedTerms: ['Master Signifier', 'Barred Subject'],
    },
    {
        term: 'The Gaze (le regard)',
        definition: "Lacan's concept that vision is inverted: the world looks at us before we perceive ourselves as looking. In MPN, the audience's gaze functions as a measurement operator that 'collapses' performative superposition into specific musical realization.",
        category: 'PSYCHOLOGY',
        tags: ['Lacan', 'Observer Effect'],
        relatedTerms: ['Big Other', 'Quantum Observer'],
    },
    {
        term: 'Jouissance',
        definition: "Lacanian surplus enjoyment that exceeds the pleasure principle; the paradoxical satisfaction derived from pain or transgression. Cannot be directly named in language. In MPN, maps to discordant harmonic passages and moments of transgressive beauty—the 'something more' that makes music haunt the listener.",
        category: 'PSYCHOLOGY',
        tags: ['Lacan', 'Affect'],
        relatedTerms: ['Object petit a', 'Pleasure Principle'],
    },
    {
        term: 'Master Signifier (S₁)',
        definition: "The anchoring term in Lacanian semiotics that confers meaning on all other signifiers through its privileged position. Cannot be defined within the symbolic order; it is the point around which all other meanings organize. In MPN, represents the core identity marker for each character.",
        category: 'PSYCHOLOGY',
        tags: ['Lacan', 'Semiotics'],
        relatedTerms: ['Barred Subject', 'Four Discourses'],
    },
    {
        term: 'Scansion',
        definition: "In Lacanian psychoanalysis, the variable-length analytic intervention that 'cuts' discourse at logical points rather than temporal ones. Creates new meaning by restructuring utterance boundaries. In MPN, used metaphorically for the segmentation of leitmotifs at emotional turning points.",
        category: 'PSYCHOLOGY',
        tags: ['Lacan', 'Technique'],
        relatedTerms: ['Master Signifier', 'Symbolic Order'],
    },
    {
        term: 'Topology',
        definition: "Non-metric geometry studying properties invariant under continuous deformation. Lacan employed topological concepts (knots, surfaces, graphs) to represent psychic structure independent of imaginary visualization. In MPN, topology provides the mathematical framework for RSI relationships and phase space analysis.",
        category: 'PSYCHOLOGY',
        tags: ['Lacan', 'Mathematics'],
        relatedTerms: ['Borromean Knot', 'Phase Space'],
    },
    // ============ PSYCHOMETRIC MODELS ============
    {
        term: 'DISC Model',
        definition: "A 4-dimensional personality assessment framework measuring Dominance (assertiveness, control-seeking), Influence (sociability, enthusiasm), Steadiness (patience, consistency), and Compliance (accuracy, rule-following). In MPN, mapped to timbre selection and rhythmic density.",
        category: 'PSYCHOLOGY',
        tags: ['Psychometrics', 'Personality'],
        relatedTerms: ['OCEAN', 'Dark Triad'],
        citation: 'Marston, W. M. (1928). Emotions of Normal People.',
    },
    {
        term: 'OCEAN / Big Five',
        definition: "The five-factor model of personality: Openness (curiosity, creativity), Conscientiousness (organization, dependability), Extraversion (sociability, energy), Agreeableness (cooperation, trust), Neuroticism (emotional instability, anxiety). Cross-mapped with DISC in the MPN unified psychometric vector.",
        category: 'PSYCHOLOGY',
        tags: ['Psychometrics', 'Personality'],
        relatedTerms: ['DISC', 'Dark Triad'],
        citation: 'Costa, P. T., & McCrae, R. R. (1992). NEO-PI-R Professional Manual.',
    },
    {
        term: 'Cybernetic Big Five (CB5T)',
        definition: "A reconceptualization of the Big Five personality model as entropy management systems. Treats personality traits as feedback mechanisms regulating psychological entropy and prediction error. Stability (low entropy tolerance) vs Plasticity (high entropy tolerance) form core axes. Integrates cybernetic and systems perspectives with traditional psychometrics.",
        category: 'PSYCHOLOGY',
        tags: ['Psychometrics', 'McKenney-Lacan'],
        relatedTerms: ['OCEAN', 'Entropy', 'Stability/Plasticity'],
    },
    {
        term: 'Dark Triad',
        definition: "Three socially aversive personality traits: Narcissism (grandiosity, entitlement), Machiavellianism (manipulation, cynicism), and Psychopathy (impulsivity, callousness). In MPN, high Dark Triad scores trigger minor modes, dissonance, and unstable harmonic progressions.",
        category: 'PSYCHOLOGY',
        tags: ['Psychometrics', 'Personality'],
        relatedTerms: ['DISC', 'OCEAN'],
        citation: 'Paulhus, D. L., & Williams, K. M. (2002). The Dark Triad of personality.',
    },
    {
        term: 'Trauma Score',
        definition: "A normalized value [0,1] representing unresolved psychological trauma. High trauma (>0.6) triggers modal darkening (Aeolian/Phrygian), theme fragmentation, and increased orchestral density. Low trauma corresponds to stable, consonant musical output.",
        category: 'PSYCHOLOGY',
        tags: ['McKenney-Lacan', 'Core'],
        relatedTerms: ['Entropy', 'Fragmentation'],
    },
    {
        term: 'Entropy (Psychological)',
        definition: "A normalized value [0,1] representing psychological disorder, unpredictability, and chaos. High entropy triggers rhythmic irregularity, mode mixture, and thematic dissolution. Correlates with Lyapunov exponents in phase space analysis.",
        category: 'PSYCHOLOGY',
        tags: ['McKenney-Lacan', 'Core'],
        relatedTerms: ['Trauma', 'Lyapunov Exponent'],
    },
    {
        term: 'Stability/Plasticity',
        definition: "In Cybernetic Big Five Theory, the two orthogonal trait dimensions managing psychological entropy. Stability (rigidity, resistance to change) vs Plasticity (flexibility, openness to novel states). Together determine how individuals respond to prediction error and environmental change. Fundamental to understanding personality as a dynamical system.",
        category: 'PSYCHOLOGY',
        tags: ['Psychometrics', 'McKenney-Lacan'],
        relatedTerms: ['Cybernetic Big Five', 'Entropy'],
    },
    // ============ MUSIC THEORY ============
    {
        term: 'Leitmotif (Leitmotiv)',
        definition: "A short, distinctive musical phrase associated with a character, object, idea, or psychological state. Originates from Wagner's operas. In MPN, each character receives a procedurally generated leitmotif that transforms according to their psychometric state.",
        category: 'MUSIC',
        tags: ['Composition', 'Core'],
        relatedTerms: ['Thematic Transformation', 'Wagner'],
        citation: 'Wagner, R. (1848–1874). Der Ring des Nibelungen.',
    },
    {
        term: 'Modal Transformation',
        definition: "The technique of shifting a theme between Greek modes (Ionian, Dorian, Phrygian, Lydian, Mixolydian, Aeolian, Locrian) to alter its emotional character. In MPN, modal selection is deterministically mapped from the RSI register balance.",
        category: 'MUSIC',
        tags: ['Composition', 'Theory'],
        relatedTerms: ['Leitmotif', 'RSI'],
    },
    {
        term: 'Lydian Mode',
        definition: "Major scale with raised 4th (♯4). Creates a 'floating', ethereal, magical quality due to the tritone above the tonic. Used by John Williams for magical/wonder states (e.g., 'Hedwig's Theme'). In MPN, triggered by Symbolic-dominant RSI states.",
        category: 'MUSIC',
        tags: ['Modes', 'Williams'],
        relatedTerms: ['Phrygian Mode', 'Modal Transformation'],
    },
    {
        term: 'Phrygian Mode',
        definition: "Minor scale with lowered 2nd (♭2). Creates tension, anxiety, and exotic character. Used by Williams for threatening/anxious states. In MPN, triggered by Imaginary-dominant RSI states with high trauma.",
        category: 'MUSIC',
        tags: ['Modes', 'Williams'],
        relatedTerms: ['Lydian Mode', 'Modal Transformation'],
    },
    {
        term: 'Thematic Fragmentation',
        definition: "Howard Shore's technique of progressively truncating a complete melody to reflect narrative dissolution. The Fellowship Theme in LOTR fragments from 8-bar statement to single intervals as characters separate. In MPN, fragmentation level = (entropy × 0.6) + (trauma × 0.4).",
        category: 'MUSIC',
        tags: ['Composition', 'Shore'],
        relatedTerms: ['Leitmotif', 'Entropy'],
        citation: 'Adams, D. (2010). The Music of the Lord of the Rings Films.',
    },
    {
        term: 'Orchestration Density',
        definition: "The number and combination of instruments used in a passage. In MPN, density scales with intensity: SOLO → CHAMBER → SECTION → FULL_ORCHESTRA → TUTTI_FORTISSIMO. Calculated as (trauma × 0.7) + (entropy × 0.3).",
        category: 'MUSIC',
        tags: ['Orchestration', 'Core'],
        relatedTerms: ['Trauma', 'Intensity'],
    },
    {
        term: 'Counterpoint',
        definition: "The art of combining multiple independent melodic lines. In MPN's multi-actor scenarios, each character's leitmotif must be layered contrapuntally using voice-leading rules to prevent cacophony.",
        category: 'MUSIC',
        tags: ['Theory', 'Composition'],
        relatedTerms: ['Voice Leading', 'Multi-Actor'],
    },
    {
        term: 'Tonnetz (Neo-Riemannian)',
        definition: "A two-dimensional lattice representing tonal space with axes for major thirds and perfect fifths. Enables analysis of harmonic transformations (P, L, R operations) independently of traditional functional harmony. Used in MPN for smooth harmonic transitions.",
        category: 'MUSIC',
        tags: ['Theory', 'Harmony'],
        citation: 'Cohn, R. (1998). Introduction to Neo-Riemannian Theory.',
    },
    {
        term: 'General MIDI (GM)',
        definition: "A standardized specification defining 128 instrument sounds organized into families. MPN implements all 128 GM instruments with psychometric mappings, ensuring consistent playback across synthesizers and hardware.",
        category: 'MUSIC',
        tags: ['Standard', 'Implementation'],
        relatedTerms: ['MIDI', 'Instrument Mapping'],
    },
    // ============ AI/ML TERMS ============
    {
        term: 'ACE-Step',
        definition: "The primary music generation AI used in MPN v3. A hybrid Language Model + Diffusion Transformer architecture that generates 48kHz stereo audio up to 10 minutes long. Features 27× real-time factor on A100, native LoRA support, and Apple Silicon (MPS) compatibility. Apache 2.0 licensed.",
        category: 'AI',
        tags: ['Model', 'Core', 'Production'],
        relatedTerms: ['Diffusion Transformer', 'LoRA'],
        citation: 'ACE-Step (2026). ArXiv:2602.00744.',
    },
    {
        term: 'Diffusion Model',
        definition: "A generative AI approach that learns to reverse a gradual noising process. Starting from Gaussian noise, the model iteratively denoises to produce coherent output. ACE-Step uses diffusion for audio generation with flow-matching optimization.",
        category: 'AI',
        tags: ['ML', 'Generative'],
        relatedTerms: ['ACE-Step', 'Latent Space'],
    },
    {
        term: 'LoRA (Low-Rank Adaptation)',
        definition: "A parameter-efficient fine-tuning technique that trains small adapter matrices instead of the full model. ACE-Step supports native LoRA for custom style training from just a few songs. Used in MPN for period-specific or composer-specific models.",
        category: 'AI',
        tags: ['Training', 'Fine-tuning'],
        relatedTerms: ['ACE-Step', 'Transfer Learning'],
        citation: 'Hu, E. J., et al. (2021). LoRA: Low-Rank Adaptation.',
    },
    {
        term: 'MPS (Metal Performance Shaders)',
        definition: "Apple's GPU acceleration framework for macOS/iOS. Enables neural network inference on Apple Silicon (M1/M2/M3/M4) without NVIDIA CUDA. ACE-Step achieves 2.27× real-time factor on M2 Max via MPS.",
        category: 'AI',
        tags: ['Hardware', 'Apple'],
        relatedTerms: ['ACE-Step', 'CUDA'],
    },
    {
        term: 'Real-Time Factor (RTF)',
        definition: "The ratio of audio duration generated to compute time required. RTF of 2× means generating 2 seconds of audio per 1 second of compute. ACE-Step achieves 27× RTF on A100, meaning 1 minute of audio in 2.2 seconds.",
        category: 'AI',
        tags: ['Performance', 'Metric'],
        relatedTerms: ['ACE-Step', 'Inference'],
    },
    {
        term: 'AudioLDM',
        definition: "[LEGACY] Latent Diffusion Model for audio generation. Was used in MPN v2 for MPS compatibility. Replaced by ACE-Step in v3 for superior speed, controllability, and 10-minute generation capability.",
        category: 'AI',
        tags: ['Model', 'Legacy'],
        relatedTerms: ['ACE-Step', 'Diffusion Model'],
    },
    {
        term: 'MusicGen',
        definition: "[LEGACY] Meta's autoregressive music generation model. Was evaluated for MPN but deprecated due to xformers dependency conflicts on Apple Silicon and limited duration (30s max). Replaced by ACE-Step.",
        category: 'AI',
        tags: ['Model', 'Legacy'],
        relatedTerms: ['ACE-Step', 'AudioLDM'],
    },
    {
        term: 'Transformer Architecture',
        definition: "Neural network architecture using self-attention mechanisms. ACE-Step uses a Linear Transformer variant for efficient long-sequence modeling with 1920× audio compression ratio.",
        category: 'AI',
        tags: ['Architecture', 'ML'],
        relatedTerms: ['ACE-Step', 'Attention'],
        citation: 'Vaswani, A., et al. (2017). Attention Is All You Need.',
    },
    {
        term: 'CLAP (Contrastive Language-Audio Pretraining)',
        definition: "A joint embedding model mapping text and audio to a shared latent space. Used for text-to-audio conditioning in diffusion models. ACE-Step uses an enhanced CLAP variant with music-specific training.",
        category: 'AI',
        tags: ['Embedding', 'Conditioning'],
        relatedTerms: ['ACE-Step', 'Latent Space'],
    },
    {
        term: 'Gated Graph Neural Network (gGNN)',
        definition: "A Graph Neural Network variant with gating mechanisms controlling information flow during message passing. Gates (learned as neural networks) selectively allow or suppress updates to node representations. More expressive than vanilla GNNs for capturing selective attention over neighbor nodes.",
        category: 'AI',
        tags: ['Architecture', 'Graph'],
        relatedTerms: ['L-gGNN', 'Message Passing'],
    },
    {
        term: 'L-gGNN (Lacanian Gated Graph Neural Network)',
        definition: "A novel GNN architecture integrating Lacanian theory into graph neural computation. Uses Master Signifier (S₁) as anchor gates; Object petit a as the divergence between predicted and actual message content. In MPN, applied to character relationship graphs for psychodynamic state propagation.",
        category: 'AI',
        tags: ['Architecture', 'McKenney-Lacan'],
        relatedTerms: ['Gated Graph Neural Network', 'Master Signifier', 'Object petit a'],
    },
    {
        term: 'Message Passing',
        definition: "In Graph Neural Networks, the fundamental mechanism where nodes exchange learned representations with neighbors, updating their own states based on aggregated neighbor information. Enables GNNs to capture graph structure implicitly. In L-gGNN, messages carry both semantic and emotional (objet a) content.",
        category: 'AI',
        tags: ['Graph', 'Architecture'],
        relatedTerms: ['Gated Graph Neural Network', 'L-gGNN'],
    },
    {
        term: 'Reset Gate',
        definition: "In Recurrent Neural Networks (RNN, GRU), a learned gate controlling how much of the previous hidden state to retain vs discard. Reset gate = 1 means preserve history; Reset gate = 0 means ignore history completely. Critical for RNNs learning which information to 'remember' across timesteps.",
        category: 'AI',
        tags: ['RNN', 'Architecture'],
        relatedTerms: ['Update Gate', 'Gating'],
    },
    {
        term: 'Update Gate',
        definition: "In Recurrent Neural Networks (RNN, GRU), a learned gate controlling how much of the new candidate hidden state to blend with the old state. Works complementarily with the reset gate to balance stability (preserve old state) vs plasticity (accept new information). Foundation of GRU and LSTM architectures.",
        category: 'AI',
        tags: ['RNN', 'Architecture'],
        relatedTerms: ['Reset Gate', 'Gating'],
    },
    {
        term: 'Semantic Transduction',
        definition: "The process of converting quantitative psychometric values (e.g., Trauma = 0.8) into qualitative semantic instructions (e.g., 'Melancholic'). This bridges numerical profiles and natural language prompts for AI models.",
        category: 'AI',
        tags: ['Architecture', 'Theory'],
        relatedTerms: ['Prompt Engineering', 'McKenney-Lacan'],
    },
    // ============ PHYSICS/MATH ============
    {
        term: 'Hamiltonian Mechanics',
        definition: "A reformulation of classical mechanics using phase space (position + momentum). In MPN, psychometric states are represented as phase space trajectories, with the Hamiltonian H = T(kinetic) + V(potential) governing evolution. Enables stability analysis and conserved quantity identification.",
        category: 'PHYSICS',
        tags: ['Dynamics', 'Core'],
        relatedTerms: ['Phase Space', 'Lyapunov Exponent'],
    },
    {
        term: 'Phase Space',
        definition: "A 2n-dimensional space where each point represents both position (psychometric values) and momentum (rates of change). Trajectories in phase space model psychological evolution over time. Visualized as 3D attractors in MPN's UI.",
        category: 'PHYSICS',
        tags: ['Dynamics', 'Visualization'],
        relatedTerms: ['Hamiltonian', 'Lorenz Attractor'],
    },
    {
        term: 'Lyapunov Exponent',
        definition: "A measure of trajectory divergence in phase space. Positive λ indicates chaos (sensitive dependence on initial conditions); negative λ indicates stability. In MPN, λ > 0 triggers mode instability and fragmentation.",
        category: 'PHYSICS',
        tags: ['Chaos', 'Stability'],
        relatedTerms: ['Entropy', 'Phase Space'],
    },
    {
        term: 'Ising Model',
        definition: "Originally developed for magnetic spin systems, adapted to psychological phase transitions. Binary actor states (cooperative/adversarial) interact via coupling strength J. Phase transition at critical temperature Tc models collective mood shifts.",
        category: 'PHYSICS',
        tags: ['Network', 'Phase Transition'],
        relatedTerms: ['Granovetter Threshold', 'Multi-Actor'],
    },
    {
        term: 'Bifurcation',
        definition: "A qualitative change in the behavior of a dynamical system as a parameter crosses a critical threshold. Types include saddle-node (equilibria annihilate), pitchfork (stability exchange), and Hopf (fixed point → periodic orbit). In MPN psychometrics, bifurcations model sudden transitions between psychological states (e.g., reconciliation → conflict).",
        category: 'PHYSICS',
        tags: ['Dynamics', 'Chaos'],
        relatedTerms: ['Cusp Catastrophe', 'Phase Portrait'],
    },
    {
        term: 'Catastrophe Theory',
        definition: "Mathematical theory of discontinuous changes in systems with smooth parameters. Explains how small parameter variations can produce sudden, discontinuous changes in state. René Thom's foundational work shows there are exactly seven elementary catastrophes. In MPN, models dramatic psychological ruptures.",
        category: 'PHYSICS',
        tags: ['Mathematics', 'Dynamics'],
        relatedTerms: ['Cusp Catastrophe', 'Bifurcation'],
        citation: 'Thom, R. (1975). Structural Stability and Morphogenesis.',
    },
    {
        term: 'Cusp Catastrophe',
        definition: "The simplest non-trivial catastrophe with two control parameters and one behavior variable. Creates a characteristic cusp-shaped bifurcation surface where the system exhibits hysteresis. In MPN, used to model psychological state transitions with memory effects (different recovery paths depending on approach direction).",
        category: 'PHYSICS',
        tags: ['Catastrophe', 'Dynamics'],
        relatedTerms: ['Catastrophe Theory', 'Phase Portrait'],
    },
    {
        term: 'Granovetter Threshold',
        definition: "An influence propagation model where Actor i activates when the fraction of activated neighbors exceeds threshold θi. In MPN, leitmotif activation propagates through the character relationship graph based on these thresholds.",
        category: 'PHYSICS',
        tags: ['Network', 'Cascade'],
        relatedTerms: ['Ising Model', 'Multi-Actor'],
        citation: 'Granovetter, M. (1978). Threshold Models of Collective Behavior.',
    },
    {
        term: 'Nullcline',
        definition: "In a dynamical system, the curve(s) where a particular variable's derivative equals zero. For a 2D system, the x-nullcline and y-nullcline intersect at equilibrium points. Visualizing nullclines reveals the system's long-term behavior without solving equations. Used in MPN for analyzing psychological state stability.",
        category: 'PHYSICS',
        tags: ['Dynamics', 'Analysis'],
        relatedTerms: ['Phase Portrait', 'Attractor'],
    },
    {
        term: 'Phase Portrait',
        definition: "Graphical representation of a dynamical system's behavior in phase space showing trajectories, equilibria, limit cycles, and separatrices. Each trajectory represents a unique initial condition's evolution. In MPN, psychological states are visualized as 3D phase portraits in the RSI or DISC spaces.",
        category: 'PHYSICS',
        tags: ['Visualization', 'Dynamics'],
        relatedTerms: ['Phase Space', 'Attractor', 'Bifurcation'],
    },
    {
        term: 'Attractor',
        definition: "A set of states toward which a dynamical system evolves from nearby initial conditions. Types include fixed points (equilibrium), limit cycles (periodic orbits), and strange attractors (chaotic). In MPN, psychological attractors represent stable personality configurations that the person gravitates toward.",
        category: 'PHYSICS',
        tags: ['Dynamics', 'Stability'],
        relatedTerms: ['Phase Space', 'Lyapunov Exponent'],
    },
    {
        term: 'Free Energy Principle (FEP)',
        definition: "Karl Friston's theory that self-organizing systems minimize variational free energy—the divergence between internal model predictions and sensory observations. High free energy → dissonance; Low free energy → resolution. Connects to objet a as sustained prediction error.",
        category: 'PHYSICS',
        tags: ['Theory', 'Computational'],
        relatedTerms: ['Object petit a', 'Variational Inference'],
        citation: 'Friston, K. (2010). The free-energy principle.',
    },
    {
        term: 'Symplectic Integration',
        definition: "Numerical integration methods that preserve the phase space structure of Hamiltonian systems, maintaining energy conservation over long timescales. Used in MPN for frame-to-frame psychological state evolution.",
        category: 'PHYSICS',
        tags: ['Numerical', 'Implementation'],
        relatedTerms: ['Hamiltonian', 'Phase Space'],
    },
    // ============ ARCHITECTURE/IMPLEMENTATION ============
    {
        term: 'McKenney-Lacan Calculus',
        definition: "The unified mathematical framework synthesizing Lacanian psychoanalysis with psychometric models and Hamiltonian mechanics. Maps a 17-24 dimensional psychometric vector to musical parameters via deterministic transformation functions. Core theoretical contribution of MPN.",
        category: 'ARCHITECTURE',
        tags: ['Core', 'Theory'],
        relatedTerms: ['RSI', 'DISC', 'Hamiltonian'],
    },
    {
        term: 'Processing Wizard',
        definition: "MPN's 4-step UI workflow: (1) Play/Script Upload, (2) Character Analysis, (3) Psychometric Assignment, (4) Music Generation. Guides users from script input to orchestral output with real-time preview.",
        category: 'ARCHITECTURE',
        tags: ['UI', 'Workflow'],
        relatedTerms: ['Script Input', 'SSF'],
    },
    {
        term: 'SSF (Standardized Script Format)',
        definition: "MPN's JSON schema for ingesting play scripts. Captures characters, scenes, stage directions, and dialogue with optional psychometric annotations. Served via /api/analyze-script endpoint.",
        category: 'ARCHITECTURE',
        tags: ['Format', 'Input'],
        relatedTerms: ['Processing Wizard', 'Script Input'],
    },
    {
        term: 'Psychoscore API',
        definition: "The Python FastAPI service providing psychometric-to-music transformation. Endpoints include /generate-from-psychometrics (main generation), /health (status), /model-info (configuration). Runs in Docker container on port 8000.",
        category: 'ARCHITECTURE',
        tags: ['API', 'Backend'],
        relatedTerms: ['ACE-Step', 'Docker'],
    },
    {
        term: 'Tone.js',
        definition: "Browser-based audio synthesis library using Web Audio API. Provides zero-latency playback of MIDI sequences in the Processing Wizard. Implements 12 instrument configurations with sample loading and synth fallbacks.",
        category: 'ARCHITECTURE',
        tags: ['Audio', 'Frontend'],
        relatedTerms: ['Web Audio', 'MIDI'],
    },
    {
        term: 'VexFlow',
        definition: "Browser-based music notation rendering library. Displays generated scores in standard Western notation. Integrated with the Processing Wizard for real-time score visualization.",
        category: 'ARCHITECTURE',
        tags: ['Notation', 'Frontend'],
        relatedTerms: ['Score Rendering', 'MIDI'],
    },
    // ============ DATA/DEVOPS ============
    {
        term: 'Docker Container',
        definition: "Lightweight, isolated runtime environment. MPN uses Docker Compose with services: mpn-app (Next.js, port 3001), mpn-postgres (PostgreSQL + pgvector, port 5433), ace-step (FastAPI + ACE-Step, port 8000).",
        category: 'DATA',
        tags: ['DevOps', 'Deployment'],
        relatedTerms: ['Docker Compose', 'Kubernetes'],
    },
    {
        term: 'pgvector',
        definition: "PostgreSQL extension enabling vector similarity search. Used in MPN for semantic search over script embeddings, character similarity, and theme retrieval.",
        category: 'DATA',
        tags: ['Database', 'Vector'],
        relatedTerms: ['PostgreSQL', 'Embeddings'],
    },
    {
        term: 'JSONB',
        definition: "PostgreSQL's binary JSON storage format. MPN stores complex nested psychometric profiles as JSONB columns with GIN indexing for efficient nested key queries.",
        category: 'DATA',
        tags: ['Database', 'Storage'],
        relatedTerms: ['PostgreSQL', 'Schema'],
    },
    {
        term: 'OctupleMIDI',
        definition: "MPN's MIDI tokenization strategy interleaving Bar, Position, Pitch, Duration, Velocity, TimeSignature, Tempo, and Chord tokens. Enables transformers to learn complex musical dependencies more effectively.",
        category: 'DATA',
        tags: ['Tokenization', 'MIDI'],
        relatedTerms: ['MIDI', 'Transformer'],
    },
];

function Term({ data }: { data: TermData }) {
    const category = CATEGORIES[data.category as keyof typeof CATEGORIES];
    const Icon = category?.icon || Book;
    const colorClass = `${category?.color || 'gray'}`;

    return (
        <div className="p-6 rounded-xl border border-white/10 bg-white/5 mb-4 group hover:border-emerald-500/30 transition" id={data.term.toLowerCase().replace(/[^a-z0-9]/g, '-')}>
            <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg bg-${colorClass}-500/20 flex items-center justify-center`}>
                        <Icon className={`w-4 h-4 text-${colorClass}-400`} />
                    </div>
                    <h3 className="text-xl font-bold text-emerald-400 font-mono">{data.term}</h3>
                </div>
                <div className="flex gap-2 flex-wrap justify-end">
                    {data.tags.map(tag => (
                        <span key={tag} className="px-2 py-0.5 rounded-full bg-white/10 text-white/40 text-[10px] uppercase font-bold tracking-wider">
                            {tag}
                        </span>
                    ))}
                </div>
            </div>
            <p className="text-white/80 leading-relaxed text-sm mb-3">{data.definition}</p>
            {data.relatedTerms && (
                <div className="flex items-center gap-2 text-xs text-white/40">
                    <span>Related:</span>
                    {data.relatedTerms.map(term => (
                        <Link key={term} href={`#${term.toLowerCase().replace(/[^a-z0-9]/g, '-')}`} className="text-emerald-400/60 hover:text-emerald-400 transition">
                            {term}
                        </Link>
                    ))}
                </div>
            )}
            {data.citation && (
                <div className="mt-2 text-xs text-white/30 italic">
                    {data.citation}
                </div>
            )}
        </div>
    );
}

export default function GlossaryPage() {
    const [filter, setFilter] = useState<string>('ALL');
    const [search, setSearch] = useState('');

    const filteredTerms = GLOSSARY_TERMS.filter(term => {
        const matchesCategory = filter === 'ALL' || term.category === filter;
        const matchesSearch = search === '' ||
            term.term.toLowerCase().includes(search.toLowerCase()) ||
            term.definition.toLowerCase().includes(search.toLowerCase());
        return matchesCategory && matchesSearch;
    });

    const categories = ['ALL', ...Object.keys(CATEGORIES)];

    return (
        <div className="min-h-screen bg-black">
            {/* Header */}
            <header className="border-b border-white/10 px-6 py-4 sticky top-0 bg-black/90 backdrop-blur-lg z-50">
                <div className="max-w-7xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Link href="/wiki" className="flex items-center gap-2 text-white/60 hover:text-white transition">
                            <ArrowLeft className="w-4 h-4" />
                            <span className="text-sm">Back to Wiki</span>
                        </Link>
                        <div className="w-px h-6 bg-white/20" />
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                                <Book className="w-4 h-4 text-emerald-400" />
                            </div>
                            <div>
                                <h1 className="text-lg font-bold">System Glossary</h1>
                                <p className="text-xs text-white/40">Reference → Vocabulary ({GLOSSARY_TERMS.length} terms)</p>
                            </div>
                        </div>
                    </div>
                    <span className="text-xs text-white/40">v3.0.0 | 2026-02-05</span>
                </div>
            </header>

            <main className="max-w-5xl mx-auto px-6 py-12">
                <div className="mb-12">
                    <h2 className="text-3xl font-bold mb-4">
                        The <span className="text-emerald-400">Comprehensive Lexicon</span>
                    </h2>
                    <p className="text-lg text-white/60 mb-6">
                        Exhaustive encyclopedia of terminology spanning Psychoanalysis, Psychometrics, Music Theory,
                        Machine Learning, Physics, and System Architecture. Cross-referenced with academic citations.
                    </p>

                    {/* Search & Filter */}
                    <div className="flex flex-wrap gap-4 items-center">
                        <div className="relative flex-1 min-w-[200px]">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                            <input
                                type="text"
                                placeholder="Search terms..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 rounded-lg bg-white/5 border border-white/10 focus:border-emerald-500/50 outline-none text-sm"
                            />
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {categories.map(cat => (
                                <button
                                    key={cat}
                                    onClick={() => setFilter(cat)}
                                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${filter === cat
                                        ? 'bg-emerald-500 text-black'
                                        : 'bg-white/10 text-white/60 hover:bg-white/20'
                                        }`}
                                >
                                    {cat === 'ALL' ? 'All' : CATEGORIES[cat as keyof typeof CATEGORIES]?.name || cat}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Term Count */}
                <div className="mb-6 text-sm text-white/40">
                    Showing {filteredTerms.length} of {GLOSSARY_TERMS.length} terms
                </div>

                {/* Terms List */}
                <div className="space-y-4">
                    {filteredTerms.map(term => (
                        <Term key={term.term} data={term} />
                    ))}
                </div>

                {/* Categories Summary */}
                <section className="mt-16 p-6 rounded-xl border border-white/10 bg-white/5">
                    <h3 className="text-lg font-semibold mb-4">Category Distribution</h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        {Object.entries(CATEGORIES).map(([key, cat]) => {
                            const count = GLOSSARY_TERMS.filter(t => t.category === key).length;
                            const Icon = cat.icon;
                            return (
                                <div key={key} className="flex items-center gap-3 p-3 rounded-lg bg-white/5">
                                    <Icon className={`w-5 h-5 text-${cat.color}-400`} />
                                    <div>
                                        <div className="font-medium">{cat.name}</div>
                                        <div className="text-xs text-white/40">{count} terms</div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* Related Pages */}
                <section className="mt-8 p-6 rounded-xl border border-white/10 bg-white/5">
                    <h3 className="text-lg font-semibold mb-4">Related Documentation</h3>
                    <div className="grid md:grid-cols-3 gap-4">
                        <Link href="/wiki/theory/implementation-mapping" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">Implementation Mapping</h4>
                            <p className="text-xs text-white/50 mt-1">Theory → Code translation</p>
                        </Link>
                        <Link href="/wiki/ai/psychoscore" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">PSYCHOSCORE System</h4>
                            <p className="text-xs text-white/50 mt-1">Neural generation architecture</p>
                        </Link>
                        <Link href="/wiki/ai/audio-models" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">Audio Models (ACE-Step)</h4>
                            <p className="text-xs text-white/50 mt-1">Production audio engine</p>
                        </Link>
                    </div>
                </section>
            </main>
        </div>
    );
}
