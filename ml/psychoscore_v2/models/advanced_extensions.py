"""
Advanced McKenney-Lacan Extensions for PSYCHOSCORE v2.

ADDITIONAL PARADIGMS from deep theory review:
- RSCH-33: Dark Triad Tensor (Machiavellianism, Narcissism, Psychopathy)
- RSCH-34: Cognitive Bias Mapping (Kahneman-Tversky Framework)
- RSCH-10: Object Petit A (The Impossible Remainder)
- RSCH-40: Orchestral Manifold Dynamics (Ising Model, Sheaf Cohomology)
- RSCH-43: Psychometric Calculus (3D Physics Vectors)

These extend the core calculus for higher fidelity and deeper psychological modeling.
"""

import math
from dataclasses import dataclass, field
from typing import Dict, List, Optional, Tuple
from enum import Enum


# ============================================================================
# DARK TRIAD TENSOR (From RSCH-33-DARK_TRIAD.md)
# ============================================================================

@dataclass
class DarkTriadProfile:
    """
    The Dark Triad Vector (Equation 2.3):
    P_DT = [M, N, P] ∈ [0, 1]³
    
    Predicts "self-initiated" malicious/dramatic behavior in characters.
    """
    machiavellianism: float = 0.1  # Manipulation, exploitation
    narcissism: float = 0.1        # Grandiosity, entitlement
    psychopathy: float = 0.1       # Callousness, impulsivity
    
    @property
    def composite(self) -> float:
        """Dark Triad Composite Score (average)."""
        return (self.machiavellianism + self.narcissism + self.psychopathy) / 3
    
    @property
    def dominant_trait(self) -> str:
        """Return dominant Dark Triad trait."""
        traits = {
            'machiavellianism': self.machiavellianism,
            'narcissism': self.narcissism,
            'psychopathy': self.psychopathy
        }
        return max(traits, key=traits.get)


# Dark Triad → Musical Timbre Mapping (RSCH-40 §2.1)
DARK_TRIAD_TIMBRE = {
    'machiavellianism': {
        'descriptor': 'subversive_muted',
        'attack': 0.7,       # Slow attack
        'decay': 0.3,
        'sustain': 0.9,      # Long sustain
        'release': 0.5,
        'pitch_drift': -10,  # Plays flat (cents)
        'instruments': ['muted_trumpet', 'oboe', 'bass_clarinet'],
    },
    'narcissism': {
        'descriptor': 'overpowering_brittle',
        'attack': 0.1,       # Instant attack
        'decay': 0.2,
        'sustain': 1.0,      # Never stops
        'release': 0.0,      # Zero release
        'pitch_drift': +5,   # Slightly sharp
        'instruments': ['lead_violin', 'trumpet', 'piano_solo'],
    },
    'psychopathy': {
        'descriptor': 'cold_mechanical',
        'attack': 0.0,       # Instant attack
        'decay': 0.0,        # Instant decay
        'sustain': 0.2,
        'release': 0.1,
        'pitch_drift': 0,    # Perfectly tuned but cold
        'vibrato': 0.0,      # No vibrato (no empathy)
        'instruments': ['xylophone', 'staccato_strings', 'harpsichord'],
    },
}


def dark_triad_to_adsr(profile: DarkTriadProfile) -> Dict[str, float]:
    """
    Map Dark Triad to ADSR envelope (Attack, Decay, Sustain, Release).
    From RSCH-40 §2.1.
    """
    dominant = profile.dominant_trait
    timbre = DARK_TRIAD_TIMBRE[dominant]
    
    # Weight by composite score (higher DT = more extreme modulation)
    weight = profile.composite
    
    return {
        'attack': timbre['attack'] * (1 + weight),
        'decay': timbre['decay'],
        'sustain': timbre['sustain'],
        'release': timbre['release'],
        'pitch_drift_cents': timbre['pitch_drift'] * weight,
    }


# ============================================================================
# COGNITIVE BIAS MAPPING (From RSCH-34-COGNITIVE_BIAS.md)
# ============================================================================

class CognitiveBias(Enum):
    """Tier 1 & 2 Cognitive Biases with security impact."""
    # Tier 1: High Impact
    AUTHORITY = 'authority_bias'
    SCARCITY = 'scarcity_bias'
    SOCIAL_PROOF = 'social_proof_bias'
    ANCHORING = 'anchoring_bias'
    CONFIRMATION = 'confirmation_bias'
    AVAILABILITY = 'availability_heuristic'
    
    # Tier 2: Medium Impact
    RECIPROCITY = 'reciprocity_bias'
    COMMITMENT = 'commitment_bias'
    LIKING = 'liking_bias'
    FRAMING = 'framing_effect'
    OPTIMISM = 'optimism_bias'
    DUNNING_KRUGER = 'dunning_kruger'
    
    # Tier 3: Context-Dependent
    STATUS_QUO = 'status_quo_bias'
    SUNK_COST = 'sunk_cost_fallacy'
    HYPERBOLIC = 'hyperbolic_discounting'
    AFFECT = 'affect_heuristic'


