# app/routers/recommendations.py
import os
import json
from google import genai
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.database.models import User
from app.routers.auth import get_current_user

router = APIRouter(prefix="/recommendations", tags=["AI Recommendations"])

# Inicjalizacja klienta Google GenAI przy użyciu klucza API
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

# 1. Dopasowywania mentorów przez AI
@router.post("/match")
async def get_ai_recommendations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        # Sprawdzenie, czy uczeń uzupełnił opis potrzebny do analizy
        if not current_user.mentoring_description:
            raise HTTPException(status_code=400, detail="Brak opisu w profilu.")

        # Pobranie listy wszystkich mentorów z bazy danych
        mentors = db.query(User).filter(User.role == "mentor").all()
        if not mentors:
            return []

        # Przygotowanie minimalistycznego kontekstu dla AI (oszczędność tokenów)
        mentors_context = [
            {"id": m.id, "desc": m.mentoring_description or m.bio or ""}
            for m in mentors if m.id != current_user.id
        ]

        # 2. Prompt do AI
        prompt = (
            f"Uczeń: {current_user.mentoring_description}. "
            f"Mentorzy: {json.dumps(mentors_context)}. "
            f"Wybierz 3 ID i napisz 1 zdanie uzasadnienia po polsku. "
            f"Zwróć TYLKO czysty JSON: [{{'id': 1, 'reason': 'tekst'}}]"
        )

        # Wywołanie modelu 2.5 Flash Lite
        response = client.models.generate_content(
            model="gemini-2.5-flash-lite",
            contents=prompt
        )
        # 3. Parsowanie odpowiedzi tekstowej AI do formatu JSON
        text_data = response.text.strip()
        start = text_data.find("[")
        end = text_data.rfind("]") + 1
        
        if start == -1 or end == 0:
            print(f"Debug AI: {text_data}")
            raise ValueError("AI zwróciło tekst zamiast JSON.")

        # Zwrócenie sparsowanej listy rekomendacji do frontendu
        return json.loads(text_data[start:end])

    except Exception as e:
        print(f"Błąd krytyczny: {str(e)}")
        # Przekazanie błędu do użytkownika w celu łatwiejszego debugowania
        raise HTTPException(status_code=500, detail=str(e))
    
