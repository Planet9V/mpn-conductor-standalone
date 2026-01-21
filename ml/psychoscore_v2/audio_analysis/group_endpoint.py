"""
Group Dynamics Analysis Endpoint

Provides API for group composition analysis, stress propagation simulation,
and team optimization using the Graph Neural Network model.
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Optional
import torch
import torch.nn.functional as F
import numpy as np

# Import GNN models
# Use direct import style to avoid circular deps or init issues
try:
    from ml.psychoscore_v2.models.group_gnn import (
        GroupAnalyzer, GroupOptimizer, PersonNode, Relationship
    )
except ImportError:
    # Fallback for running as script
    import sys
    from pathlib import Path
    sys.path.append(str(Path(__file__).parent.parent.parent))
    from models.group_gnn import (
        GroupAnalyzer, GroupOptimizer, PersonNode, Relationship
    )


router = APIRouter()
analyzer = GroupAnalyzer(device="cpu")  # GNN is lightweight, CPU is fine
optimizer = GroupOptimizer(analyzer)


class PersonInput(BaseModel):
    id: str
    psychometrics: Dict[str, float]  # trauma, entropy, rsi_real, etc.
    role: Optional[str] = None
    stress_level: float = 0.5


class RelationshipInput(BaseModel):
    source_id: str
    target_id: str
    type: str  # professional, personal, adversarial
    strength: float = 0.5  # 0-1
    valence: float = 0.0   # -1 to 1


class GroupRequest(BaseModel):
    persons: List[PersonInput]
    relationships: List[RelationshipInput]


class SimulationRequest(GroupRequest):
    steps: int = 10
    decay: float = 0.9
    initial_stress: Optional[Dict[str, float]] = None


class OptimizationRequest(GroupRequest):
    target_size: int = 5
    criteria: str = "cohesion"  # cohesion, resilience, balanced


def map_psychometrics_to_tensor(p_dict: Dict[str, float]) -> torch.Tensor:
    """Map dictionary to 57D tensor (padded)."""
    # Core 5 dimensions
    core = [
        p_dict.get("trauma", 0.5),
        p_dict.get("entropy", 0.5),
        p_dict.get("rsi_real", 0.33),
        p_dict.get("rsi_symbolic", 0.33),
        p_dict.get("rsi_imaginary", 0.33)
    ]
    
    # Pad to 57D with zeros (or better defaults if we had full schema)
    # In real app, we would map all 57 facets
    tensor = torch.tensor(core + [0.0] * (57 - len(core)), dtype=torch.float32)
    return tensor


@router.post("/analyze")
async def analyze_group(request: GroupRequest):
    """Analyze group dynamics."""
    try:
        persons = [
            PersonNode(
                id=p.id,
                psychometrics=map_psychometrics_to_tensor(p.psychometrics),
                role=p.role,
                stress_level=p.stress_level
            )
            for p in request.persons
        ]
        
        rels = [
            Relationship(
                source_id=r.source_id,
                target_id=r.target_id,
                relationship_type=r.type,
                strength=r.strength,
                valence=r.valence
            )
            for r in request.relationships
        ]
        
        dynamics = analyzer.analyze(persons, rels)
        
        return {
            "cohesion": dynamics.cohesion,
            "conflict_potential": dynamics.conflict_potential,
            "collective_trauma": dynamics.collective_trauma,
            "collective_entropy": dynamics.collective_entropy,
            "composition_score": dynamics.composition_score,
            "stress_distribution": dynamics.stress_distribution
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/simulate-stress")
async def simulate_stress(request: SimulationRequest):
    """Simulate stress propagation over time."""
    try:
        persons = [
            PersonNode(
                id=p.id,
                psychometrics=map_psychometrics_to_tensor(p.psychometrics),
                role=p.role,
                stress_level=p.stress_level
            )
            for p in request.persons
        ]
        
        rels = [
            Relationship(
                source_id=r.source_id,
                target_id=r.target_id,
                relationship_type=r.type,
                strength=r.strength,
                valence=r.valence
            )
            for r in request.relationships
        ]
        
        initial_stress = request.initial_stress or {p.id: p.stress_level for p in persons}
        
        history = analyzer.simulate_stress_propagation(
            persons, rels, initial_stress, 
            steps=request.steps, decay=request.decay
        )
        
        return {"history": history}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/optimize-team")
async def optimize_team(request: OptimizationRequest):
    """Suggest optimal sub-team."""
    try:
        persons = [
            PersonNode(
                id=p.id,
                psychometrics=map_psychometrics_to_tensor(p.psychometrics),
                role=p.role,
                stress_level=p.stress_level
            )
            for p in request.persons
        ]
        
        rels = [
            Relationship(
                source_id=r.source_id,
                target_id=r.target_id,
                relationship_type=r.type,
                strength=r.strength,
                valence=r.valence
            )
            for r in request.relationships
        ]
        
        best_team, score = optimizer.suggest_optimal_team(
            persons, rels, 
            target_size=request.target_size,
            criteria=request.criteria
        )
        
        return {
            "recommended_team": [p.id for p in best_team],
            "projected_score": score,
            "criteria": request.criteria
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
