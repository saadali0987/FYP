from pydantic import BaseModel

class ConfidenceScores(BaseModel):
    category: float
    subcategory: float
    color: float
    occasion: float
    gender: float
    culture: float

class ClassificationResponse(BaseModel):
    category: str
    subcategory: str
    color: str
    occasion: str
    gender: str
    culture: str
    confidence: ConfidenceScores
