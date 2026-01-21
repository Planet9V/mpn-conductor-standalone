import os
import argparse
from pathlib import Path
from datasets import load_dataset
from transformers import AutoTokenizer, AutoModelForCausalLM, TrainingArguments, Trainer
from peft import LoraConfig, get_peft_model, TaskType

DATA_FILE = "ml/psychoscore_v2/data/train_planner.jsonl"
OUTPUT_DIR = "ml/psychoscore_v2/models/lora_planner"

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--epochs", type=int, default=3)
    args = parser.parse_args()
    
    # Load Dict Dataset
    dataset = load_dataset("json", data_files=DATA_FILE, split="train")
    
    # Load Model (Small LM for demo)
    model_name = "distilgpt2"
    tokenizer = AutoTokenizer.from_pretrained(model_name)
    tokenizer.pad_token = tokenizer.eos_token
    
    def preprocess(examples):
        inputs = [f"Profile: {p}\nSkeleton: {c}" for p, c in zip(examples["prompt"], examples["completion"])]
        # Tokenize inputs
        model_inputs = tokenizer(inputs, padding="max_length", truncation=True, max_length=512)
        # Set labels = input_ids (for CausalLM auto-regressive training)
        model_inputs["labels"] = model_inputs["input_ids"].copy()
        return model_inputs
        
    tokenized_ds = dataset.map(preprocess, batched=True)
    
    model = AutoModelForCausalLM.from_pretrained(model_name)
    
    # LoRA Config
    peft_config = LoraConfig(
        task_type=TaskType.CAUSAL_LM,
        inference_mode=False,
        r=8,
        lora_alpha=32,
        lora_dropout=0.1
    )
    
    model = get_peft_model(model, peft_config)
    model.print_trainable_parameters()
    
    training_args = TrainingArguments(
        output_dir=OUTPUT_DIR,
        num_train_epochs=args.epochs,
        per_device_train_batch_size=2,
        save_steps=100,
        learning_rate=3e-4,
        logging_steps=10
    )
    
    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=tokenized_ds,
    )
    
    print("🚀 Starting Planner Training...")
    trainer.train()
    
    # Save
    model.save_pretrained(OUTPUT_DIR)
    print(f"✅ LoRA Planner saved to {OUTPUT_DIR}")

if __name__ == "__main__":
    main()
