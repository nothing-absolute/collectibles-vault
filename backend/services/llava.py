import torch
from PIL import Image
from transformers import LlavaForConditionalGeneration, AutoProcessor
import json
import re
import os

class LLaVAService:
    def __init__(self):
        self.model = None
        self.processor = None
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        
    def load_model(self):
        """Load LLaVA model - called on first request to save memory"""
        if self.model is not None:
            return
            
        print("Loading LLaVA model...")
        model_id = "llava-hf/llava-1.6-mistral-7b-hf"
        
        self.processor = AutoProcessor.from_pretrained(model_id)
        
        self.model = LlavaForConditionalGeneration.from_pretrained(
            model_id,
            torch_dtype=torch.float16,
            device_map="auto",
            load_in_4bit=True,
        )
        print("LLaVA model loaded successfully")
        
    async def analyze_collectible(self, image: Image.Image) -> dict:
        """Analyze a collectible item from its image"""
        self.load_model()
        
        prompt = """<image>
Analyze this collectible item and provide detailed information. Return ONLY valid JSON with these fields:

{
    "category": "comics|action_figure|trading_card|sports_card|technology|video_game|other",
    "name": "Item name or title",
    "issue_number": "Issue number if applicable, null otherwise",
    "year": "Year if visible or known, null otherwise",
    "publisher": "Publisher or brand name",
    "condition": "mint|near_mint|very_fine|fine|very_good|good|poor",
    "condition_notes": "Brief explanation of condition assessment",
    "notable_features": "Any notable features, variants, or special attributes",
    "variant": "Variant or edition if applicable",
    "confidence": 85
}

Be specific about the item. For comics, include series name and issue number.
For cards, include player name, year, brand, and card number.
For action figures, include character name, brand, and approximate year.
For technology, include device name, brand, and model.

Return ONLY the JSON object, no additional text."""

        inputs = self.processor(text=prompt, images=image, return_tensors="pt").to(self.device)
        
        with torch.no_grad():
            output = self.model.generate(
                **inputs,
                max_new_tokens=500,
                do_sample=False,
                temperature=0.1,
            )
        
        response = self.processor.decode(output[0], skip_special_tokens=True)
        
        # Extract JSON from response
        try:
            # Try to find JSON in the response
            json_match = re.search(r'\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}', response, re.DOTALL)
            if json_match:
                result = json.loads(json_match.group())
                return result
            else:
                return {"raw_response": response, "confidence": 0, "error": "No JSON found"}
        except json.JSONDecodeError as e:
            return {"raw_response": response, "confidence": 0, "error": str(e)}
    
    def generate_ebay_query(self, analysis: dict) -> str:
        """Generate an eBay search query from the analysis"""
        parts = []
        
        if analysis.get("publisher"):
            parts.append(analysis["publisher"])
        
        if analysis.get("name"):
            parts.append(analysis["name"])
        
        if analysis.get("issue_number"):
            parts.append(f"#{analysis['issue_number']}")
        
        if analysis.get("year"):
            parts.append(str(analysis["year"]))
        
        if analysis.get("variant"):
            parts.append(analysis["variant"])
        
        return " ".join(parts)

llava_service = LLaVAService()
