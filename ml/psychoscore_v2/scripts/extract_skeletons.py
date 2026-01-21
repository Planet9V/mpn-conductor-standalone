import os
import glob
import json
import tqdm
from pathlib import Path
from symusic import Score
from miditok import REMI, TokenizerConfig

DATA_DIR = Path("ml/psychoscore_v2/data/processed_midi")
OUTPUT_FILE = Path("ml/psychoscore_v2/data/skeleton_dataset.jsonl")

def main():
    # Load Tokenizer (REMI style)
    # Using defaults similar to PsychoscoreTokenizer
    config = TokenizerConfig(num_velocities=32, use_chords=True, use_tempos=True, use_programs=True)
    tokenizer = REMI(config)
    
    csv_data = [] # Store stem -> tokens mapping
    
    midi_files = glob.glob(str(DATA_DIR / "*.mid"))
    print(f"Found {len(midi_files)} MIDI files.")
    
    results = []
    
    for midi_file in tqdm.tqdm(midi_files):
        stem = Path(midi_file).stem
        try:
            score = Score(midi_file)
            tokens = tokenizer(score) # Returns list of IDs or objects? miditok v3 returns a structure locally?
            # miditok v3 tokenizer(score) returns raw Tokens object (list of TokSequence or single TokSequence)
            
            if not tokens:
                continue
                
            # If tokens is NOT a list (it's a single TokSequence), wrap it
            if not isinstance(tokens, list):
                tokens = [tokens]
                
            # Extract track 0 tokens (Maestro is piano)
            track_tokens = tokens[0] 
            
            if hasattr(track_tokens, "ids"):
                 ids = track_tokens.ids
            else:
                 ids = track_tokens # fallback if list
            
            # Use IDs as text (space separated)
            token_str = " ".join(map(str, ids))
            
            results.append({
                "stem": stem,
                "skeleton": token_str
            })
            
        except Exception as e:
            print(f"Failed {stem}: {e}")
            
    # Save mapping
    with open(OUTPUT_FILE, "w") as f:
        for r in results:
            f.write(json.dumps(r) + "\n")
            
    print(f"✅ Extracted Skeletons for {len(results)} files to {OUTPUT_FILE}")

if __name__ == "__main__":
    main()
