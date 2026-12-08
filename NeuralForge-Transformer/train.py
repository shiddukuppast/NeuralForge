import math
import torch
from torch.utils.data import Dataset
from sklearn.model_selection import train_test_split
from transformers import (
    AutoTokenizer,
    AutoModelForCausalLM,
    DataCollatorForLanguageModeling,
    Trainer,
    TrainingArguments
)

model_name = "distilbert/distilgpt2"
MAX_LENGTH = 128


print("Loading tokenizer...")
tokenizer = AutoTokenizer.from_pretrained(model_name)
tokenizer.pad_token = tokenizer.eos_token


print("Loading training corpus...")
with open("Dataset/data.txt", "r", encoding="utf-8") as file:
    text = file.read()


paragraphs = [
    p.strip()
    for p in text.split("\n\n")
    if len(p.strip()) > 50
]
print("Total paragraphs:", len(paragraphs))


temp_train, test = train_test_split(
    paragraphs,
    test_size=0.2,
    random_state=42
)
train, valid = train_test_split(
    temp_train,
    test_size=0.2,
    random_state=42
)
print("Training samples:", len(train))
print("Validation samples:", len(valid))
print("Testing samples:", len(test))


class TextDataset(Dataset):
    def __init__(self, texts, tokenizer):
        self.encodings = tokenizer(
            texts,
            truncation=True,
            max_length=MAX_LENGTH,
            padding=False
        )

    def __len__(self):
        return len(self.encodings["input_ids"])

    def __getitem__(self, index):
        return {
            "input_ids": self.encodings["input_ids"][index],
            "attention_mask": self.encodings["attention_mask"][index]
        }



print("Tokenizing paragraphs...")
train_dataset = TextDataset(train, tokenizer)
valid_dataset = TextDataset(valid, tokenizer)
test_dataset = TextDataset(test, tokenizer)



print("Loading DistilGPT2...")
model = AutoModelForCausalLM.from_pretrained(model_name)
model.config.pad_token_id = tokenizer.pad_token_id


data_collator = DataCollatorForLanguageModeling(
    tokenizer=tokenizer,
    mlm=False
)


train_args = TrainingArguments(
    output_dir="./Output",
    num_train_epochs=5,
    per_device_train_batch_size=2,
    per_device_eval_batch_size=2,
    learning_rate=5e-5,
    fp16=False,
    dataloader_pin_memory=False,
    eval_strategy="epoch",
    save_strategy="epoch",
    logging_steps=5,
    report_to="none"
)



trainer = Trainer(
    model=model,
    args=train_args,
    train_dataset=train_dataset,
    eval_dataset=valid_dataset,
    data_collator=data_collator
)


print("\nStarting NeuralForge training...\n")
trainer.train()
print("\nModel Trained successfully")


print("\nEvaluating model...")
results = trainer.evaluate(
    eval_dataset=test_dataset
)
test_loss = results["eval_loss"]
perplexity = math.exp(test_loss)
print("\nTest Loss:", test_loss)
print("Test Perplexity:", perplexity)


save_path = "./Output/final_model"
trainer.save_model(save_path)
tokenizer.save_pretrained(save_path)


print("\nModel trained and saved successfully!")
print("Location:", save_path)