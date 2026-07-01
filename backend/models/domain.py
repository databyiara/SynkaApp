from sqlalchemy import Column, String, Integer, Float, ForeignKey
from sqlalchemy.orm import relationship
from backend.database.database import Base

class Deck(Base):
    __tablename__ = "decks"

    id = Column(String, primary_key=True, index=True)
    name = Column(String, index=True)
    description = Column(String, nullable=True)
    icon = Column(String, nullable=True)
    color = Column(String, nullable=True)
    coverImage = Column(String, nullable=True)
    categoryId = Column(String, nullable=True)
    createdAt = Column(Integer)

    cards = relationship("Card", back_populates="deck")

class Card(Base):
    __tablename__ = "cards"

    id = Column(String, primary_key=True, index=True)
    deckId = Column(String, ForeignKey("decks.id"))
    front = Column(String)
    back = Column(String)
    tags = Column(String)
    status = Column(String)
    easeFactor = Column(Float)
    interval = Column(Integer)
    nextReviewDate = Column(Integer)
    reviewCount = Column(Integer)
    lapses = Column(Integer)
    createdAt = Column(Integer)
    frontAudio = Column(String, nullable=True)
    backAudio = Column(String, nullable=True)
    language = Column(String, nullable=True)
    voice = Column(String, nullable=True)

    deck = relationship("Deck", back_populates="cards")
