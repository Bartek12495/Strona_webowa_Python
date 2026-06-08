# app/crud/session_crud.py
from sqlalchemy import or_
from sqlalchemy.orm import Session
from app.database.models import UserSession 
from datetime import datetime

# 1. Tworzy nową sesję między uczniem a mentorem
def create_session(db: Session, user_id: int, mentor_id: int):
    new_session = UserSession(
        user_id=user_id,
        mentor_id=mentor_id
        # status i created_at zostaną nadane automatycznie przez bazę
    )
    db.add(new_session)
    db.commit()
    db.refresh(new_session)# Pobiera ID sesji wygenerowane przez bazę
    return new_session

# 2. Pobiera wszystkie sesje, w których użytkownik jest uczniem lub mentorem
def get_user_sessions(db: Session, user_id: int):
    # Operator 'or_' pozwala wyświetlić historię rozmów obu stronom
    return db.query(UserSession).filter(
        or_(
            UserSession.user_id == user_id, 
            UserSession.mentor_id == user_id
        )
    ).all()

# 3. Zmienia status sesji na zakończony i zapisuje czas zakończenia
def finish_session(db: Session, session_id: int):
    session = db.query(UserSession).filter(UserSession.id == session_id).first()

    if not session:
        return None

    session.status = "finished"# Ustawienie flagi zakończenia rozmowy
    session.ended_at = datetime.utcnow()

    db.commit()
    db.refresh(session)
    return session