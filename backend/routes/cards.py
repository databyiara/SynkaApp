from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from backend.database.database import get_db
from backend.models import domain
from backend.schemas import schemas

router = APIRouter(prefix="/cards", tags=["cards"])

@router.get("/deck/{deck_id}", response_model=List[schemas.CardResponse])
def get_cards_by_deck(deck_id: str, skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return db.query(domain.Card).filter(domain.Card.deckId == deck_id).offset(skip).limit(limit).all()

@router.post("/", response_model=schemas.CardResponse)
def create_card(card: schemas.CardCreate, db: Session = Depends(get_db)):
    db_card = domain.Card(**card.model_dump())
    db.add(db_card)
    db.commit()
    db.refresh(db_card)
    return db_card
