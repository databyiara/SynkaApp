from pydantic import BaseModel
from typing import List, Optional

class DeckBase(BaseModel):
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None
    color: Optional[str] = None
    coverImage: Optional[str] = None
    categoryId: Optional[str] = None

class DeckCreate(DeckBase):
    id: str
    createdAt: int

class DeckResponse(DeckBase):
    id: str
    createdAt: int

    class Config:
        from_attributes = True

class CardBase(BaseModel):
    front: str
    back: str
    tags: str
    status: str
    easeFactor: float
    interval: int
    nextReviewDate: int
    reviewCount: int
    lapses: int
    frontAudio: Optional[str] = None
    backAudio: Optional[str] = None
    language: Optional[str] = None
    voice: Optional[str] = None

class CardCreate(CardBase):
    id: str
    deckId: str
    createdAt: int

class CardResponse(CardBase):
    id: str
    deckId: str
    createdAt: int

    class Config:
        from_attributes = True
