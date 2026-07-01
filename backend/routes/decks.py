from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from backend.database.database import get_db
from backend.models import domain
from backend.schemas import schemas

router = APIRouter(prefix="/decks", tags=["decks"])

@router.get("/", response_model=List[schemas.DeckResponse])
def get_decks(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return db.query(domain.Deck).offset(skip).limit(limit).all()

@router.post("/", response_model=schemas.DeckResponse)
def create_deck(deck: schemas.DeckCreate, db: Session = Depends(get_db)):
    db_deck = domain.Deck(**deck.model_dump())
    db.add(db_deck)
    db.commit()
    db.refresh(db_deck)
    return db_deck
