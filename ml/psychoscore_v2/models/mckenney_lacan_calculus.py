"""
McKenney-Lacan Calculus Engine for PSYCHOSCORE v2.

COMPLETE integration of all theory equations from:
- 10_CORE_EQUATIONS.md
- 11_ENTROPY_CALCULUS.md
- 12_LYAPUNOV_STABILITY.md
- 13_NEO_RIEMANNIAN_MATH.md
- RSCH-39-MUSICAL_PSYCHOMETRIC_NOTATION.md

This module provides the MATHEMATICAL FOUNDATION for translating
psychometric profiles to musical parameters with scientific rigor.
"""

import math
from dataclasses import dataclass
from typing import Dict, Tuple, List, Optional
from enum import Enum


# ============================================================================
# CORE EQUATIONS (From 10_CORE_EQUATIONS.md)
# ============================================================================

@dataclass
class PsychometricVector:
    """
    The psychometric state vector (Equation 1.2):
    p = (τ, H, r, s, i, D, I, S, C) ∈ [0,1]^9
    """
    tau: float = 0.3       # Trauma
    H: float = 0.3         # Entropy
    r: float = 0.33        # Real (Lacanian)
    s: float = 0.34        # Symbolic (Lacanian)
    i: float = 0.33        # Imaginary (Lacanian)
    D: float = 0.5         # Dominance (DISC)
    I_d: float = 0.5       # Influence (DISC)
    S_d: float = 0.5       # Steadiness (DISC)
    C: float = 0.5         # Compliance (DISC)
    
    @property
    def dominant_disc(self) -> str:
        """Return dominant DISC trait."""
        traits = {'D': self.D, 'I': self.I_d, 'S': self.S_d, 'C': self.C}
        return max(traits, key=traits.get)
    
    @property
    def dominant_rsi(self) -> str:
        """Return dominant RSI register."""
        regs = {'real': self.r, 'symbolic': self.s, 'imaginary': self.i}
        return max(regs, key=regs.get)


# ============================================================================
# §2: TRAUMA EQUATIONS
# ============================================================================

def trauma_to_velocity(tau: float) -> int:
    """
    Equation 2.1: v(τ) = v_min + τ × (v_max - v_min)
    
    Maps trauma [0,1] to MIDI velocity [20,127].
    v(τ) = 20 + 107τ
    """
    v_min, v_max = 20, 127
    return int(v_min + tau * (v_max - v_min))


def trauma_to_dynamic(tau: float) -> str:
    """
    Equation 2.2: δ(τ) → {ppp, pp, p, mp, mf, f, ff, fff}
    
    Discretizes trauma to dynamic marking.
    """
    if tau < 0.1:
        return 'ppp'
    elif tau < 0.2:
        return 'pp'
    elif tau < 0.35:
        return 'p'
    elif tau < 0.5:
        return 'mp'
    elif tau < 0.65:
        return 'mf'
    elif tau < 0.8:
        return 'f'
    elif tau < 0.9:
        return 'ff'
    else:
        return 'fff'


# ============================================================================
# §3: ENTROPY EQUATIONS (From 11_ENTROPY_CALCULUS.md)
# ============================================================================

class StabilityBand(Enum):
    STRATEGIC = 'strategic'
    OPERATIONAL = 'operational'
    CRISIS = 'crisis'


TEMPO_RANGES = {
    StabilityBand.STRATEGIC: (40, 60),
    StabilityBand.OPERATIONAL: (80, 100),
    StabilityBand.CRISIS: (120, 180),
}


def entropy_to_stability(H: float) -> StabilityBand:
    """
    Equation 6.1: σ(H) → stability band.
    """
    if H < 0.4:
        return StabilityBand.STRATEGIC
    elif H < 0.7:
        return StabilityBand.OPERATIONAL
    else:
        return StabilityBand.CRISIS


def entropy_to_tempo(H: float, sigma: Optional[StabilityBand] = None) -> int:
    """
    Equation 3.1/5.1: T(H, σ) = T_min(σ) + H × ΔT(σ)
    """
    if sigma is None:
        sigma = entropy_to_stability(H)
    t_min, t_max = TEMPO_RANGES[sigma]
    return int(t_min + H * (t_max - t_min))


def entropy_to_time_signature(H: float) -> str:
    """
    Equation 3.2: μ(H) → time signature.
    """
    if H < 0.3:
        return '4/4'
    elif H < 0.5:
        return '3/4'
    elif H < 0.6:
        return '6/8'
    elif H < 0.7:
        return '5/4'
    elif H < 0.85:
        return '7/8'
    else:
        return 'free'


