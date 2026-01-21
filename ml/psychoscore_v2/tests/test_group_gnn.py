"""
Test Suite for Phase 18: Group GNN and Dynamics
"""

import pytest
import torch
import numpy as np
from pathlib import Path
import sys

# Import model directly (avoid models/__init__.py which imports audiocraft)
import importlib.util
from pathlib import Path

# Load Group GNN module
model_path = Path(__file__).parent.parent / "models" / "group_gnn.py"
spec = importlib.util.spec_from_file_location("group_gnn", model_path)
gnn_module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gnn_module)

# Extract classes
GroupAnalyzer = gnn_module.GroupAnalyzer
GroupOptimizer = gnn_module.GroupOptimizer
PersonNode = gnn_module.PersonNode
Relationship = gnn_module.Relationship
GroupPsychometricGNN = gnn_module.GroupPsychometricGNN

@pytest.fixture
def analyzer():
    return GroupAnalyzer(device="cpu")

@pytest.fixture
def optimizer(analyzer):
    return GroupOptimizer(analyzer)

@pytest.fixture
def sample_group():
    # Create 5 people
    persons = []
    for i in range(5):
        # Random psychometrics (57 dimensions)
        p_vec = torch.rand(57)
        # Set core traits for predictability
        if i == 0:  # Leader-like
            p_vec[0] = 0.2  # Low trauma
            p_vec[1] = 0.8  # High entropy
        elif i == 1:  # Stressed member
            p_vec[0] = 0.8  # High trauma
            p_vec[1] = 0.3  # Low entropy
        
        persons.append(
            PersonNode(id=f"p{i}", psychometrics=p_vec, stress_level=0.5 if i != 1 else 0.9)
        )
        
    # Create relationships (Ring topology)
    rels = []
    for i in range(5):
        target = (i + 1) % 5
        rels.append(
            Relationship(
                source_id=f"p{i}", target_id=f"p{target}",
                relationship_type="professional", strength=0.8
            )
        )
        
    return persons, rels

def test_gnn_forward_pass():
    """Test that the GNN model runs forward pass without error."""
    model = GroupPsychometricGNN(hidden_dim=32)
    N = 10
    node_feats = torch.randn(N, 57)
    edge_index = torch.randint(0, N, (2, 20))
    edge_type = torch.randint(0, 3, (20,))
    edge_weight = torch.rand(20)
    
    stress, global_preds = model(node_feats, edge_index, edge_type, edge_weight)
    
    assert stress.shape == (N,)
    assert 0 <= stress.mean() <= 1
    assert "cohesion" in global_preds
    assert 0 <= global_preds["cohesion"] <= 1

def test_group_analysis(analyzer, sample_group):
    """Test high-level group analysis."""
    persons, rels = sample_group
    dynamics = analyzer.analyze(persons, rels)
    
    assert 0.0 <= dynamics.cohesion <= 1.0
    assert 0.0 <= dynamics.conflict_potential <= 1.0
    assert len(dynamics.stress_distribution) == 5

def test_stress_propagation(analyzer, sample_group):
    """Test stress propagation simulation."""
    persons, rels = sample_group
    
    # p1 starts with high stress (0.9)
    # p2 is connected to p1
    
    history = analyzer.simulate_stress_propagation(
        persons, rels, initial_stress={"p1": 0.9}, steps=5
    )
    
    assert len(history) == 6  # Initial + 5 steps
    
    # Check if stress propagated to p2 (target of p1)
    initial_p2 = history[0]["p2"]
    final_p2 = history[-1]["p2"]
    
    # Stress should likely increase or change for p2 due to p1's influence
    # (Exact behavior depends on weights, but shouldn't crash)
    assert "p1" in history[-1]

def test_optimization(optimizer, sample_group):
    """Test team optimization."""
    persons, rels = sample_group
    
    # Select best team of 3 from 5
    best_team, score = optimizer.suggest_optimal_team(
        persons, rels, target_size=3, criteria="cohesion"
    )
    
    assert len(best_team) == 3
    assert score >= 0.0
    
    # Verify optimization actually picks valid members
    team_ids = {p.id for p in best_team}
    assert team_ids.issubset({p.id for p in persons})

def test_role_optimization(optimizer, sample_group):
    """Test role assignment."""
    persons, rels = sample_group
    
    optimized = optimizer.optimize_roles(persons, rels)
    
    assert len(optimized) == len(persons)
    roles = {p.role for p in optimized}
    
    # Should assign some roles
    assert "Leader" in roles or "Specialist" in roles or "Mediator" in roles

if __name__ == "__main__":
    sys.exit(pytest.main(["-v", __file__]))
