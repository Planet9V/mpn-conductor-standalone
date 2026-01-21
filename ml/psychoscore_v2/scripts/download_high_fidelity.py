"""
High-Fidelity Speech Dataset Downloader (Phase 15.7) - ROBUST VERSION

Downloads RAVDESS (Speech + Song) directly from Zenodo.
Bypasses HuggingFace 'datasets' script issues.

Sources:
- Speech: https://zenodo.org/record/1188976/files/Audio_Speech_Actors_01-24.zip
- Song:   https://zenodo.org/record/1188976/files/Audio_Song_Actors_01-24.zip

Process:
1. Download ZIPs
2. Extract
3. Normalize to 32kHz
4. Generate Metadata
"""

import os
import json
import requests
import zipfile
import shutil
import torch
import torchaudio
import numpy as np
from pathlib import Path
from tqdm import tqdm
import soundfile as sf

# Configuration
OUTPUT_DIR = Path("data/speech_training")
AUDIO_DIR = OUTPUT_DIR / "audio_32k"
METADATA_FILE = OUTPUT_DIR / "train_spectrograms.jsonl"
TEMP_DIR = OUTPUT_DIR / "temp_downloads"
TARGET_SR = 32000

# Zenodo API Record ID
RECORD_ID = "1188976"

def get_download_urls():
    """Query Zenodo API to get direct download links."""
    print(f"🔍 Querying Zenodo API for Record {RECORD_ID}...")
    api_url = f"https://zenodo.org/api/records/{RECORD_ID}"
    
    try:
        resp = requests.get(api_url, timeout=30)
        resp.raise_for_status()
        data = resp.json()
        
        urls = {}
        target_files = {
            "Audio_Speech_Actors_01-24.zip": "ravdess_speech",
            "Audio_Song_Actors_01-24.zip": "ravdess_song"
        }
        
        for file_monitor in data.get('files', []):
            fname = file_monitor.get('key')
            if fname in target_files:
                # The API provides a "self" link which is the download content
                urls[target_files[fname]] = file_monitor['links']['self']
                
        if len(urls) != 2:
            print("⚠️ Warning: Could not find all expected files in Zenodo response.")
            print(f"Found: {list(urls.keys())}")
            
        return urls
        
    except Exception as e:
        print(f"❌ API Query Failed: {e}")
        # Fallback (Manual) if API fails, though unlikely to work if API fails
        return {
            "ravdess_speech": "https://zenodo.org/record/1188976/files/Audio_Speech_Actors_01-24.zip?download=1",
            "ravdess_song": "https://zenodo.org/record/1188976/files/Audio_Song_Actors_01-24.zip?download=1"
        }

URLS = {} # Will be populated in main()

# Mapping: Emotion -> Psychometrics (Trauma, Entropy, RSI)
EMOTION_MAP = {
    # RAVDESS Filename codes: 01=neutral, 02=calm, 03=happy, 04=sad, 05=angry, 06=fearful, 07=disgust, 08=surprised
    "01": {"name": "neutral",   "trauma": 0.1, "entropy": 0.1, "rsi": 0.3},
    "02": {"name": "calm",      "trauma": 0.0, "entropy": 0.0, "rsi": 0.2},
    "03": {"name": "happy",     "trauma": 0.0, "entropy": 0.6, "rsi": 0.8},
    "04": {"name": "sad",       "trauma": 0.8, "entropy": 0.2, "rsi": 0.1},
    "05": {"name": "angry",     "trauma": 0.6, "entropy": 0.9, "rsi": 0.9},
    "06": {"name": "fearful",   "trauma": 0.9, "entropy": 0.8, "rsi": 0.1},
    "07": {"name": "disgust",   "trauma": 0.5, "entropy": 0.4, "rsi": 0.2},
    "08": {"name": "surprised", "trauma": 0.2, "entropy": 0.9, "rsi": 0.6},
}

def ensure_dirs():
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    TEMP_DIR.mkdir(parents=True, exist_ok=True)

def download_file(url: str, dest: Path):
    """Download file with progress bar."""
    if dest.exists():
        # Check if valid size (>1MB)
        if dest.stat().st_size > 1024 * 1024:
            print(f"✅ {dest.name} already exists. Skipping download.")
            return
        else:
            print(f"⚠️ {dest.name} is too small ({dest.stat().st_size} bytes). Deleting and redownloading...")
            dest.unlink()

    print(f"⬇️ Downloading {url}...")
    
    max_retries = 3
    for attempt in range(max_retries):
        try:
            response = requests.get(url, stream=True, timeout=60)
            
            # Validation
            if "text/html" in response.headers.get("content-type", ""):
                print(f"❌ Error: Received HTML instead of file. URL might be invalid or require login.")
                print(f"   Final URL: {response.url}")
                return

            total_size = int(response.headers.get("content-length", 0))
            block_size = 1024 * 1024 # 1MB

            with open(dest, "wb") as f, tqdm(
                desc=dest.name,
                total=total_size,
                unit="iB",
                unit_scale=True,
                unit_divisor=1024,
            ) as bar:
                for data in response.iter_content(block_size):
                    size = f.write(data)
                    bar.update(size)
            
            # Success
            return
            
        except (requests.exceptions.ReadTimeout, requests.exceptions.ConnectionError) as e:
            print(f"⚠️ Timeout/Error on attempt {attempt+1}/{max_retries}: {e}")
            if attempt < max_retries - 1:
                print("   Retrying in 5 seconds...")
                import time
                time.sleep(5)
            else:
                print("❌ Failed after max retries.")
                raise e

