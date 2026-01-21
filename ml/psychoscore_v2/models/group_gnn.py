"""
Phase 18: Multi-Person Graph Neural Network (GNN) Module

Implements the group psychometric analysis using Graph Neural Networks.
Based on protocol 11_multi_person_protocol.md.

Features:
- Graph construction from group interactions
- GNN for collective dynamics modeling
- Stress contagion simulation
- Group composition optimization
"""

from dataclasses import dataclass
from typing import List, Dict, Optional, Tuple
import torch
import torch.nn as nn
import torch.nn.functional as F
import numpy as np


@dataclass
class PersonNode:
    """
    Represents an individual in the group graph.
    
    Attributes:
        id: Unique identifier
        psychometrics: 57D psychometric vector
        role: Optional role label (leader, follower, etc.)
        stress_level: Current stress (0-1)
    """
    id: str
    psychometrics: torch.Tensor  # (57,)
    role: Optional[str] = None
    stress_level: float = 0.5


@dataclass
class Relationship:
    """
    Represents an edge between two people.
    
    Attributes:
        source_id: Source person ID
        target_id: Target person ID
        relationship_type: Type of relationship
        strength: Relationship strength (0-1)
        valence: Positive/negative (-1 to 1)
    """
    source_id: str
    target_id: str
    relationship_type: str  # professional, personal, adversarial
    strength: float = 0.5
    valence: float = 0.0


@dataclass
class GroupDynamics:
    """
    Output of group analysis.
    
    Attributes:
        cohesion: Group cohesion score (0-1)
        conflict_potential: Risk of conflict (0-1)
        collective_trauma: Aggregate trauma level
        collective_entropy: Aggregate entropy
        stress_distribution: Per-person stress after propagation
        composition_score: How well the group is composed
    """
    cohesion: float
    conflict_potential: float
    collective_trauma: float
    collective_entropy: float
    stress_distribution: Dict[str, float]
    composition_score: float


class GraphAttentionLayer(nn.Module):
    """
    Graph Attention Layer (GAT) for relationship-aware message passing.
    
    Computes attention over neighbors to weight their influence.
    """
    
    def __init__(
        self,
        in_features: int,
        out_features: int,
        num_heads: int = 4,
        dropout: float = 0.1
    ):
        super().__init__()
        
        self.in_features = in_features
        self.out_features = out_features
        self.num_heads = num_heads
        self.head_dim = out_features // num_heads
        
        # Attention parameters
        self.W = nn.Linear(in_features, out_features, bias=False)
        self.a_src = nn.Parameter(torch.randn(num_heads, self.head_dim))
        self.a_dst = nn.Parameter(torch.randn(num_heads, self.head_dim))
        
        # Edge embedding for relationship types
        self.edge_embed = nn.Embedding(3, self.head_dim)  # 3 relationship types
        
        self.dropout = nn.Dropout(dropout)
        self.leaky_relu = nn.LeakyReLU(0.2)
    
    def forward(
        self,
        node_features: torch.Tensor,  # (N, in_features)
        edge_index: torch.Tensor,     # (2, E)
        edge_type: torch.Tensor,      # (E,)
        edge_weight: torch.Tensor     # (E,)
    ) -> torch.Tensor:
        """
        Forward pass with attention.
        
        Args:
            node_features: Node feature matrix
            edge_index: Edge indices [source, target]
            edge_type: Edge type indices
            edge_weight: Edge weights (relationship strength)
            
        Returns:
            Updated node features (N, out_features)
        """
        N = node_features.size(0)
        
        # Transform node features
        h = self.W(node_features)  # (N, out_features)
        h = h.view(N, self.num_heads, self.head_dim)  # (N, H, D)
        
        # Compute attention scores
        src_idx, dst_idx = edge_index[0], edge_index[1]
        
        # Source and destination attention components
        src_scores = (h[src_idx] * self.a_src).sum(dim=-1)  # (E, H)
        dst_scores = (h[dst_idx] * self.a_dst).sum(dim=-1)  # (E, H)
        
        # Edge type contribution
        edge_emb = self.edge_embed(edge_type)  # (E, D)
        edge_scores = edge_emb.unsqueeze(1).expand(-1, self.num_heads, -1)  # (E, H, D)
        edge_contrib = (edge_scores * self.a_src).sum(dim=-1)  # (E, H)
        
        # Combined attention
        attention = self.leaky_relu(src_scores + dst_scores + edge_contrib)  # (E, H)
        attention = attention * edge_weight.unsqueeze(-1)  # Weight by relationship strength
        
        # Softmax over neighbors (simplified)
        attention = F.softmax(attention, dim=0)
        attention = self.dropout(attention)
        
        # Message passing
        msg = h[src_idx] * attention.unsqueeze(-1)  # (E, H, D)
        
        # Aggregate messages
        out = torch.zeros(N, self.num_heads, self.head_dim, device=node_features.device)
        dst_expanded = dst_idx.unsqueeze(-1).unsqueeze(-1).expand(-1, self.num_heads, self.head_dim)
        out.scatter_add_(0, dst_expanded, msg)
        
        # Reshape output
        out = out.view(N, self.out_features)
        
        return out


