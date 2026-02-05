#!/bin/bash
# Convert VSCO-2-CE WAV samples to MP3 and organize by instrument
# This script processes the 256OrchestralSamples pack

SOURCE_DIR="/Users/jim/Documents/NPM_Music_Conductor_App/vsco_raw/256OrchestralSamples"
OUTPUT_DIR="/Users/jim/Documents/NPM_Music_Conductor_App/public/audio/samples"

# Check if ffmpeg is installed
if ! command -v ffmpeg &> /dev/null; then
    echo "❌ ffmpeg not found. Please install: brew install ffmpeg"
    exit 1
fi

echo "🎵 Converting VSCO-2-CE samples to MP3..."

# Create output directories
mkdir -p "$OUTPUT_DIR/violin"
mkdir -p "$OUTPUT_DIR/viola"
mkdir -p "$OUTPUT_DIR/cello"
mkdir -p "$OUTPUT_DIR/contrabass"
mkdir -p "$OUTPUT_DIR/trumpet"
mkdir -p "$OUTPUT_DIR/trombone"
mkdir -p "$OUTPUT_DIR/french_horn"
mkdir -p "$OUTPUT_DIR/tuba"
mkdir -p "$OUTPUT_DIR/flute"
mkdir -p "$OUTPUT_DIR/bassoon"
mkdir -p "$OUTPUT_DIR/harp"
mkdir -p "$OUTPUT_DIR/timpani"
mkdir -p "$OUTPUT_DIR/piano"

# Function to convert WAV to MP3
convert_sample() {
    local src="$1"
    local dest="$2"
    ffmpeg -y -i "$src" -codec:a libmp3lame -qscale:a 2 -ar 44100 "$dest" 2>/dev/null
}

# Extract pitch from filename (e.g., "VlnEns_susVib_A3_v1.wav" -> "A3")
extract_pitch() {
    echo "$1" | grep -oE '[A-G](#)?[0-9]' | head -1
}

# Process each instrument type
echo "📦 Processing Violin samples..."
for f in "$SOURCE_DIR"/VlnEns_susVib_*.wav; do
    [ -f "$f" ] || continue
    pitch=$(extract_pitch "$(basename "$f")")
    [ -n "$pitch" ] && convert_sample "$f" "$OUTPUT_DIR/violin/${pitch}.mp3"
done

echo "📦 Processing Viola samples..."
for f in "$SOURCE_DIR"/ViolaEns_susvib_*.wav; do
    [ -f "$f" ] || continue
    pitch=$(extract_pitch "$(basename "$f")")
    [ -n "$pitch" ] && convert_sample "$f" "$OUTPUT_DIR/viola/${pitch}.mp3"
done

echo "📦 Processing Cello samples..."
for f in "$SOURCE_DIR"/CelloEns_susvib_*.wav; do
    [ -f "$f" ] || continue
    pitch=$(extract_pitch "$(basename "$f")")
    [ -n "$pitch" ] && convert_sample "$f" "$OUTPUT_DIR/cello/${pitch}.mp3"
done

echo "📦 Processing Contrabass samples..."
for f in "$SOURCE_DIR"/Sum_JBCtbss_pizz_*.wav; do
    [ -f "$f" ] || continue
    pitch=$(extract_pitch "$(basename "$f")")
    [ -n "$pitch" ] && convert_sample "$f" "$OUTPUT_DIR/contrabass/${pitch}.mp3"
done

echo "📦 Processing Trumpet samples..."
for f in "$SOURCE_DIR"/Sum_SHTrumpet_sus*.wav; do
    [ -f "$f" ] || continue
    pitch=$(extract_pitch "$(basename "$f")")
    [ -n "$pitch" ] && convert_sample "$f" "$OUTPUT_DIR/trumpet/${pitch}.mp3"
done

echo "📦 Processing Trombone samples..."
for f in "$SOURCE_DIR"/7TbnEns_sus_*.wav; do
    [ -f "$f" ] || continue
    pitch=$(extract_pitch "$(basename "$f")")
    [ -n "$pitch" ] && convert_sample "$f" "$OUTPUT_DIR/trombone/${pitch}.mp3"
done

echo "📦 Processing French Horn samples..."
for f in "$SOURCE_DIR"/SGHorn_sus_*.wav; do
    [ -f "$f" ] || continue
    pitch=$(extract_pitch "$(basename "$f")")
    [ -n "$pitch" ] && convert_sample "$f" "$OUTPUT_DIR/french_horn/${pitch}.mp3"
done

echo "📦 Processing Tuba samples..."
for f in "$SOURCE_DIR"/Tuba3_sfz_*.wav; do
    [ -f "$f" ] || continue
    pitch=$(extract_pitch "$(basename "$f")")
    [ -n "$pitch" ] && convert_sample "$f" "$OUTPUT_DIR/tuba/${pitch}.mp3"
done

echo "📦 Processing Flute samples..."
for f in "$SOURCE_DIR"/LDFlute_susvib_*.wav; do
    [ -f "$f" ] || continue
    pitch=$(extract_pitch "$(basename "$f")")
    [ -n "$pitch" ] && convert_sample "$f" "$OUTPUT_DIR/flute/${pitch}.mp3"
done

echo "📦 Processing Bassoon samples..."
for f in "$SOURCE_DIR"/PSBassoon_*.wav; do
    [ -f "$f" ] || continue
    pitch=$(extract_pitch "$(basename "$f")")
    [ -n "$pitch" ] && convert_sample "$f" "$OUTPUT_DIR/bassoon/${pitch}.mp3"
done

echo "📦 Processing Harp samples..."
for f in "$SOURCE_DIR"/KSHarp_*.wav; do
    [ -f "$f" ] || continue
    pitch=$(extract_pitch "$(basename "$f")")
    [ -n "$pitch" ] && convert_sample "$f" "$OUTPUT_DIR/harp/${pitch}.mp3"
done

echo "📦 Processing Timpani samples..."
# Timpani samples are named by number, we'll map them to pitches
# Timpani1 = D2, Timpani2 = F2, Timpani3 = A2, Timpani4 = C3, Timpani5 = E3
convert_sample "$SOURCE_DIR/Timpani1_Hit_v3_rr4_Sum.wav" "$OUTPUT_DIR/timpani/D2.mp3"
convert_sample "$SOURCE_DIR/Timpani2_Hit_v3_rr3_Sum.wav" "$OUTPUT_DIR/timpani/F2.mp3"
convert_sample "$SOURCE_DIR/Timpani3_Hit_v3_rr5_Sum.wav" "$OUTPUT_DIR/timpani/A2.mp3"
convert_sample "$SOURCE_DIR/Timpani4_Hit_v3_rr4_Sum.wav" "$OUTPUT_DIR/timpani/C3.mp3"
convert_sample "$SOURCE_DIR/Timpani5_Hit_v3_rr4_Sum.wav" "$OUTPUT_DIR/timpani/E3.mp3"

# Summary
echo ""
echo "✅ Conversion complete! Sample counts:"
for dir in violin viola cello contrabass trumpet trombone french_horn tuba flute bassoon harp timpani piano; do
    count=$(ls -1 "$OUTPUT_DIR/$dir"/*.mp3 2>/dev/null | wc -l)
    echo "   $dir: $count samples"
done
