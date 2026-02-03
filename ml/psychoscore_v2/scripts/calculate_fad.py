
import argparse
import os
import torch
from audiocraft.metrics import FrechetAudioDistance
from audiocraft.data.audio import audio_read

def calculate_fad(generated_dir, reference_dir, limit=None):
    """
    Calculate Frechet Audio Distance (FAD) between generated samples and reference audio.
    Lower score = better quality / more similar to reference distribution.
    """
    print(f"📉 Calculating FAD Score...")
    print(f"   Generated: {generated_dir}")
    print(f"   Reference: {reference_dir}")

    # Initialize metric
    # 'vggish' is the standard embedding model for FAD
    fad_metric = FrechetAudioDistance(use_pca=False, use_activation=False, verbose=False) 
    
    # Load generated samples
    gen_files = [os.path.join(generated_dir, f) for f in os.listdir(generated_dir) if f.endswith('.wav')]
    if limit:
        gen_files = gen_files[:limit]
    
    if not gen_files:
        print("❌ No generated .wav files found.")
        return None

    # Load reference samples
    ref_files = [os.path.join(reference_dir, f) for f in os.listdir(reference_dir) if f.endswith('.wav')]
    if limit:
        ref_files = ref_files[:limit]

    if not ref_files:
        print("❌ No reference .wav files found.")
        return None

    print(f"   Processing {len(gen_files)} generated vs {len(ref_files)} reference files...")

    # Evaluate
    # AudioCraft's FAD implementation handles directory paths directly in some versions, 
    # but here we might need to pass the tensors if using the low-level API.
    # However, standard usage often involves evaluating two folders.
    
    # Let's try the direct metric update method if available, or just use the high level score
    # Note: AudioCraft FAD often expects a specific folder structure or list of files
    
    score = fad_metric.compute(generated_dir, reference_dir)
    
    print(f"✅ FAD Score: {score}")
    return score

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Calculate FAD Score for Psychoscore v2")
    parser.add_argument("--gen_dir", type=str, required=True, help="Directory with generated samples")
    parser.add_argument("--ref_dir", type=str, required=True, help="Directory with reference audio (ground truth)")
    parser.add_argument("--limit", type=int, default=100, help="Limit number of files to process")
    
    args = parser.parse_args()
    
    calculate_fad(args.gen_dir, args.ref_dir, args.limit)