class GroupPsychometricGNN(nn.Module):
    """
    Graph Neural Network for group psychometric analysis.
    
    Takes individual psychometric profiles and relationships,
    outputs collective dynamics predictions.
    """
    
    def __init__(
        self,
        psychometric_dim: int = 57,
        hidden_dim: int = 128,
        num_layers: int = 3,
        num_heads: int = 4,
        dropout: float = 0.1
    ):
        super().__init__()
        
        self.psychometric_dim = psychometric_dim
        self.hidden_dim = hidden_dim
        
        # Input projection
        self.input_proj = nn.Sequential(
            nn.Linear(psychometric_dim, hidden_dim),
            nn.LayerNorm(hidden_dim),
            nn.ReLU()
        )
        
        # GNN layers
        self.gnn_layers = nn.ModuleList([
            GraphAttentionLayer(hidden_dim, hidden_dim, num_heads, dropout)
            for _ in range(num_layers)
        ])
        
        self.layer_norms = nn.ModuleList([
            nn.LayerNorm(hidden_dim)
            for _ in range(num_layers)
        ])
        
        # Readout layers
        self.cohesion_head = nn.Linear(hidden_dim, 1)
        self.conflict_head = nn.Linear(hidden_dim, 1)
        self.trauma_head = nn.Linear(hidden_dim, 1)
        self.entropy_head = nn.Linear(hidden_dim, 1)
        self.stress_head = nn.Linear(hidden_dim, 1)
        self.composition_head = nn.Linear(hidden_dim, 1)
    
    def forward(
        self,
        node_features: torch.Tensor,  # (N, 57)
        edge_index: torch.Tensor,     # (2, E)
        edge_type: torch.Tensor,      # (E,)
        edge_weight: torch.Tensor     # (E,)
    ) -> Tuple[torch.Tensor, torch.Tensor]:
        """
        Forward pass.
        
        Args:
            node_features: Individual psychometric profiles
            edge_index: Relationship edges
            edge_type: Relationship types
            edge_weight: Relationship strengths
            
        Returns:
            Tuple of (per-node predictions, global predictions)
        """
        # Project input
        h = self.input_proj(node_features)  # (N, hidden)
        
        # GNN message passing
        for gnn, ln in zip(self.gnn_layers, self.layer_norms):
            h_new = gnn(h, edge_index, edge_type, edge_weight)
            h = ln(h + h_new)  # Residual connection
        
        # Per-node predictions
        stress = torch.sigmoid(self.stress_head(h)).squeeze(-1)  # (N,)
        
        # Global predictions (mean pooling)
        graph_emb = h.mean(dim=0, keepdim=True)  # (1, hidden)
        
        cohesion = torch.sigmoid(self.cohesion_head(graph_emb)).item()
        conflict = torch.sigmoid(self.conflict_head(graph_emb)).item()
        trauma = torch.sigmoid(self.trauma_head(graph_emb)).item()
        entropy = torch.sigmoid(self.entropy_head(graph_emb)).item()
        composition = torch.sigmoid(self.composition_head(graph_emb)).item()
        
        global_preds = {
            "cohesion": cohesion,
            "conflict_potential": conflict,
            "collective_trauma": trauma,
            "collective_entropy": entropy,
            "composition_score": composition
        }
        
        return stress, global_preds


