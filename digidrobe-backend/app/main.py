from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
from PIL import Image
import io

from app.schemas import ClassificationResponse, ConfidenceScores
from app.model import load_models, classify_image

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Load the ML model on startup
    try:
        load_models()
    except Exception as e:
        print(f"Warning: Failed to load models on startup: {e}")
        print("Please ensure `digidrobe_embeddings.pt` and `digidrobe_metadata.json` are in the project root.")
    yield
    # Clean up on shutdown if needed

app = FastAPI(title="DigiDrobe API", lifespan=lifespan)

@app.get("/health")
def health_check():
    from app.model import MODEL, EMBEDDINGS
    if MODEL is not None and EMBEDDINGS is not None:
        return {"status": "ok", "model_loaded": True}
    return {"status": "startup", "model_loaded": False}

@app.post("/classify", response_model=ClassificationResponse)
async def classify(file: UploadFile = File(...)):
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")
        
    try:
        contents = await file.read()
        image = Image.open(io.BytesIO(contents)).convert("RGB")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid image file: {str(e)}")
        
    try:
        result = classify_image(image)
        
        preds = result["predictions"]
        confs = result["confidences"]
        
        return ClassificationResponse(
            category=preds.get("category", "Unknown"),
            subcategory=preds.get("subcategory", "Unknown"),
            color=preds.get("color", "Unknown"),
            occasion=preds.get("occasion", "Unknown"),
            gender=preds.get("gender", "Unknown"),
            culture=preds.get("culture", "Unknown"),
            confidence=ConfidenceScores(
                category=confs.get("category", 0.0),
                subcategory=confs.get("subcategory", 0.0),
                color=confs.get("color", 0.0),
                occasion=confs.get("occasion", 0.0),
                gender=confs.get("gender", 0.0),
                culture=confs.get("culture", 0.0)
            )
        )
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Classification failed: {str(e)}")
