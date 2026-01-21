import json
import glob
import random
from pathlib import Path

DATA_DIR = Path("ml/psychoscore_v2/data")
LABEL_DIR = DATA_DIR / "silver_labels"
SKELETON_FILE = DATA_DIR / "skeleton_dataset.jsonl"
OUTPUT_FILE = DATA_DIR / "train_dpo_symbolic.jsonl"

def main():
    # Load Skeletons
    skeletons = {}
    with open(SKELETON_FILE) as f:
        for line in f:
            item = json.loads(line)
            skeletons[item["stem"]] = item["skeleton"]
            
    print(f"Loaded {len(skeletons)} skeletons.")
    
    # Load Labels
    labels = {}
    label_files = glob.glob(str(LABEL_DIR / "*.json"))
    for f in label_files:
        stem = Path(f).stem
        with open(f) as jf:
            labels[stem] = json.dumps(json.load(jf)) # Prompt as JSON string
            
    # Generate DPO Pairs
    dataset = []
    keys = list(labels.keys())
    
    for stem, prompt in labels.items():
        if stem not in skeletons:
            continue
            
        chosen = skeletons[stem]
        
        # Rejected: Pick random OTHER stem
        others = [k for k in keys if k != stem and k in skeletons]
        if not others:
            continue
            
        rejected_stem = random.choice(others)
        rejected = skeletons[rejected_stem]
        
        entry = {
            "prompt": prompt,
            "chosen": chosen,
            "rejected": rejected
        }
        dataset.append(entry)
        
    # Save
    with open(OUTPUT_FILE, "w") as f:
        for item in dataset:
            f.write(json.dumps(item) + "\n")
            
    print(f"✅ Created DPO Dataset with {len(dataset)} examples: {OUTPUT_FILE}")

if __name__ == "__main__":
    main()
