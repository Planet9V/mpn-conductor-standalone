import json
import random
import argparse
from pathlib import Path
from sklearn.model_selection import train_test_split

DATA_DIR = Path("ml/psychoscore_v2/data")
INPUT_FILE = DATA_DIR / "preference_dataset.jsonl"

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    
    random.seed(args.seed)
    
    if not INPUT_FILE.exists():
        print(f"❌ Input file {INPUT_FILE} not found.")
        return
        
    with open(INPUT_FILE) as f:
        lines = f.readlines()
        
    data = [json.loads(line) for line in lines]
    print(f"Loaded {len(data)} examples.")
    
    # 80/20 Split
    train, val = train_test_split(data, test_size=0.2, random_state=args.seed)
    
    # Save
    with open(DATA_DIR / "train_dpo.jsonl", "w") as f:
        for item in train:
            f.write(json.dumps(item) + "\n")
            
    with open(DATA_DIR / "val_dpo.jsonl", "w") as f:
        for item in val:
            f.write(json.dumps(item) + "\n")
            
    print(f"✅ Split Complete:")
    print(f"   Train: {len(train)} -> {DATA_DIR / 'train_dpo.jsonl'}")
    print(f"   Val:   {len(val)}   -> {DATA_DIR / 'val_dpo.jsonl'}")

if __name__ == "__main__":
    main()