def entropy_to_syncopation(H: float) -> int:
    """
    Equation 4.2: Syncopation(H) = ⌊4H⌋
    Levels 0-4.
    """
    return int(4 * H)


def tempo_variance(H: float, sigma_base: float = 2.0) -> float:
    """
    Equation 3.2 (Tempo Variance): σ_T(H) = σ_base × (1 + 2H)
    """
    return sigma_base * (1 + 2 * H)


def shannon_entropy(probabilities: List[float]) -> float:
    """
    Shannon Entropy (Equation 1.1): H(X) = -Σ p_i × log2(p_i)
    """
    entropy = 0.0
    for p in probabilities:
        if p > 0:
            entropy -= p * math.log2(p)
    return entropy


def normalized_entropy(probabilities: List[float]) -> float:
    """
    Normalized Entropy (Equation 1.2): Ĥ = H / log2(n)
    """
    if len(probabilities) <= 1:
        return 0.0
    H = shannon_entropy(probabilities)
    max_H = math.log2(len(probabilities))
    return H / max_H if max_H > 0 else 0.0


# ============================================================================
# §4: RSI EQUATIONS (Lacanian Registers)
# ============================================================================

def rsi_to_mode(r: float, s: float, i: float) -> str:
    """
    Equation 4.1: M(r, s, i) → mode.
    """
    if r > s and r > i:
        return 'phrygian'
    elif s >= r and s >= i:
        return 'ionian'
    else:
        return 'lydian'


class NeoRiemannian(Enum):
    P = 'P'  # Parallel (Real intrusion)
    R = 'R'  # Relative (Symbolic lawful)
    L = 'L'  # Leading-tone (Imaginary mirror)
    PLP = 'PLP'  # Crisis (tritone shift)


def rsi_to_neo_riemannian(r: float, s: float, i: float) -> NeoRiemannian:
    """
    Equation 4.2: NRO(r, s, i) → P, R, or L.
    """
    if r == max(r, s, i):
        return NeoRiemannian.P
    elif s == max(r, s, i):
        return NeoRiemannian.R
    else:
        return NeoRiemannian.L


# ============================================================================
# §5: DISC EQUATIONS
# ============================================================================

def disc_to_instrument_family(D: float, I_d: float, S_d: float, C: float) -> str:
    """
    Equation 5.1: I(D, I, S, C) → instrument family.
    """
    traits = {'D': D, 'I': I_d, 'S': S_d, 'C': C}
    dominant = max(traits, key=traits.get)
    mapping = {
        'D': 'brass',
        'I': 'woodwind',
        'S': 'strings',
        'C': 'keyboard'
    }
    return mapping[dominant]


def disc_to_articulation(D: float, I_d: float, S_d: float, C: float) -> str:
    """
    Equation 5.2: A(D, I, S, C) → articulation.
    """
    traits = {'D': D, 'I': I_d, 'S': S_d, 'C': C}
    dominant = max(traits, key=traits.get)
    mapping = {
        'D': 'staccato',
        'I': 'legato',
        'S': 'tenuto',
        'C': 'precise'
    }
    return mapping[dominant]


# ============================================================================
# §6: RELATIONSHIP / INTERVAL EQUATIONS
# ============================================================================

def relationship_to_interval(rho: float) -> str:
    """
    Equation 6.1: I(ρ) → interval.
    ρ ∈ [-1, 1] is relationship quality.
    """
    if rho > 0.7:
        return 'P5'  # Perfect 5th
    elif rho > 0.3:
        return 'M3'  # Major 3rd
    elif rho > -0.3:
        return 'unison'
    elif rho > -0.7:
        return 'm2'  # Minor 2nd
    else:
        return 'tritone'


# ============================================================================
# §7: COMPOSITE FUNCTIONS
# ============================================================================

def tension_score(tau: float, H: float, bsi: float) -> float:
    """
    Equation 7.1: T = α×τ + β×H + γ×(1 - BSI)
    Weights: α=0.4, β=0.3, γ=0.3
    """
    alpha, beta, gamma = 0.4, 0.3, 0.3
    return alpha * tau + beta * H + gamma * (1 - bsi)


def lyapunov_exponent(tau: float, H: float) -> float:
    """
    Equation 7.2 / 12.2.1: λ = (τ + H - 0.5) / 2
    
    Range: [-0.25, 0.75]
    - λ < 0: Stable (converging)
    - λ = 0: Edge of chaos
    - λ > 0: Chaotic (diverging)
    """
    return (tau + H - 0.5) / 2


