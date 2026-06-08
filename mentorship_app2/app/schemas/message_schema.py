# app/schemas/message_schema.py
from pydantic import BaseModel
from datetime import datetime

# 1. Schemat danych przychodzących od użytkownika podczas wysyłania wiadomości
class MessageCreate(BaseModel):
    content: str # Tylko treść jest wymagana w żądaniu

# 2. Schemat danych wychodzących z serwera do frontendu
class MessageResponse(BaseModel):
    id: int
    session_id: int
    sender_id: int
    content: str
    created_at: datetime

    class Config:
        # Pozwala Pydanticowi na współpracę z obiektami bazy danych SQLAlchemy
        from_attributes = True