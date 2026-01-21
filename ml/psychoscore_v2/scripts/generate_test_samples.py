"""
Phase 6.3: Generate Test Samples with Psychometric Variations.

This script generates a variety of MIDI samples covering the full psychometric
parameter space to evaluate the v1 PSYCHOSCORE model quality.

Usage:
    python scripts/generate_test_samples.py [--server http://localhost:8002]
"""
import argparse
import base64
import json
import os
from datetime import datetime
from pathlib import Path
from typing import Any

import requests


# Define psychometric test profiles covering the parameter space
TEST_PROFILES = [
    # Low trauma, low entropy (calm, stable)
    {
        "name": "calm_stable",
        "description": "Low trauma, low entropy - peaceful and predictable",
        "params": {
            "trauma": 0.1,
            "entropy": 0.1,
            "disc": {"D": 0.3, "I": 0.5, "S": 0.7, "C": 0.5},
            "rsi": {"real": 0.2, "symbolic": 0.5, "imaginary": 0.3},
            "max_bars": 16
        }
    },
    # High trauma, low entropy (intense, controlled)
    {
        "name": "intense_controlled",
        "description": "High trauma, low entropy - dark but structured",
        "params": {
            "trauma": 0.8,
            "entropy": 0.2,
            "disc": {"D": 0.8, "I": 0.2, "S": 0.3, "C": 0.6},
            "rsi": {"real": 0.6, "symbolic": 0.3, "imaginary": 0.1},
            "max_bars": 16
        }
    },
    # Low trauma, high entropy (playful, chaotic)
    {
        "name": "playful_chaotic",
        "description": "Low trauma, high entropy - light but unpredictable",
        "params": {
            "trauma": 0.2,
            "entropy": 0.8,
            "disc": {"D": 0.4, "I": 0.8, "S": 0.3, "C": 0.2},
            "rsi": {"real": 0.2, "symbolic": 0.2, "imaginary": 0.6},
            "max_bars": 16
        }
    },
    # High trauma, high entropy (chaotic crisis)
    {
        "name": "chaotic_crisis",
        "description": "High trauma, high entropy - intense and unpredictable",
        "params": {
            "trauma": 0.9,
            "entropy": 0.9,
            "disc": {"D": 0.7, "I": 0.3, "S": 0.2, "C": 0.4},
            "rsi": {"real": 0.7, "symbolic": 0.2, "imaginary": 0.1},
            "max_bars": 16
        }
    },
    # Balanced, neutral
    {
        "name": "balanced_neutral",
        "description": "Balanced psychometrics - neutral baseline",
        "params": {
            "trauma": 0.5,
            "entropy": 0.5,
            "disc": {"D": 0.5, "I": 0.5, "S": 0.5, "C": 0.5},
            "rsi": {"real": 0.33, "symbolic": 0.34, "imaginary": 0.33},
            "max_bars": 16
        }
    },
    # Imaginary dominant (dreamy, ethereal)
    {
        "name": "dreamy_ethereal",
        "description": "Imaginary dominant RSI - fantasy and dreams",
        "params": {
            "trauma": 0.3,
            "entropy": 0.6,
            "disc": {"D": 0.2, "I": 0.6, "S": 0.5, "C": 0.3},
            "rsi": {"real": 0.1, "symbolic": 0.2, "imaginary": 0.7},
            "max_bars": 16
        }
    },
    # Symbolic dominant (structured, ritual)
    {
        "name": "structured_ritual",
        "description": "Symbolic dominant RSI - order and meaning",
        "params": {
            "trauma": 0.4,
            "entropy": 0.3,
            "disc": {"D": 0.4, "I": 0.3, "S": 0.6, "C": 0.7},
            "rsi": {"real": 0.2, "symbolic": 0.7, "imaginary": 0.1},
            "max_bars": 16
        }
    },
    # Real dominant (grounded, visceral)
    {
        "name": "grounded_visceral",
        "description": "Real dominant RSI - embodied experience",
        "params": {
            "trauma": 0.6,
            "entropy": 0.4,
            "disc": {"D": 0.6, "I": 0.4, "S": 0.5, "C": 0.4},
            "rsi": {"real": 0.7, "symbolic": 0.2, "imaginary": 0.1},
            "max_bars": 16
        }
    },
]


