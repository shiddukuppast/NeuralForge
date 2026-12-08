from __future__ import annotations

import logging

import torch

from app.models.model_loader import LocalModelManager, model_manager
from app.schemas.chat import GenerationSettings

logger = logging.getLogger(__name__)


class GenerationFailedError(RuntimeError):
    """Raised when local text generation fails."""


def generate_response(
    prompt: str,
    generation_settings: GenerationSettings,
    manager: LocalModelManager = model_manager,
) -> str:
    """Generate a continuation from the locally loaded DistilGPT2 model."""
    state = manager.get_state()
    tokenizer = state.tokenizer
    model = state.model
    device = state.device

    clean_prompt = prompt.strip()
    if not clean_prompt:
        raise ValueError("Prompt cannot be empty.")

    max_input_tokens = max(
        16, state.max_positions - generation_settings.max_new_tokens
    )

    try:
        inputs = tokenizer(
            clean_prompt,
            return_tensors="pt",
            truncation=True,
            max_length=max_input_tokens,
            padding=False,
        )
        inputs = {k: v.to(device) for k, v in inputs.items()}
        prompt_token_count = int(inputs["input_ids"].shape[1])

        pad_token_id = (
            tokenizer.pad_token_id
            if tokenizer.pad_token_id is not None
            else tokenizer.eos_token_id
        )

        with torch.inference_mode():
            outputs = model.generate(
                **inputs,
                max_new_tokens=generation_settings.max_new_tokens,
                do_sample=True,
                temperature=generation_settings.temperature,
                top_k=generation_settings.top_k,
                top_p=generation_settings.top_p,
                repetition_penalty=generation_settings.repetition_penalty,
                pad_token_id=pad_token_id,
                eos_token_id=tokenizer.eos_token_id,
            )

        # Slice out prompt tokens so the response does not repeat the user input
        generated_tokens = outputs[0][prompt_token_count:]
        decoded = tokenizer.decode(
            generated_tokens, skip_special_tokens=True
        ).strip()

        if not decoded:
            # Fallback if only EOS/whitespace was produced
            full_decoded = tokenizer.decode(
                outputs[0], skip_special_tokens=True
            ).strip()
            if full_decoded.startswith(clean_prompt):
                decoded = full_decoded[len(clean_prompt) :].strip()
            else:
                decoded = full_decoded

        return decoded or "(Model produced an empty continuation; try adjusting temperature or max_new_tokens.)"
    except Exception as exc:
        logger.exception("Inference failed: %s", exc)
        raise GenerationFailedError(f"Local text generation failed: {exc}") from exc