class GroupAnalyzer:
    """
    High-level interface for group psychometric analysis.
    
    Usage:
        analyzer = GroupAnalyzer()
        dynamics = analyzer.analyze(persons, relationships)
    """
    
    def __init__(self, device: str = "cpu"):
        """Initialize the analyzer."""
        self.device = device
        self.model = GroupPsychometricGNN().to(device)
        self.model.eval()
    
    def _build_graph(
        self,
        persons: List[PersonNode],
        relationships: List[Relationship]
    ) -> Tuple[torch.Tensor, torch.Tensor, torch.Tensor, torch.Tensor]:
        """
        Convert persons and relationships to graph tensors.
        
        Returns:
            node_features, edge_index, edge_type, edge_weight
        """
        # Create ID to index mapping
        id_to_idx = {p.id: i for i, p in enumerate(persons)}
        
        # Node features
        node_features = torch.stack([p.psychometrics for p in persons])
        
        # Edge tensors
        src_indices = []
        dst_indices = []
        edge_types = []
        edge_weights = []
        
        type_map = {"professional": 0, "personal": 1, "adversarial": 2}
        
        for rel in relationships:
            if rel.source_id in id_to_idx and rel.target_id in id_to_idx:
                src_indices.append(id_to_idx[rel.source_id])
                dst_indices.append(id_to_idx[rel.target_id])
                edge_types.append(type_map.get(rel.relationship_type, 0))
                edge_weights.append(rel.strength)
        
        edge_index = torch.tensor([src_indices, dst_indices], dtype=torch.long)
        edge_type = torch.tensor(edge_types, dtype=torch.long)
        edge_weight = torch.tensor(edge_weights, dtype=torch.float32)
        
        return node_features, edge_index, edge_type, edge_weight
    
    def analyze(
        self,
        persons: List[PersonNode],
        relationships: List[Relationship]
    ) -> GroupDynamics:
        """
        Analyze group dynamics.
        
        Args:
            persons: List of individuals with psychometric profiles
            relationships: List of relationships between individuals
            
        Returns:
            GroupDynamics object with analysis results
        """
        # Build graph
        node_features, edge_index, edge_type, edge_weight = self._build_graph(
            persons, relationships
        )
        
        # Move to device
        node_features = node_features.to(self.device)
        edge_index = edge_index.to(self.device)
        edge_type = edge_type.to(self.device)
        edge_weight = edge_weight.to(self.device)
        
        # Run model
        with torch.no_grad():
            stress, global_preds = self.model(
                node_features, edge_index, edge_type, edge_weight
            )
        
        # Build stress distribution
        stress_dist = {
            persons[i].id: stress[i].item()
            for i in range(len(persons))
        }
        
        return GroupDynamics(
            cohesion=global_preds["cohesion"],
            conflict_potential=global_preds["conflict_potential"],
            collective_trauma=global_preds["collective_trauma"],
            collective_entropy=global_preds["collective_entropy"],
            stress_distribution=stress_dist,
            composition_score=global_preds["composition_score"]
        )
    
    def simulate_stress_propagation(
        self,
        persons: List[PersonNode],
        relationships: List[Relationship],
        initial_stress: Dict[str, float],
        steps: int = 10,
        decay: float = 0.9
    ) -> List[Dict[str, float]]:
        """
        Simulate stress propagation through the network.
        
        Args:
            persons: Group members
            relationships: Relationships
            initial_stress: Starting stress levels
            steps: Number of propagation steps
            decay: Stress decay per step
            
        Returns:
            List of stress distributions per step
        """
        # Initialize stress
        current_stress = {p.id: initial_stress.get(p.id, p.stress_level) for p in persons}
        history = [current_stress.copy()]
        
        # Build adjacency
        adj = {p.id: [] for p in persons}
        for rel in relationships:
            if rel.source_id in adj and rel.target_id in adj:
                adj[rel.source_id].append((rel.target_id, rel.strength, rel.valence))
                adj[rel.target_id].append((rel.source_id, rel.strength, rel.valence))
        
        # Propagate
        for _ in range(steps):
            new_stress = {}
            
            for p in persons:
                neighbors = adj[p.id]
                
                if not neighbors:
                    new_stress[p.id] = current_stress[p.id] * decay
                    continue
                
                # Weighted sum of neighbor stress
                neighbor_contribution = 0.0
                total_weight = 0.0
                
                for neighbor_id, strength, valence in neighbors:
                    weight = strength * (1 + valence)  # Higher weight for positive relationships
                    neighbor_contribution += current_stress[neighbor_id] * weight
                    total_weight += weight
                
                if total_weight > 0:
                    avg_neighbor = neighbor_contribution / total_weight
                    # Blend own stress with neighbor influence
                    new_stress[p.id] = 0.7 * current_stress[p.id] * decay + 0.3 * avg_neighbor
                else:
                    new_stress[p.id] = current_stress[p.id] * decay
                
                # Clamp to [0, 1]
                new_stress[p.id] = max(0.0, min(1.0, new_stress[p.id]))
            
            current_stress = new_stress
            history.append(current_stress.copy())
        
        return history