# Bias Susceptibility Score weights (RSCH-34 §3.1)
BIAS_WEIGHTS = {
    CognitiveBias.AUTHORITY: 0.15,
    CognitiveBias.CONFIRMATION: 0.12,
    CognitiveBias.OPTIMISM: 0.12,
    CognitiveBias.SCARCITY: 0.12,
    CognitiveBias.DUNNING_KRUGER: 0.11,
    CognitiveBias.SOCIAL_PROOF: 0.10,
    CognitiveBias.RECIPROCITY: 0.10,
    CognitiveBias.ANCHORING: 0.10,
    CognitiveBias.AVAILABILITY: 0.08,
}


@dataclass
class BiasProfile:
    """Individual Cognitive Bias Profile (RSCH-34 §3.3)."""
    authority_bias: float = 0.5
    scarcity_bias: float = 0.5
    social_proof_bias: float = 0.5
    anchoring_bias: float = 0.5
    confirmation_bias: float = 0.5
    availability_bias: float = 0.5
    reciprocity_bias: float = 0.5
    optimism_bias: float = 0.5
    dunning_kruger: float = 0.5
    
    @property
    def bss(self) -> float:
        """
        Bias Susceptibility Score (RSCH-34 Equation 3.1):
        BSS_i = Σ w_b × S_{i,b}
        """
        scores = [
            self.authority_bias,
            self.confirmation_bias,
            self.optimism_bias,
            self.scarcity_bias,
            self.dunning_kruger,
            self.social_proof_bias,
            self.reciprocity_bias,
            self.anchoring_bias,
            self.availability_bias,
        ]
        weights = list(BIAS_WEIGHTS.values())
        return sum(w * s for w, s in zip(weights, scores))


# Cognitive Bias → Audio Effect Mapping (RSCH-40 §2.2)
BIAS_AUDIO_EFFECTS = {
    CognitiveBias.CONFIRMATION: {
        'effect': 'low_pass_filter',
        'description': 'Only hears consonant notes, filters dissonance',
        'cutoff_hz': 2000,
    },
    CognitiveBias.DUNNING_KRUGER: {
        'effect': 'gain_boost_pitch_drift',
        'description': 'Plays loudly and out of tune',
        'gain_db': +6,
        'pitch_drift_cents': +15,
    },
    CognitiveBias.AUTHORITY: {
        'effect': 'reverb_hall',
        'description': 'Echo of perceived power',
        'reverb_time': 2.0,
    },
    CognitiveBias.OPTIMISM: {
        'effect': 'major_key_bias',
        'description': 'Transposes minor passages to major',
        'transpose_semitones': +3,
    },
}


# ============================================================================
# OBJECT PETIT A (From RSCH-10-OBJECT_PETIT_A.md)
# ============================================================================

def object_petit_a(system_coverage: float, threat_coverage: float) -> float:
    """
    The Remainder Equation (RSCH-10 §2):
    
    S ∪ T ≠ U (There is always a gap)
    Gap = a = The Unpatchable Vulnerability
    
    This calculates the "structural lack" - the impossibility of total security/resolution.
    In music, this manifests as the unresolved tension, the note that "should" come but doesn't.
    
    Returns: The Object Petit A score (0-1), where 1 = maximum unresolvable desire.
    """
    # The gap is what remains after all defenses
    union = system_coverage + threat_coverage - (system_coverage * threat_coverage)
    gap = 1.0 - union
    return max(0.0, min(1.0, gap * 2))  # Amplify for musical effect


def object_a_to_music(object_a: float) -> Dict[str, any]:
    """
    Map Object Petit A to musical expression.
    
    The lack (a) manifests as:
    - Deceptive cadences (expected resolution doesn't come)
    - Suspended chords (unresolved tension)
    - Silence where a note "should" be
    """
    return {
        'deceptive_cadence_probability': object_a * 0.5,
        'suspension_preference': object_a,
        'rest_insertion_probability': object_a * 0.3,
        'avoid_final_resolution': object_a > 0.7,
    }


# ============================================================================
# ORCHESTRAL MANIFOLD DYNAMICS (From RSCH-40-ORCHESTRAL_MANIFOLD_DYNAMICS.md)
# ============================================================================

