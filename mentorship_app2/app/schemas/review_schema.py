# app/schemas/review_schema.py
from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

# 1. Schemat służący do przesyłania nowej oceny przez użytkownika
class ReviewCreate(BaseModel):
    session_id: int
    # Walidacja: ocena musi być liczbą całkowitą od 1 do 5
    rating: int = Field(..., ge=1, le=5, description="Ocena od 1 do 5")
    comment: Optional[str] = None # Komentarz nie jest obowiązkowy

# 2. Schemat odpowiedzi serwera zawierający pełne dane o recenzji
class ReviewResponse(BaseModel):
    id: int
    session_id: int
    user_id: int  
    mentor_id: int
    rating: int
    comment: Optional[str]
    created_at: datetime
    # Pole dodatkowe: przechowuje np. email autora recenzji
    reviewer_name: Optional[str] = None 

    class Config:
        from_attributes = True