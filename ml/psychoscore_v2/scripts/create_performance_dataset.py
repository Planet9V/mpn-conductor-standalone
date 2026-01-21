import json
import glob
from pathlib import Path

DATA_DIR = Path("ml/psychoscore_v2/data")
AUDIO_DIR = DATA_DIR / "audio_renders"
SKELETON_FILE = DATA_DIR / "skeleton_dataset.jsonl"
OUTPUT_FILE = DATA_DIR / "train_performance.jsonl"

def main():
    # Load Skeletons
    skeletons = {}
    with open(SKELETON_FILE) as f:
        for line in f:
            item = json.loads(line)
            skeletons[item["stem"]] = item["skeleton"]
            
    print(f"Loaded {len(skeletons)} skeletons.")
    
    # Match with Audio
    dataset = []
    audio_files = glob.glob(str(AUDIO_DIR / "*.wav"))
    
    for f in audio_files:
        stem = Path(f).stem
        if stem in skeletons:
            entry = {
                "audio_path": str(f),
                "condition": skeletons[stem] # Skeleton as Text Condition
            }
            dataset.append(entry)
            
    # Save
    with open(OUTPUT_FILE, "w") as f:
        for item in dataset:
            f.write(json.dumps(item) + "\n")
            
    print(f"✅ Created Performance Dataset with {len(dataset)} examples: {OUTPUT_FILE}")

if __name__ == "__main__":
    main()
