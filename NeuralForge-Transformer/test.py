import torch
from transformers import AutoTokenizer, AutoModelForCausalLM

# --------------------------------
# 1. Configuration
# --------------------------------

model_path = "./Output/final_model"

device = torch.device("cpu")

print("Loading NeuralForge model...")

# --------------------------------
# 2. Load tokenizer and model
# --------------------------------

tokenizer = AutoTokenizer.from_pretrained(model_path)

model = AutoModelForCausalLM.from_pretrained(model_path)

model.to(device)
model.eval()

print("NeuralForge loaded successfully!\n")


# --------------------------------
# 3. Test prompts
# --------------------------------

test_prompts = [

    "Artificial intelligence is",

    "Machine learning works by",

    "Deep learning uses neural networks to",

    "A Transformer architecture consists of",

    "The Internet of Things connects",

    "IoT sensors are used to",

    "MQTT is a communication protocol that",

    "Smart agriculture uses IoT technology to",

    "Edge computing is important because",

    "Predictive maintenance helps industries"

]


# --------------------------------
# 4. Generate responses
# --------------------------------

for index, prompt in enumerate(test_prompts, 1):

    print("=" * 75)
    print(f"TEST {index}")
    print("=" * 75)

    print("\nPrompt:")
    print(prompt)

    inputs = tokenizer(
        prompt,
        return_tensors="pt"
    ).to(device)

    with torch.no_grad():

        outputs = model.generate(

            **inputs,

            max_new_tokens=80,

            do_sample=True,

            temperature=0.8,

            top_k=50,

            top_p=0.95,

            repetition_penalty=1.2,

            pad_token_id=tokenizer.eos_token_id

        )

    generated_text = tokenizer.decode(
        outputs[0],
        skip_special_tokens=True
    )

    print("\nGenerated text:")
    print(generated_text)

    print("\n")


print("=" * 75)
print("NEURALFORGE TESTING COMPLETED")
print("=" * 75)
