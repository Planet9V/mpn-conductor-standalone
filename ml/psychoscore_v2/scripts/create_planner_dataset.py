import json
import glob
from pathlib import Path

DATA_DIR = Path("ml/psychoscore_v2/data")
LABEL_DIR = DATA_DIR / "silver_labels"
SKELETON_FILE = DATA_DIR / "skeleton_dataset.jsonl"
OUTPUT_FILE = DATA_DIR / "train_planner.jsonl"

def main():
    # Load Skeletons
    skeletons = {}
    with open(SKELETON_FILE) as f:
        for line in f:
            item = json.loads(line)
            skeletons[item["stem"]] = item["skeleton"]
            
    print(f"Loaded {len(skeletons)} skeletons.")
    
    # Load Labels and Merge
    dataset = []
    label_files = glob.glob(str(LABEL_DIR / "*.json"))
    
    for f in label_files:
        stem = Path(f).stem
        if stem in skeletons:
            with open(f) as jf:
                label_data = json.load(jf)
                
            entry = {
                "prompt": json.dumps(label_data), # Profile as Input
                "completion": skeletons[stem]     # Symbolic Tokens as Target
            }
            dataset.append(entry)
            
    # Save
    with open(OUTPUT_FILE, "w") as f:
        for item in dataset:
            f.write(json.dumps(item) + "\n")
            
    print(f"✅ Created Planner Dataset with {len(dataset)} examples: {OUTPUT_FILE}")

if __name__ == "__main__":
    main()
