import torch
import json
import clip

DEVICE = "cuda" if torch.cuda.is_available() else "cpu"

METADATA = {
    "category": ["Upperwear", "Lowerwear", "Bottomwear", "Shoes"],
    "subcategory": [
        "T-shirt", "Polo shirt", "Button-down shirt", "Dress shirt", "Flannel shirt", 
        "Sweater", "Cardigan", "Hoodie", "Sweatshirt", "Jacket", "Coat", "Blazer",
        "Jeans", "Chinos", "Trousers", "Dress pants", "Sweatpants", "Joggers", 
        "Shorts", "Skirt", "Dress", "Suit",
        "Sneakers", "Boots", "Dress shoes", "Loafers", "Sandals", "Heels", "Flats"
    ],
    "color": ["Black", "White", "Gray", "Navy Blue", "Blue", "Light Blue", "Red", "Maroon", "Green", "Olive", "Yellow", "Orange", "Purple", "Pink", "Brown", "Beige", "Tan", "Khaki"],
    "occasion": ["Formal", "Casual", "Semi-Formal", "Active", "Loungewear"],
    "gender": ["Male", "Female", "Unisex"],
    "culture": ["Western", "Desi"]
}

# Descriptions help CLIP distinguish between ambiguous words like Lowerwear vs Bottomwear
DESCRIPTIVE_PROMPTS = {
    "category": {
        "Upperwear": "a photo of outer-layer clothing or heavy tops, like a jacket, coat, hoodie, sweater, or blazer",
        "Lowerwear": "a photo of a base-layer shirt or light top, like a t-shirt, polo shirt, button-down shirt, or dress shirt",
        "Bottomwear": "a photo of pants, jeans, trousers, shorts, or a skirt",
        "Shoes": "a photo of footwear, shoes, sneakers, boots, or sandals"
    },
    "culture": {
        "Western": "a photo of western style standard clothing like shirts, suits, hoodies or jeans",
        "Desi": "a photo of south asian traditional desi clothing like a kurta, shalwar kameez, saree, lehenga, or sherwani"
    }
}

def generate_embeddings():
    print(f"Loading CLIP model on {DEVICE}...")
    model, _ = clip.load("ViT-B/32", device=DEVICE)
    model.eval()

    embeddings = {}

    with torch.no_grad():
        for field, labels in METADATA.items():
            print(f"Generating embeddings for {field}...")
            
            # Use descriptive prompts if available, otherwise fallback to generic
            if field in DESCRIPTIVE_PROMPTS:
                prompts = [DESCRIPTIVE_PROMPTS[field][label] for label in labels]
            else:
                prompts = [f"a photo of a {label} clothing item" for label in labels]
                
            text_tokens = clip.tokenize(prompts).to(DEVICE)
            emb = model.encode_text(text_tokens).float()
            # Normalize embeddings for cosine similarity later
            emb = torch.nn.functional.normalize(emb, dim=-1)
            embeddings[field] = emb.cpu()

    # Save to disk
    print("Saving embeddings to digidrobe_embeddings.pt...")
    torch.save(embeddings, "digidrobe_embeddings.pt")

    print("Saving metadata to digidrobe_metadata.json...")
    with open("digidrobe_metadata.json", "w") as f:
        json.dump(METADATA, f, indent=4)

    print("Done! You can now start the FastAPI server.")

if __name__ == "__main__":
    generate_embeddings()
