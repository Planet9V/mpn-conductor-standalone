import argparse
from pathlib import Path
from datasets import load_from_disk
from symusic import Score, Track, Note, ControlChange, TimeSignature, Tempo
import tqdm

DATA_DIR = Path("ml/psychoscore_v2/data")
# Default MIDI parameters for reconstruction
TPQ = 960
BPM = 120.0
TICKS_PER_SEC = TPQ * (BPM / 60.0)

def seconds_to_ticks(seconds):
    return int(seconds * TICKS_PER_SEC)

def create_score_from_maestro(sample):
    """
    Convert Maestro 'notes' dict (seconds) to Symusic Score (ticks).
    Assumes constant 120 BPM for structural consistency.
    """
    score = Score()
    score.ticks_per_quarter = TPQ
    
    # Add default Tempo and Time Signature
    score.tempos.append(Tempo(time=0, qpm=BPM))
    score.time_signatures.append(TimeSignature(time=0, numerator=4, denominator=4))
    
    # Maestro is Piano (Single Track usually)
    track = Track(program=0, is_drum=False, name="Piano")
    
    notes_dict = sample["notes"]
    # keys: start, end, pitch, velocity, duration
    count = len(notes_dict["start"])
    
    for i in range(count):
        start_sec = notes_dict["start"][i]
        duration_sec = notes_dict["duration"][i]
        # End is start + duration (redundant but check)
        
        start_tick = seconds_to_ticks(start_sec)
        dur_tick = seconds_to_ticks(duration_sec)
        
        # Clip to valid range
        velocity = min(127, max(0, dict.get(notes_dict, "velocity", [100]*count)[i]))
        pitch = min(127, max(0, notes_dict["pitch"][i]))
        
        track.notes.append(Note(time=start_tick, duration=dur_tick, pitch=pitch, velocity=velocity))
        
    score.tracks.append(track)
    return score

def main():
    parser = argparse.ArgumentParser(description="Psychoscore v2 Data Sampler")
    parser.add_argument("--limit", type=int, default=10, help="Limit number of samples to process")
    parser.add_argument("--output", type=str, default="ml/psychoscore_v2/data/processed_midi", help="Output directory")
    args = parser.parse_args()
    
    out_dir = Path(args.output)
    out_dir.mkdir(parents=True, exist_ok=True)
    
    try:
        dataset = load_from_disk(DATA_DIR / "xmidi")  # Load cached Maestro
        print(f"✅ Loaded xmidi: {len(dataset['train'])} training samples.")
        
        count = 0
        for sample in tqdm.tqdm(dataset["train"]):
            if count >= args.limit:
                break
                
            sid = Path(sample["midi_filename"]).stem
            score = create_score_from_maestro(sample)
            
            # Save MIDI
            out_file = out_dir / f"{sid}.mid"
            score.dump_midi(str(out_file))
            
            count += 1
            
        print(f"🎉 Processed {count} samples to {out_dir}")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    main()
