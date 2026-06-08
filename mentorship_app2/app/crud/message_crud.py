# app/crud/message_crud.py
from sqlalchemy.orm import Session
from app.database.models import Message
from app.schemas.message_schema import MessageCreate

# 1. Tworzy nową wiadomość przypisaną do sesji i użytkownika
def create_session_message(db: Session, session_id: int, sender_id: int, message_data: MessageCreate):
    # Inicjalizacja nowego obiektu wiadomości z przypisaniem do sesji i nadawcy
    new_message = Message(
        session_id=session_id,
        sender_id=sender_id,
        content=message_data.content
        # Pole created_at zostanie uzupełnione automatycznie przez bazę danych
    )
    db.add(new_message)
    db.commit()
    db.refresh(new_message) # Pobiera ID i datę wygenerowaną przez bazę
    return new_message

# 2. Pobiera pełną historię wiadomości dla danej sesji 
def get_session_messages(db: Session, session_id: int):
    return db.query(Message)\
             .filter(Message.session_id == session_id)\
             .order_by(Message.created_at.asc())\
             .all() # Zwraca wiadomości od najstarszej do najnowszej