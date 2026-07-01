from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.routes import decks, cards, audio
from backend.database.database import engine, Base

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Synka API",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # For production, restrict this to frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(decks.router)
app.include_router(cards.router)
app.include_router(audio.router)

@app.get("/")
def root():
    return {"message": "API funcionando"}

@app.get("/health")
def health():
    return {"status": "ok"}
