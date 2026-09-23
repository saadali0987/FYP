import torch
import torch.nn.functional as F
import json
import clip
from PIL import Image
from typing import Dict, Any

DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
MODEL = None
PREPROCESS = None
EMBEDDINGS = None
METADATA = None

def load_models(embedding_path="digidrobe_embeddings.pt", metadata_path="digidrobe_metadata.json"):
    global MODEL, PREPROCESS, EMBEDDINGS, METADATA
    
    print(f"Loading CLIP model on {DEVICE}...")
    MODEL, PREPROCESS = clip.load("ViT-B/32", device=DEVICE)
    MODEL.eval()
    
    print(f"Loading embeddings from {embedding_path} and metadata from {metadata_path}...")
    EMBEDDINGS = torch.load(embedding_path, map_location=DEVICE, weights_only=False)
    with open(metadata_path, "r") as f:
        METADATA = json.load(f)
        
    print("Models and embeddings loaded successfully.")

def aggregate_probs(probs: torch.Tensor, labels: list) -> Dict[str, float]:
    """Aggregate probabilities for duplicate labels."""
    agg = {}
    for p, l in zip(probs.tolist(), labels):
        agg[l] = agg.get(l, 0.0) + p
    return agg

def classify_image(image: Image.Image) -> Dict[str, Any]:
    if MODEL is None or EMBEDDINGS is None or METADATA is None:
        raise RuntimeError("Models and embeddings are not fully loaded.")
        
    # Preprocess and encode image
    img_tensor = PREPROCESS(image).unsqueeze(0).to(DEVICE)
    with torch.no_grad():
        emb = F.normalize(MODEL.encode_image(img_tensor).float(), dim=-1)
        
    results = {}
    confidences = {}
    
    fields = ["category", "subcategory", "color", "occasion", "gender", "culture"]
    
    for field in fields:
        if field not in EMBEDDINGS or field not in METADATA:
            continue
            
        field_emb = EMBEDDINGS[field].to(DEVICE)
        labels = METADATA[field]
        
        # Calculate cosine similarity and probabilities with temperature scaling
        sim = (emb @ field_emb.T).squeeze(0)
        probs = F.softmax(sim * 100, dim=-1)
        
        # Aggregate probabilities for duplicate labels
        agg_probs = aggregate_probs(probs, labels)
        
        # Find best prediction
        best_label = max(agg_probs.items(), key=lambda x: x[1])
        
        results[field] = best_label[0]
        confidences[field] = best_label[1]
        
    return {
        "predictions": results,
        "confidences": confidences
    }
