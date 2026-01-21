import os
import glob
import json
import argparse
import time
from pathlib import Path
from openai import OpenAI
import tqdm
from symusic import Score

# Configuration
DATA_DIR = Path("ml/psychoscore_v2/data/processed_midi")
OUTPUT_DIR = Path("ml/psychoscore_v2/data/silver_labels")

SYSTEM_PROMPT = """
You are an expert Music Psychologist and Conductor. 
Analyze the described musical structure and deduce the composer's likely Musical Psychometric Profile based on the McKenney-Lacan Framework.

Output JSON only:
{
  "trauma": float (0.0-1.0), // High = Chaotic, Dissonant, Inverted
  "entropy": float (0.0-1.0), // High = Random, Fast, Complex
  "rsi": {
    "real": float (0.0-1.0),
    "symbolic": float (0.0-1.0),
    "imaginary": float (0.0-1.0)
  },
  "disc": {
    "d": float (0.0-1.0), // Dominant (Brass/Percussion)
    "i": float (0.0-1.0), // Influential (Woodwinds)
    "s": float (0.0-1.0), // Steady (Strings)
    "c": float (0.0-1.0)  // Conscientious (Piano/Harp)
  },
  "reasoning": "Brief explanation"
}
"""

def extract_features(score_path):
    """Extract basic symbolic features to feed the LLM."""
    try:
        s = Score(str(score_path))
        features = {
            "duration_sec": s.tracks[0].end / s.ticks_per_quarter * (60/120), # approx
            "note_count": len(s.tracks[0].notes),
            "pitch_range": (min(n.pitch for n in s.tracks[0].notes), max(n.pitch for n in s.tracks[0].notes)) if s.tracks[0].notes else (0,0),
            "avg_velocity": sum(n.velocity for n in s.tracks[0].notes) / len(s.tracks[0].notes) if s.tracks[0].notes else 0
        }
        return features
    except Exception as e:
        return f"Error extracting features: {e}"

def label_dataset(api_key, limit=5):
    client = OpenAI(api_key=api_key)
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    
    midi_files = glob.glob(str(DATA_DIR / "*.mid"))
    print(f"Found {len(midi_files)} MIDI files from Sampler.")
    
    count = 0
    for midi_file in tqdm.tqdm(midi_files):
        if count >= limit:
            break
            
        stem = Path(midi_file).stem
        label_path = OUTPUT_DIR / f"{stem}.json"
        
        if label_path.exists():
            continue
            
        features = extract_features(midi_file)
        
        user_prompt = f"Music Analysis:\n{json.dumps(features, indent=2)}\n\nGenerate the Psychometric Profile."
        
        try:
            response = client.chat.completions.create(
                model="gpt-4o",
                messages=[
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": user_prompt}
                ],
                response_format={"type": "json_object"}
            )
            
            content = response.choices[0].message.content
            
            with open(label_path, "w") as f:
                f.write(content)
                
            count += 1
            time.sleep(0.5) # Rate limit safety
            
        except Exception as e:
            print(f"❌ Error labeling {stem}: {e}")

    print(f"✅ Generated {count} silver labels in {OUTPUT_DIR}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--key", help="OpenAI API Key")
    parser.add_argument("--limit", type=int, default=10)
    args = parser.parse_args()
    
    key = args.key or os.getenv("OPENAI_API_KEY")
    if not key:
        print("❌ API Key required via --key or env var.")
        exit(1)
        
    label_dataset(key, args.limit)
