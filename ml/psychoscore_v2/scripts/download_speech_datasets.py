"""
Dataset Download Script for Speech Emotion Recognition

Downloads EMO-DB (German) and IEMOCAP (English) emotional speech datasets
for training the speech emotion recognition pipeline.

Usage:
    python scripts/download_speech_datasets.py --target_dir data/speech
"""

import argparse
import os
import urllib.request
import zipfile
import tarfile
from pathlib import Path
from typing import Optional
import shutil


def download_file(url: str, target_path: str, description: str = "file") -> bool:
    """
    Download a file with progress reporting.
    
    Args:
        url: Download URL
        target_path: Local file path
        description: Description for progress
        
    Returns:
        True if successful
    """
    try:
        print(f"Downloading {description}...")
        print(f"  URL: {url}")
        print(f"  Target: {target_path}")
        
        # Simple download (for small files)
        urllib.request.urlretrieve(url, target_path)
        
        print(f"  ✓ Downloaded: {os.path.getsize(target_path) / 1024 / 1024:.1f} MB")
        return True
        
    except Exception as e:
        print(f"  ✗ Failed: {e}")
        return False


def download_emodb(target_dir: str) -> bool:
    """
    Download EMO-DB (Berlin Database of Emotional Speech).
    
    EMO-DB is a free German emotional speech database with:
    - 535 utterances
    - 10 actors (5 male, 5 female)
    - 7 emotions: anger, boredom, disgust, fear, happiness, sadness, neutral
    
    URL: http://emodb.bilderbar.info/download/
    
    Args:
        target_dir: Target directory
        
    Returns:
        True if successful
    """
    emodb_dir = os.path.join(target_dir, "emodb")
    os.makedirs(emodb_dir, exist_ok=True)
    
    # EMO-DB is available as a free download
    emodb_url = "http://emodb.bilderbar.info/download/download.zip"
    zip_path = os.path.join(emodb_dir, "emodb.zip")
    
    if os.path.exists(os.path.join(emodb_dir, "wav")):
        print("EMO-DB already downloaded, skipping...")
        return True
    
    # Download
    success = download_file(emodb_url, zip_path, "EMO-DB (German Emotions)")
    
    if success:
        print("Extracting EMO-DB...")
        try:
            with zipfile.ZipFile(zip_path, 'r') as z:
                z.extractall(emodb_dir)
            os.remove(zip_path)
            print("  ✓ Extracted successfully")
            
            # List contents
            wav_files = list(Path(emodb_dir).rglob("*.wav"))
            print(f"  Found {len(wav_files)} audio files")
            return True
        except Exception as e:
            print(f"  ✗ Extraction failed: {e}")
            return False
    
    return False


def setup_iemocap_placeholder(target_dir: str) -> bool:
    """
    Create placeholder for IEMOCAP dataset.
    
    IEMOCAP requires institutional access and cannot be directly downloaded.
    This creates a placeholder with instructions.
    
    Args:
        target_dir: Target directory
        
    Returns:
        True
    """
    iemocap_dir = os.path.join(target_dir, "iemocap")
    os.makedirs(iemocap_dir, exist_ok=True)
    
    readme_content = """# IEMOCAP Dataset

## About
The Interactive Emotional Dyadic Motion Capture (IEMOCAP) database is a 
multimodal emotional speech dataset containing:
- 12 hours of audiovisual data
- 10 actors in dyadic sessions
- Emotions: anger, happiness, sadness, neutral, frustration, excitement, fear, surprise, disgust

## Access
IEMOCAP is not freely downloadable. You must request access from USC:

1. Visit: https://sail.usc.edu/iemocap/
2. Fill out the IEMOCAP release agreement form
3. Submit to: sail@usc.edu
4. Once approved, you'll receive download credentials

## After downloading
Place the extracted files in this directory:
- Session1/
- Session2/
- Session3/
- Session4/
- Session5/

## Alternative: Use RAVDESS
If you need a freely available English emotional speech dataset, consider:
RAVDESS: https://zenodo.org/record/1188976

This is smaller but freely available.
"""
    
    readme_path = os.path.join(iemocap_dir, "README.md")
    with open(readme_path, "w") as f:
        f.write(readme_content)
    
    print("IEMOCAP placeholder created")
    print(f"  See: {readme_path}")
    print("  Note: IEMOCAP requires institutional access from USC")
    
    return True


