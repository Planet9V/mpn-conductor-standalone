#!/usr/bin/env python3
import os
import sys
import yaml
import json
from pathlib import Path

def print_result(check_name, status, details=""):
    symbol = "✅" if status else "❌"
    print(f"{symbol} {check_name}: {details}")
    return status

def check_file_exists(path, description):
    exists = os.path.exists(path)
    size = os.path.getsize(path) if exists else 0
    details = f"Found ({size/1024/1024:.2f} MB)" if exists else "Missing"
    return print_result(description, exists, details)

def diagnose_v2_integration():
    print("\n🔍 PSYCHOSCORE v2 INTEGRATION DIAGNOSTICS")
    print("=========================================")
    
    ROOT_DIR = Path(__file__).parent.parent
    CHECKPOINTS_DIR = ROOT_DIR / "checkpoints"
    CONFIG_DIR = ROOT_DIR / "config"
    
    all_passed = True
    
    # 1. Check Config
    print("\n1️⃣ Configuration Check")
    config_path = CONFIG_DIR / "model_selection.yaml"
    if check_file_exists(config_path, "Model Selection Config"):
        try:
            with open(config_path) as f:
                config = yaml.safe_load(f)
            
            # Verify v2 settings
            v2_conf = config.get("v2", {})
            lora_path = v2_conf.get("lora_path")
            
            print(f"   ℹ️ Configured LoRA Path: {lora_path}")
            
            if lora_path and (ROOT_DIR / lora_path).exists():
                 print_result("LoRA Path Valid", True)
            else:
                 print_result("LoRA Path Valid", False, f"Path {lora_path} logic incorrect")
                 all_passed = False
                 
        except Exception as e:
            print_result("Config Parsing", False, str(e))
            all_passed = False
    else:
        all_passed = False

    # 2. Check Model Assets
    print("\n2️⃣ Model Assets (LoRA)")
    lora_dir = CHECKPOINTS_DIR / "lora_performance"
    
    checks = [
        (lora_dir / "adapter_model.safetensors", "Adapter Weights"),
        (lora_dir / "adapter_config.json", "Adapter Config")
    ]
    
    for path, desc in checks:
        if not check_file_exists(path, desc):
            all_passed = False
            
    # 3. Check Voice Analysis Module
    print("\n3️⃣ Voice Analysis (Phase 15)")
    voice_checks = [
        (ROOT_DIR / "models/speech_emotion.py", "Speech Emotion Model Code"),
        (ROOT_DIR / "audio_analysis/voice_endpoint.py", "Voice Endpoint Code")
    ]
    for path, desc in voice_checks:
        if not check_file_exists(path, desc):
             all_passed = False

    # 4. Environment Safety Check
    print("\n4️⃣ Environment Compatibility")
    py_version = sys.version.split()[0]
    print(f"   ℹ️ Python Version: {py_version}")
    
    if "3.14" in py_version:
        print_result("Environment Limit", True, "Python 3.14 detected (Safe Mode Diagnostics)")
        print("   ⚠️ Note: Full audiocraft inference skipped due to known Spacy/Pydantic issues.")
    else:
        print_result("Environment Limit", True, "Standard Environment")

    print("\n" + "="*40)
    if all_passed:
        print("🎉 DIAGNOSTICS PASSED: v2 Integration appears complete.")
        sys.exit(0)
    else:
        print("⚠️ DIAGNOSTICS FAILED: Issues found.")
        sys.exit(1)

if __name__ == "__main__":
    diagnose_v2_integration()
