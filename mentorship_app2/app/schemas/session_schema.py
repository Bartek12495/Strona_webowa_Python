# app/schemas/session_schema.py
from pydantic import BaseModel
from datetime import datetime
from typing import Optional,List
from .message_schema import MessageResponse

# 1. Podstawowy schemat sesji używany w listach i podsumowaniach
class SessionResponse(BaseModel):
    id: int
    mentor_id: int
    user_id: int
    status: str # Np. 'active' lub 'finished'
    created_at: datetime
    ended_at: Optional[datetime] # Może być puste, jeśli sesja trwa

    class Config:
        from_attributes = True

# 2. Rozszerzony schemat sesji zawierający całą historię czatu
class SessionWithMessages(BaseModel):
    id: int
    mentor_id: int
    user_id: int
    status: str
    # Lista wiadomości przypisanych do tej sesji
    # Domyślnie pusta lista, aby uniknąć błędów przy braku wiadomości
    messages: Optional[List[MessageResponse]] = []

    class Config:
        from_attributes = True