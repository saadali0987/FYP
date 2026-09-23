# DigiDrobe Backend

FastAPI backend for DigiDrobe to run zero-shot image classification using OpenAI CLIP (ViT-B/32).

## Setup

1. Create a virtual environment and configure Python:
```bash
python -m venv venv
source venv/bin/activate  # On Windows, use `venv\Scripts\activate`
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Add your CLIP embedding files to the root directory (where `requirements.txt` is):
- `digidrobe_embeddings.pt`
- `digidrobe_metadata.json`

## Run Locally

Start the development server:
```bash
uvicorn app.main:app --reload
```
The API will be running at `http://127.0.0.1:8000`. 
API documentation is available at `http://127.0.0.1:8000/docs`.

## Endpoints

- `GET /health` - Check if the API is running and model is loaded.
- `POST /classify` - Upload an image to classify (multipart/form-data key `file`). Returns JSON with classification and confidence scores.

## Deployment

For production deployment, use a standard ASGI server like Uvicorn managed by Guvicorn or run it in a Docker container. Make sure your server has enough RAM to load the PyTorch models.