def ising_hamiltonian(
    agents: List[bool],  # σ_i: Playing (True) or Resting (False)
    interaction_matrix: List[List[float]],  # J_ij: Interaction strength
    external_field: List[float],  # h_i: Conductor's influence
    mu: float = 1.0,
) -> float:
    """
    Group Hamiltonian (RSCH-40 §1.2):
    
    H = -Σ J_ij × σ_i × σ_j - μ Σ h_i × σ_i
    
    Measures total energy of the orchestral system.
    - High |H|: Strong synchronization (for good or ill)
    - Low |H|: Chaos, lack of cohesion
    """
    n = len(agents)
    sigma = [1 if a else -1 for a in agents]
    
    # Interaction term
    interaction_energy = 0.0
    for i in range(n):
        for j in range(i + 1, n):
            if i < len(interaction_matrix) and j < len(interaction_matrix[i]):
                interaction_energy += interaction_matrix[i][j] * sigma[i] * sigma[j]
    
    # External field term
    field_energy = 0.0
    for i in range(n):
        if i < len(external_field):
            field_energy += external_field[i] * sigma[i]
    
    return -interaction_energy - mu * field_energy


def psychometric_distance(agent1_traits: List[float], agent2_traits: List[float]) -> float:
    """
    Metric Tensor g_uv (RSCH-40 §1.1):
    
    The "Psychometric Distance" between two agents.
    - g_uv → 0: High resonance, unison (Consonance)
    - g_uv → ∞: High friction, dissonance (Tritone)
    """
    if len(agent1_traits) != len(agent2_traits):
        return 1.0
    
    # Euclidean distance in psychometric space
    squared_sum = sum((a - b) ** 2 for a, b in zip(agent1_traits, agent2_traits))
    return math.sqrt(squared_sum)


def distance_to_interval(distance: float) -> str:
    """
    Map psychometric distance to musical interval.
    """
    if distance < 0.1:
        return 'unison'
    elif distance < 0.3:
        return 'P5'  # Consonant
    elif distance < 0.5:
        return 'M3'
    elif distance < 0.7:
        return 'm7'  # Mild tension
    elif distance < 0.9:
        return 'm2'  # Dissonance
    else:
        return 'tritone'  # Maximum dissonance


# ============================================================================
# PSYCHOMETRIC CALCULUS PHYSICS (From RSCH-43-PSYCHOMETRIC_CALCULUS.md)
# ============================================================================

@dataclass
class PhysicsVector:
    """
    3D Force Vector for graph visualization.
    Derived from musical score analysis.
    """
    tension: float = 0.0      # From dissonance (0-1)
    libido: float = 0.0       # From dynamics (energy level)
    attractor: str = 'symbolic'  # 'real', 'symbolic', 'imaginary'
    
    @property
    def repulsion_force(self) -> float:
        """Tension increases repulsion between nodes."""
        return self.tension * 2.0
    
    @property
    def entropy_heat(self) -> float:
        """Tension adds jitter/heat to nodes."""
        return self.tension * 0.5
    
    @property
    def node_size_multiplier(self) -> float:
        """Libido controls node size."""
        return 1.0 + self.libido * 2.0
    
    @property
    def glow_intensity(self) -> float:
        """Libido controls glow."""
        return self.libido


def chord_to_tension(chord: str) -> float:
    """
    Vector 1: Tension (RSCH-43 §2.A)
    Maps musical intervals to 0.0-1.0 scalar.
    """
    tension_map = {
        'major': 0.1,
        'minor': 0.3,
        'dominant7': 0.4,
        'diminished': 0.6,
        'augmented': 0.65,
        'suspended': 0.5,
        'tritone': 0.9,
        'cluster': 1.0,
    }
    return tension_map.get(chord.lower(), 0.5)


def dynamics_to_libido(dynamic: str) -> float:
    """
    Vector 2: Libido (RSCH-43 §2.A)
    Maps volume/intensity to energy.
    """
    libido_map = {
        'ppp': 0.05,
        'pp': 0.15,
        'p': 0.25,
        'mp': 0.4,
        'mf': 0.55,
        'f': 0.7,
        'ff': 0.85,
        'fff': 1.0,
        'tutti': 1.0,
        'solo': 0.6,
    }
    return libido_map.get(dynamic.lower(), 0.5)