def download_ravdess(target_dir: str) -> bool:
    """
    Download RAVDESS dataset as a freely available alternative.
    
    RAVDESS (Ryerson Audio-Visual Database of Emotional Speech and Song):
    - 7,356 files
    - 24 professional actors (12 male, 12 female)
    - 8 emotions: calm, happy, sad, angry, fearful, surprise, disgust, neutral
    
    This is freely available from Zenodo.
    
    Args:
        target_dir: Target directory
        
    Returns:
        True if successful
    """
    ravdess_dir = os.path.join(target_dir, "ravdess")
    os.makedirs(ravdess_dir, exist_ok=True)
    
    if os.path.exists(os.path.join(ravdess_dir, "Actor_01")):
        print("RAVDESS already downloaded, skipping...")
        return True
    
    # RAVDESS is available on Zenodo (multiple files)
    print("RAVDESS Download Information:")
    print("  The full RAVDESS dataset is ~24GB across multiple files.")
    print("  You can download it from: https://zenodo.org/record/1188976")
    print("")
    print("  For automated download, consider using zenodo_get:")
    print("    pip install zenodo_get")
    print("    zenodo_get 1188976 -o", ravdess_dir)
    
    # Create placeholder README
    readme_content = """# RAVDESS Dataset

## Download Instructions
The Ryerson Audio-Visual Database of Emotional Speech and Song.

Download from Zenodo:
https://zenodo.org/record/1188976

Or use zenodo_get:
```bash
pip install zenodo_get
zenodo_get 1188976 -o .
```

## Contents
- 7,356 audio files
- 24 actors (12 male, 12 female)
- 8 emotions: calm, happy, sad, angry, fearful, surprise, disgust, neutral

## Citation
Livingstone SR, Russo FA (2018) The Ryerson Audio-Visual Database of 
Emotional Speech and Song (RAVDESS): A dynamic, multimodal set of facial 
and vocal expressions in North American English. PLoS ONE 13(5): e0196391.
"""
    
    readme_path = os.path.join(ravdess_dir, "README.md")
    with open(readme_path, "w") as f:
        f.write(readme_content)
    
    return True


def main():
    parser = argparse.ArgumentParser(description="Download Speech Emotion Datasets")
    parser.add_argument("--target_dir", type=str, default="data/speech",
                        help="Target directory for datasets")
    parser.add_argument("--skip_emodb", action="store_true",
                        help="Skip EMO-DB download")
    parser.add_argument("--skip_iemocap", action="store_true",
                        help="Skip IEMOCAP placeholder")
    parser.add_argument("--include_ravdess", action="store_true",
                        help="Include RAVDESS (free alternative)")
    
    args = parser.parse_args()
    
    # Create target directory
    os.makedirs(args.target_dir, exist_ok=True)
    
    print("=" * 60)
    print("SPEECH EMOTION DATASET DOWNLOADER")
    print("=" * 60)
    
    results = {}
    
    # EMO-DB (German)
    if not args.skip_emodb:
        print("\n[1/3] EMO-DB (German)")
        results["emodb"] = download_emodb(args.target_dir)
    
    # IEMOCAP (English - requires access)
    if not args.skip_iemocap:
        print("\n[2/3] IEMOCAP (English)")
        results["iemocap"] = setup_iemocap_placeholder(args.target_dir)
    
    # RAVDESS (Free alternative)
    if args.include_ravdess:
        print("\n[3/3] RAVDESS (Free English)")
        results["ravdess"] = download_ravdess(args.target_dir)
    
    # Summary
    print("\n" + "=" * 60)
    print("DOWNLOAD SUMMARY")
    print("=" * 60)
    for dataset, success in results.items():
        status = "✓" if success else "✗"
        print(f"  {status} {dataset}")
    
    print(f"\nDatasets location: {args.target_dir}")


if __name__ == "__main__":
    main()
