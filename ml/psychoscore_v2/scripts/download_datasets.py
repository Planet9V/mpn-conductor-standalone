import os
import argparse
from pathlib import Path
from datasets import load_dataset
from huggingface_hub import login

# Configuration
DATA_DIR = Path("ml/psychoscore_v2/data")
# DATASETS defined below to handle dependencies


def setup_auth():
    """Attempt to login to Hugging Face if token is present."""
    token = os.getenv("HF_TOKEN")
    if token:
        print("🔑 Found HF_TOKEN, logging in...")
        login(token=token)
    else:
        print("⚠️ No HF_TOKEN found. Proceeding with public datasets only.")

def download_dataset(name, repo_id, args):
    print(f"\n⬇️ Downloading {name} ({repo_id})...")
    try:
        # Check if local cache exists
        local_path = DATA_DIR / name
        if local_path.exists() and not args.force:
            print(f"✅ {name} directory exists. Skipping (use --force to overwrite).")
            return

        # Load dataset (CACHE_DIR set to local data dir for portability)
        # Using trust_remote_code=True if needed
        dataset = load_dataset(repo_id, cache_dir=str(DATA_DIR / "cache"), trust_remote_code=True)
        
        # Save to disk for easy loading later
        dataset.save_to_disk(str(local_path))
        print(f"✅ {name} saved to {local_path}.")
        print(f"   Structure: {dataset}")
        
    except Exception as e:
        print(f"❌ Failed to download {name}: {e}")

DATASETS = {
    # "metascore": "metascore/metascore",  # Private/Not Found
    "xmidi": "roszcz/maestro-v1"         # XMIDI Proxy (Maestro)
}

def main():
    parser = argparse.ArgumentParser(description="Download Psychoscore v2 Datasets")
    parser.add_argument("--force", action="store_true", help="Force redownload")
    args = parser.parse_args()

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    setup_auth()

    print(f"🚀 Starting v2 Dataset Pipeline...")
    print(f"📂 Target Directory: {DATA_DIR.resolve()}\n")

    for name, repo_id in DATASETS.items():
        download_dataset(name, repo_id, args)

    # Check for OpenAI Key
    print("\n🔎 Checking for OpenAI API Key (for LLM Labeling)...")
    if os.getenv("OPENAI_API_KEY"):
        print("✅ OPENAI_API_KEY found.")
    else:
        print("⚠️ OPENAI_API_KEY not found. Phase 11.5 (LLM Labeling) will require this.")

if __name__ == "__main__":
    main()