def unzip_file(zip_path: Path, extract_to: Path):
    """Unzip file."""
    print(f"📦 Extracting {zip_path.name}...")
    with zipfile.ZipFile(zip_path, 'r') as zip_ref:
        zip_ref.extractall(extract_to)

def process_audio_file(file_path: Path, save_path: Path) -> float:
    """Normalize and save audio."""
    # Use soundfile directly to bypass torchaudio/torchcodec issues
    try:
        data, sr = sf.read(file_path)
        
        # Convert to tensor: (Time, Channels) -> (Channels, Time)
        if data.ndim == 1:
            data = data[:, np.newaxis] # Add channel dim
            
        data = data.transpose() # (C, T)
        waveform = torch.from_numpy(data).float()
    except Exception as e:
        print(f"Failed to read {file_path} with soundfile: {e}")
        raise e
    
    # Resample
    if sr != TARGET_SR:
        resampler = torchaudio.transforms.Resample(sr, TARGET_SR)
        waveform = resampler(waveform)
        
    # Mix to mono
    if waveform.shape[0] > 1:
        waveform = torch.mean(waveform, dim=0, keepdim=True)
        
    # check for nan
    if torch.isnan(waveform).any():
        print(f"NaN detected in {file_path}")
        return 0.0

    # Save via soundfile directly
    # Tensor (C, T) -> Numpy (T, C)
    save_data = waveform.transpose(0, 1).numpy()
    sf.write(save_path, save_data, TARGET_SR)
    
    return waveform.shape[1] / TARGET_SR

def process_ravdess_files():
    """Walk directories and process processed wavs."""
    records = []
    
    # RAVDESS extraction structure is usually Actor_XX/*.wav
    # We look for all wavs
    
    wav_files = list(TEMP_DIR.rglob("*.wav"))
    print(f"Found {len(wav_files)} WAV files. Processing...")
    
    for wav in tqdm(wav_files):
        try:
            parts = wav.stem.split("-")
            
            if len(parts) != 7:
                continue
                
            emotion_code = parts[2]
            
            if emotion_code not in EMOTION_MAP:
                print(f"Skipping {wav.name} (emotion {emotion_code} not in map)")
                continue
                
            meta = EMOTION_MAP[emotion_code]
            
            dest_name = f"ravdess_{wav.stem}.wav"
            dest_path = AUDIO_DIR / dest_name
            
            duration = process_audio_file(wav, dest_path)
            
            records.append({
                "id": wav.stem,
                "path": str(dest_path),
                "source": "RAVDESS",
                "emotion": meta["name"],
                "duration": duration,
                "psychometrics": {k:v for k,v in meta.items() if k != "name"}
            })
            
        except Exception as e:
            print(f"Error processing {wav.name}: {e}")
            import traceback
            traceback.print_exc()
            
    return records

def main():
    ensure_dirs()
    global URLS 
    
    zip_speech = TEMP_DIR / "RAVDESS_Speech.zip"
    zip_song = TEMP_DIR / "RAVDESS_Song.zip"
    
    # 0. Check Local Files First (Bypass API if found)
    speech_exists = zip_speech.exists() and zip_speech.stat().st_size > 1024*1024
    song_exists = zip_song.exists() and zip_song.stat().st_size > 1024*1024
    
    if speech_exists and song_exists:
        print("✅ Found both datasets locally. Skipping download.")
        URLS = {}
    elif speech_exists:
        print("✅ Found Speech dataset locally.")
        print("⚠️ Song dataset missing. Proceeding with Speech only options or attempting download.")
        # Only fetch URLs if we really need them (and API works)
        # For now, we assume if Speech is here, we proceed with it.
        URLS = {} 
    else:
        # 1. Get Dynamic URLs (Only if needed)
        URLS = get_download_urls()
        
        if "ravdess_speech" in URLS:
            download_file(URLS["ravdess_speech"], zip_speech)
        else:
            print("❌ Skipping Speech download (URL not found)")

        if "ravdess_song" in URLS:
            download_file(URLS["ravdess_song"], zip_song)
        else:
            print("❌ Skipping Song download (URL not found)")
    
    # 2. Extract
    if zip_speech.exists() and zip_speech.stat().st_size > 1024*1024:
        unzip_file(zip_speech, TEMP_DIR / "speech")
    
    if zip_song.exists() and zip_song.stat().st_size > 1024*1024:
        unzip_file(zip_song, TEMP_DIR / "song")
    
    # 3. Process
    records = process_ravdess_files()
    
    # 4. Save Metadata
    print(f"💾 Saving {len(records)} records to {METADATA_FILE}...")
    with open(METADATA_FILE, 'w') as f:
        for r in records:
            f.write(json.dumps(r) + '\n')
            
    # Cleanup (Optional - keep for now)
    # shutil.rmtree(TEMP_DIR)
    
    print("✅ High-Fidelity Pipeline Complete!")

if __name__ == "__main__":
    main()