def check_health(server_url: str) -> dict[str, Any]:
    """
    Check server health endpoint.

    Args:
        server_url: Base URL of the PSYCHOSCORE server.

    Returns:
        Health status dictionary.
    """
    try:
        response = requests.get(f"{server_url}/health", timeout=30)
        return response.json()
    except requests.RequestException as e:
        return {"status": "error", "error": str(e)}


def generate_sample(
    server_url: str,
    profile: dict[str, Any]
) -> tuple[bool, str | bytes, dict[str, Any]]:
    """
    Generate a MIDI sample from the server.

    Args:
        server_url: Base URL of the PSYCHOSCORE server.
        profile: Profile configuration with params.

    Returns:
        Tuple of (success, midi_bytes_or_error, response_data).
    """
    try:
        response = requests.post(
            f"{server_url}/generate",
            json=profile["params"],
            timeout=120
        )
        data = response.json()
        
        if data.get("success") and data.get("midi_base64"):
            midi_bytes = base64.b64decode(data["midi_base64"])
            return True, midi_bytes, data
        else:
            return False, data.get("error", "Unknown error"), data
    except requests.RequestException as e:
        return False, str(e), {}


def main() -> None:
    """Main entry point for sample generation."""
    parser = argparse.ArgumentParser(description="Generate PSYCHOSCORE test samples")
    parser.add_argument(
        "--server",
        default="http://localhost:8002",
        help="Server URL (default: http://localhost:8002)"
    )
    parser.add_argument(
        "--output-dir",
        default="samples/test_variations",
        help="Output directory for generated samples"
    )
    args = parser.parse_args()
    
    # Create output directory
    output_dir = Path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    
    # Check health first
    print(f"Checking server health at {args.server}...")
    health = check_health(args.server)
    print(f"Health: {json.dumps(health, indent=2)}")
    
    if health.get("status") == "error":
        print(f"Server not available: {health.get('error')}")
        print("\nTo start the server, run:")
        print(f"  cd ml/psychoscore_v2 && python -m uvicorn inference.server_v2:app --port 8002")
        return
    
    # Generate samples
    results = []
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    
    print(f"\nGenerating {len(TEST_PROFILES)} test samples...")
    
    for i, profile in enumerate(TEST_PROFILES, 1):
        print(f"\n[{i}/{len(TEST_PROFILES)}] {profile['name']}: {profile['description']}")
        
        success, result, data = generate_sample(args.server, profile)
        
        if success:
            # Save MIDI file
            filename = f"{timestamp}_{profile['name']}.mid"
            filepath = output_dir / filename
            with open(filepath, "wb") as f:
                f.write(result)
            
            print(f"  ✅ Generated: {filepath}")
            print(f"     Engine: {data.get('engine', 'unknown')}")
            print(f"     Mode: {data.get('chain_of_thought', {}).get('step_2_mode', 'unknown')}")
            print(f"     Tempo: {data.get('chain_of_thought', {}).get('step_4_tempo', 'unknown')}")
            
            results.append({
                "profile": profile["name"],
                "success": True,
                "file": str(filepath),
                "engine": data.get("engine"),
                "chain_of_thought": data.get("chain_of_thought")
            })
        else:
            print(f"  ❌ Failed: {result}")
            results.append({
                "profile": profile["name"],
                "success": False,
                "error": str(result)
            })
    
    # Save results summary
    summary_path = output_dir / f"{timestamp}_summary.json"
    with open(summary_path, "w") as f:
        json.dump({
            "timestamp": timestamp,
            "server": args.server,
            "health": health,
            "results": results,
            "total": len(TEST_PROFILES),
            "successful": sum(1 for r in results if r["success"])
        }, f, indent=2)
    
    print(f"\n{'='*60}")
    print(f"Summary: {sum(1 for r in results if r['success'])}/{len(TEST_PROFILES)} samples generated")
    print(f"Results saved to: {summary_path}")
    print(f"{'='*60}")


if __name__ == "__main__":
    main()
