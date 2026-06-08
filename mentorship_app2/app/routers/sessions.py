# app/routers/sessions.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import or_
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.crud import session_crud, message_crud 
from app.schemas.session_schema import SessionResponse, SessionWithMessages
from app.database.models import UserSession
from app.routers.auth import get_current_user
from typing import List


router = APIRouter(
    prefix="/sessions",
    tags=["sessions"]
)

# 1. Inicjowanie nowej sesji współpracy z mentorem
@router.post("/{mentor_id}", response_model=SessionResponse)
def create_new_session(
    mentor_id: int,
    current_user = Depends(get_current_user), # Weryfikacja zalogowanego użytkownika
    db: Session = Depends(get_db)
):
    # Walidacja uprawnień: Tylko osoby z rolą 'użytkownik' mogą prosić o sesję
    if current_user.role != "użytkownik":
        raise HTTPException(
            status_code=403, 
            detail="Tylko uczniowie mogą inicjować sesje z mentorem."
        )

    # Blokada logiczna: Uniemożliwia zapisanie się na sesję do samego siebie
    if current_user.id == mentor_id:
        raise HTTPException(
            status_code=400, 
            detail="Nie możesz zapisać się na sesję do samego siebie."
        )

    # Wywołanie logiki CRUD do utworzenia rekordu sesji
    return session_crud.create_session(db, user_id=current_user.id, mentor_id=mentor_id)

# 2. Pobieranie listy aktywnych sesji zalogowanego użytkownika
@router.get("/", response_model=List[SessionResponse])
def get_my_sessions(
    current_user = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Zwraca sesje, w których aktualny użytkownik bierze udział
    return session_crud.get_user_sessions(db, user_id=current_user.id)


# 3. Zmiana statusu sesji na zakończoną (zamknięcie czatu)
@router.put("/{session_id}/finish", response_model=SessionResponse)
def end_session(
    session_id: int,
    current_user = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    session = session_crud.finish_session(db, session_id)

    if not session:
        raise HTTPException(status_code=404, detail="Nie znaleziono takiej sesji")

    # Weryfikacja: Tylko uczeń lub mentor danej sesji może ją zamknąć
    if session.user_id != current_user.id and session.mentor_id != current_user.id:
        raise HTTPException(status_code=403, detail="Nie masz uprawnień do zakończenia tej sesji")

    return session


# 4. Pobieranie historii wszystkich zakończonych sesji użytkownika
@router.get("/my-history", response_model=List[SessionResponse])
def get_my_finished_sessions(
    current_user = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Pobiera sesje o statusie 'finished', gdzie user był uczniem LUB mentorem
    sessions = db.query(UserSession).filter(
        (UserSession.user_id == current_user.id) | (UserSession.mentor_id == current_user.id),
        UserSession.status == "finished"
    ).all()
    
    return sessions