def text_to_attractor(analysis_text: str) -> str:
    """
    Vector 3: Lacanian Attractors (RSCH-43 §2.A)
    Keyword scanning of analysis text.
    """
    text_lower = analysis_text.lower()
    
    real_keywords = ['real', 'trauma', 'rupture', 'death', 'blood', 'wound', 'violence']
    symbolic_keywords = ['law', 'father', 'order', 'name', 'language', 'symbolic']
    imaginary_keywords = ['mirror', 'image', 'ego', 'ideal', 'recognition', 'appearance']
    
    real_count = sum(1 for k in real_keywords if k in text_lower)
    symbolic_count = sum(1 for k in symbolic_keywords if k in text_lower)
    imaginary_count = sum(1 for k in imaginary_keywords if k in text_lower)
    
    counts = {'real': real_count, 'symbolic': symbolic_count, 'imaginary': imaginary_count}
    return max(counts, key=counts.get) if max(counts.values()) > 0 else 'symbolic'


def compute_physics_vector(
    chord: str,
    dynamic: str,
    analysis_text: str = "",
) -> PhysicsVector:
    """
    Compute complete physics vector from musical frame.
    """
    return PhysicsVector(
        tension=chord_to_tension(chord),
        libido=dynamics_to_libido(dynamic),
        attractor=text_to_attractor(analysis_text),
    )


# ============================================================================
# UNIFIED EXTENDED TENSOR (Combining all paradigms)
# ============================================================================

@dataclass
class ExtendedPsychometricProfile:
    """
    The Complete Unified Human Vulnerability Model (RSCH-34 §9.1):
    
    R''' = (P_B5 ⊕ P_DT ⊕ B)ᵀ · T''' · A'''
    
    Where:
    - P_B5 = Big Five (OCEAN)
    - P_DT = Dark Triad
    - B = Cognitive Biases
    """
    # Big Five (OCEAN)
    openness: float = 0.5
    conscientiousness: float = 0.5
    extraversion: float = 0.5
    agreeableness: float = 0.5
    neuroticism: float = 0.5
    
    # Dark Triad
    dark_triad: DarkTriadProfile = field(default_factory=DarkTriadProfile)
    
    # Cognitive Biases
    bias_profile: BiasProfile = field(default_factory=BiasProfile)
    
    # Core MPN
    trauma: float = 0.3
    entropy: float = 0.3
    rsi_real: float = 0.33
    rsi_symbolic: float = 0.34
    rsi_imaginary: float = 0.33
    disc_d: float = 0.5
    disc_i: float = 0.5
    disc_s: float = 0.5
    disc_c: float = 0.5
    
    def to_vector(self) -> List[float]:
        """Convert to 17D unified vector."""
        return [
            # OCEAN (5D)
            self.openness,
            self.conscientiousness,
            self.extraversion,
            self.agreeableness,
            self.neuroticism,
            # Dark Triad (3D)
            self.dark_triad.machiavellianism,
            self.dark_triad.narcissism,
            self.dark_triad.psychopathy,
            # Core MPN (9D)
            self.trauma,
            self.entropy,
            self.rsi_real,
            self.rsi_symbolic,
            self.rsi_imaginary,
            self.disc_d,
            self.disc_i,
            self.disc_s,
            self.disc_c,
        ]


def compute_extended_musical_parameters(profile: ExtendedPsychometricProfile) -> Dict:
    """
    Master function that integrates ALL paradigms into musical output.
    """
    from .mckenney_lacan_calculus import (
        PsychometricVector,
        phi_transform,
        lyapunov_exponent,
        borromean_stability_index,
    )
    
    # Build core psychometric vector
    core = PsychometricVector(
        tau=profile.trauma,
        H=profile.entropy,
        r=profile.rsi_real,
        s=profile.rsi_symbolic,
        i=profile.rsi_imaginary,
        D=profile.disc_d,
        I_d=profile.disc_i,
        S_d=profile.disc_s,
        C=profile.disc_c,
    )
    
    # Get base musical parameters
    base_params = phi_transform(core)
    
    # Apply Dark Triad modulation
    adsr = dark_triad_to_adsr(profile.dark_triad)
    
    # Calculate Object Petit A (the structural lack)
    object_a = object_petit_a(
        system_coverage=profile.conscientiousness,  # Defense/structure
        threat_coverage=profile.dark_triad.composite,  # Threat within
    )
    object_a_music = object_a_to_music(object_a)
    
    # Compute BSS for cognitive bias filter selection
    bss = profile.bias_profile.bss
    
    return {
        'base': base_params,
        'adsr_envelope': adsr,
        'object_petit_a': object_a,
        'object_a_music': object_a_music,
        'bias_susceptibility': bss,
        'dark_triad_dominant': profile.dark_triad.dominant_trait,
        'timbre_profile': DARK_TRIAD_TIMBRE.get(profile.dark_triad.dominant_trait, {}),
    }
