from datasets import load_from_disk
import pprint

DATA_DIR = "ml/psychoscore_v2/data"
try:
    dataset = load_from_disk(f"{DATA_DIR}/xmidi")
    print("✅ Loaded xmidi dataset.")
    print(dataset)
    
    sample = dataset["train"][0]
    print("\n🔍 Sample[0]['notes'] Keys:", sample["notes"].keys())
    # Print first 2 elements of each list in the dict
    print("\n🎵 'notes' Content Sample:")
    for k, v in sample["notes"].items():
        print(f"  {k}: {v[:5]}")
    
except Exception as e:
    print(f"❌ Error: {e}")