def crisis_detection(lam: float, bsi: float) -> bool:
    """
    Equation 7.3 / 12.6.1: Crisis = (λ > 0.2) ∧ (BSI < 0.3)
    """
    return lam > 0.2 and bsi < 0.3


# ============================================================================
# LYAPUNOV STABILITY (From 12_LYAPUNOV_STABILITY.md)
# ============================================================================

class StabilityZone(Enum):
    CONVERGING = 'converging'
    EDGE = 'edge'
    CHAOTIC = 'chaotic'
    HYPERCHAOTIC = 'hyperchaotic'


def lyapunov_to_zone(lam: float) -> StabilityZone:
    """
    Equation 3.1 (12_LYAPUNOV_STABILITY.md): σ(λ) → zone.
    """
    if lam < 0:
        return StabilityZone.CONVERGING
    elif lam < 0.1:
        return StabilityZone.EDGE
    elif lam < 0.3:
        return StabilityZone.CHAOTIC
    else:
        return StabilityZone.HYPERCHAOTIC


def lyapunov_to_harmony(lam: float) -> str:
    """
    Equation 4.1 (12_LYAPUNOV_STABILITY.md): Hchord(λ) → chord type.
    """
    if lam < -0.1:
        return 'major'
    elif lam < 0:
        return 'minor'
    elif lam < 0.15:
        return 'dominant7'
    elif lam < 0.3:
        return 'diminished'
    else:
        return 'tritone_cluster'


def lyapunov_to_rhythm(lam: float) -> str:
    """
    Equation 4.2 (12_LYAPUNOV_STABILITY.md): Rmeter(λ) → meter.
    """
    if lam < 0:
        return 'steady_4_4'
    elif lam < 0.1:
        return '3_4_or_6_8'
    elif lam < 0.2:
        return '5_4_or_7_8'
    elif lam < 0.3:
        return 'polyrhythm'
    else:
        return 'aleatory'


def crisis_severity(bsi: float, lam: float) -> float:
    """
    Equation 6.2 (12_LYAPUNOV_STABILITY.md): Severity = [(0.3 - BSI) + (λ - 0.2)] / 0.85
    Clamped to [0, 1].
    """
    if not crisis_detection(lam, bsi):
        return 0.0
    severity = ((0.3 - bsi) + (lam - 0.2)) / 0.85
    return max(0.0, min(1.0, severity))


def total_stability(bsi: float, lam: float) -> float:
    """
    Equation 5.1 (12_LYAPUNOV_STABILITY.md): S = α×BSI + (1-α)×(1 - λ̂)
    Where α = 0.6, λ̂ = λ + 0.25 (normalized).
    """
    alpha = 0.6
    lam_hat = max(0.0, min(1.0, lam + 0.25))
    return alpha * bsi + (1 - alpha) * (1 - lam_hat)


# ============================================================================
# NEO-RIEMANNIAN (From 13_NEO_RIEMANNIAN_MATH.md)
# ============================================================================

@dataclass
class Chord:
    root: int  # 0-11 (C=0, C#=1, ...)
    quality: str  # 'major' or 'minor'


def apply_P(chord: Chord) -> Chord:
    """Parallel operation: Major ↔ Minor."""
    new_quality = 'minor' if chord.quality == 'major' else 'major'
    return Chord(root=chord.root, quality=new_quality)


def apply_R(chord: Chord) -> Chord:
    """Relative operation: C major ↔ A minor."""
    if chord.quality == 'major':
        return Chord(root=(chord.root - 3 + 12) % 12, quality='minor')
    else:
        return Chord(root=(chord.root + 3) % 12, quality='major')


def apply_L(chord: Chord) -> Chord:
    """Leading-tone operation: C major ↔ E minor."""
    if chord.quality == 'major':
        return Chord(root=(chord.root + 4) % 12, quality='minor')
    else:
        return Chord(root=(chord.root - 4 + 12) % 12, quality='major')


def apply_PLP(chord: Chord) -> Chord:
    """Crisis compound: Tritone shift."""
    return apply_P(apply_L(apply_P(chord)))


def select_neo_riemannian_operation(trauma: float, dominant_rsi: str) -> str:
    """
    Select Neo-Riemannian operation based on trauma and RSI.
    From RSCH-39 Equation 2.7.
    """
    if trauma >= 0.8:
        return 'PLP'
    elif trauma >= 0.6:
        return 'P'
    elif dominant_rsi == 'real':
        return 'P'
    elif dominant_rsi == 'symbolic':
        return 'R'
    else:  # imaginary
        return 'L'


