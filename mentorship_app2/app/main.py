# app/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database.database import engine, Base
from app.routers import auth, mentors, sessions, messages, reviews,recommendations

# 1. Automatyczne tworzenie tabel w bazie danych na starcie aplikacji
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Mentorship App")

# 2. Konfiguracja CORS - kluczowa dla współpracy z frontendem
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"], # Adres frontendu
    allow_credentials=True,
    allow_methods=["*"],  # Pozwala na wszystkie metody (GET, POST, PUT, DELETE)
    allow_headers=["*"],  # Pozwala na wszystkie nagłówki (np. Authorization dla JWT)
)

# 3. Rejestracja routerów - dzięki temu endpointy są widoczne w systemie i dokumentacji
app.include_router(auth.router)
app.include_router(mentors.router)
app.include_router(sessions.router)
app.include_router(messages.router)
app.include_router(reviews.router)
app.include_router(recommendations.router)

# 4. Endpoint testowy
@app.get("/")
def read_root():
    return {"message": "FastAPI działa i łączy się z bazą!"}