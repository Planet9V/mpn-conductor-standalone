import os
import glob
import subprocess
import argparse
from pathlib import Path
import time

DATA_DIR = Path("ml/psychoscore_v2/data/processed_midi")
AUDIO_DIR = Path("ml/psychoscore_v2/data/audio_renders")
ASSETS_DIR = Path("ml/psychoscore_v2/assets")
FLUIDSYNTH_BIN = "/opt/homebrew/bin/fluidsynth"

def find_soundfont():
    """Find first .sf2 file in assets."""
    sf2_files = list(ASSETS_DIR.rglob("*.sf2"))
    if not sf2_files:
        raise FileNotFoundError(f"No .sf2 SoundFont found in {ASSETS_DIR}")
    return str(sf2_files[0])

def render_midi(midi_path, sf2_path, out_path):
    """Render MIDI to WAV using FluidSynth."""
    cmd = [
        FLUIDSYNTH_BIN,
        "-ni",           # No interactive shell
        "-F", str(out_path), # Fast render to file
        str(sf2_path),
        str(midi_path)
    ]
    # Suppress verbose output
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--limit", type=int, default=10)
    args = parser.parse_args()
    
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    
    try:
        sf2 = find_soundfont()
        print(f"🎹 Using SoundFont: {sf2}")
    except Exception as e:
        print(f"❌ {e}")
        return

    midi_files = glob.glob(str(DATA_DIR / "*.mid"))
    print(f"Found {len(midi_files)} MIDI files.")
    
    count = 0
    for midi_file in midi_files:
        if count >= args.limit:
            break
            
        stem = Path(midi_file).stem
        wav_path = AUDIO_DIR / f"{stem}.wav"
        
        if wav_path.exists():
            continue
            
        print(f"🎵 Rendering {stem}...")
        try:
            render_midi(midi_file, sf2, wav_path)
            count += 1
        except Exception as e:
            print(f"❌ Failed to render {stem}: {e}")
            
    print(f"✅ Rendered {count} audio files to {AUDIO_DIR}")

if __name__ == "__main__":
    main()