class GroupOptimizer:
    """
    Optimizes group composition using the psychometric GNN.
    
    Features:
    - Team selection from a candidate pool
    - Role optimization
    - Mitigation strategies for high-stress groups
    """
    
    def __init__(self, analyzer: GroupAnalyzer):
        self.analyzer = analyzer
    
    def suggest_optimal_team(
        self,
        candidates: List[PersonNode],
        relationships: List[Relationship],
        target_size: int = 5,
        criteria: str = "cohesion"  # cohesion, performance, resilience
    ) -> Tuple[List[PersonNode], float]:
        """
        Select the best sub-team from candidates.
        
        Args:
            candidates: Pool of available people
            relationships: Known relationships
            target_size: Desired team size
            criteria: Optimization objective
            
        Returns:
            Best team list and its score
        """
        import itertools
        
        best_team = []
        best_score = -1.0
        
        # Brute force for small pools, heuristic for large
        # Here we use brute force for simplicity (assuming < 20 candidates)
        if len(candidates) > 20:
             # Fallback to random sampling or greedy approach for large N
             combinations = [
                 list(np.random.choice(candidates, target_size, replace=False))
                 for _ in range(100)
             ]
        else:
            combinations = itertools.combinations(candidates, target_size)
        
        for team in combinations:
            team_list = list(team)
            
            # Filter relationships relevant to this team
            team_ids = {p.id for p in team_list}
            team_rels = [
                r for r in relationships 
                if r.source_id in team_ids and r.target_id in team_ids
            ]
            
            dynamics = self.analyzer.analyze(team_list, team_rels)
            
            # Score based on criteria
            if criteria == "cohesion":
                score = dynamics.cohesion
            elif criteria == "resilience":
                score = 1.0 - dynamics.collective_trauma
            else:  # Balanced
                score = (dynamics.cohesion + (1.0 - dynamics.conflict_potential)) / 2
                
            if score > best_score:
                best_score = score
                best_team = team_list
                
        return best_team, best_score

    def optimize_roles(
        self,
        team: List[PersonNode],
        relationships: List[Relationship]
    ) -> List[PersonNode]:
        """
        Suggest optimal roles for current team members.
        
        Roles: Leader, Mediator, Specialist, Buffer
        """
        # Simple heuristic assignment based on psychometrics
        optimized_team = []
        
        # Sort by specific traits for role suitability
        # Leader: High Entropy (Adaptability) + Moderate Trauma (Experience)
        sorted_leader = sorted(
            team, 
            key=lambda p: p.psychometrics[1] * (1 - abs(p.psychometrics[0] - 0.5)), 
            reverse=True
        )
        
        for p in team:
            new_p = PersonNode(
                id=p.id, 
                psychometrics=p.psychometrics, 
                stress_level=p.stress_level
            )
            
            if p.id == sorted_leader[0].id:
                new_p.role = "Leader"
            # Mediator: Low Trauma, High Cohesion traits (simulated)
            elif p.psychometrics[0] < 0.3:
                new_p.role = "Mediator"
            # Buffer: High resilience
            elif p.stress_level < 0.3:
                new_p.role = "Buffer"
            else:
                new_p.role = "Specialist"
                
            optimized_team.append(new_p)
            
        return optimized_team

