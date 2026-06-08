# app/routers/mentors.py
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.crud.user_crud import get_mentors_filtered
from app.schemas.user_schema import MentorResponse
from typing import Optional

# Definicja routera dla funkcjonalności związanych z mentorami
router = APIRouter(prefix="/mentors", tags=["mentors"])

# 1. Pobieranie listy mentorów z możliwością filtrowania i sortowania
@router.get("/", response_model=list[MentorResponse])
def list_mentors(
    db: Session = Depends(get_db),
    tech_id: Optional[int] = None,# Opcjonalny filtr po ID technologii
    sort_by_rating: str = "false"  # Parametr otrzymywany z frontendu jako tekst
):
    # Konwersja napisu z URL na wartość logiczną (Boolean)
    should_sort = sort_by_rating.lower() == "true"
    # Wywołanie logiki CRUD z przekazanymi filtrami
    return get_mentors_filtered(db, tech_id=tech_id, sort_by_rating=should_sort)