# ============================================================================
# BORROMEAN STABILITY INDEX (BSI)
# ============================================================================

def borromean_stability_index(r: float, s: float, i: float) -> float:
    """
    BSI measures the balance of the Lacanian registers.
    Perfect balance (r=s=i=1/3) → BSI = 1.0
    Complete imbalance → BSI = 0.0
    
    Formula: BSI = 1 - max(|r-s|, |s-i|, |i-r|)
    """
    max_diff = max(abs(r - s), abs(s - i), abs(i - r))
    return 1.0 - max_diff


# ============================================================================
# DISSONANCE FUNCTION (From RSCH-39 §2.8)
# ============================================================================

def dissonance_to_interval(D: float) -> str:
    """
    Equation 2.8: D(t) → musical interval quality.
    """
    if D < 0.2:
        return 'consonant_P5'
    elif D < 0.4:
        return 'mild_M7'
    elif D < 0.6:
        return 'dissonant_m2'
    elif D < 0.8:
        return 'harsh_tritone'
    else:
        return 'cluster_noise'


# ============================================================================
# ARRHYTHMIA (From RSCH-39 §2.9)
# ============================================================================

def arrhythmia(same_actor: bool) -> float:
    """
    Equation 2.9: α(t) → arrhythmia score.
    """
    return 0.2 if same_actor else 0.7


# ============================================================================
# CLINICAL HEALTH SCORE (From RSCH-39 §2.10)
# ============================================================================

def clinical_health(trauma: float) -> int:
    """
    Equation 2.10: Health = ⌊(1.0 - R) × 10⌋
    Where R = trauma (Real intrusion).
    """
    return int((1.0 - trauma) * 10)


# ============================================================================
# MASTER TRANSFORMATION FUNCTION
# ============================================================================

@dataclass
class MusicalParameters:
    """Complete musical output from psychometric input."""
    # Tempo
    tempo: int
    time_signature: str
    syncopation: int
    tempo_variance: float
    
    # Dynamics
    velocity: int
    dynamic_marking: str
    
    # Harmony
    mode: str
    chord_type: str
    neo_riemannian: str
    current_chord: Chord
    
    # Stability
    lyapunov: float
    stability_zone: str
    bsi: float
    total_stability: float
    crisis: bool
    crisis_severity: float
    health_score: int
    
    # Orchestration
    instrument_family: str
    articulation: str


def phi_transform(p: PsychometricVector) -> MusicalParameters:
    """
    Equation 1.1: Φ: P → M
    
    The MASTER TRANSFORMATION from psychometric state to musical parameters.
    This is the core of the McKenney-Lacan Calculus.
    """
    # Calculate intermediate values
    stability_band = entropy_to_stability(p.H)
    lam = lyapunov_exponent(p.tau, p.H)
    bsi = borromean_stability_index(p.r, p.s, p.i)
    is_crisis = crisis_detection(lam, bsi)
    
    # Build musical parameters
    return MusicalParameters(
        # Tempo (§3)
        tempo=entropy_to_tempo(p.H, stability_band),
        time_signature=entropy_to_time_signature(p.H),
        syncopation=entropy_to_syncopation(p.H),
        tempo_variance=tempo_variance(p.H),
        
        # Dynamics (§2)
        velocity=trauma_to_velocity(p.tau),
        dynamic_marking=trauma_to_dynamic(p.tau),
        
        # Harmony (§4, §13)
        mode=rsi_to_mode(p.r, p.s, p.i),
        chord_type=lyapunov_to_harmony(lam),
        neo_riemannian=select_neo_riemannian_operation(p.tau, p.dominant_rsi),
        current_chord=Chord(root=0, quality='major'),  # C major default
        
        # Stability (§7, §12)
        lyapunov=lam,
        stability_zone=lyapunov_to_zone(lam).value,
        bsi=bsi,
        total_stability=total_stability(bsi, lam),
        crisis=is_crisis,
        crisis_severity=crisis_severity(bsi, lam),
        health_score=clinical_health(p.tau),
        
        # Orchestration (§5)
        instrument_family=disc_to_instrument_family(p.D, p.I_d, p.S_d, p.C),
        articulation=disc_to_articulation(p.D, p.I_d, p.S_d, p.C),
    )
