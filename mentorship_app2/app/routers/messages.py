# app/routers/messages.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.schemas.message_schema import MessageCreate, MessageResponse
from app.crud import message_crud
from app.routers.auth import get_current_user
from app.database.models import UserSession 

router = APIRouter(prefix="/messages", tags=["messages"])

# 1. Endpoint do wysyłania nowej wiadomości w ramach konkretnej sesji
@router.post("/{session_id}", response_model=MessageResponse)
def send_message(
    session_id: int,
    data: MessageCreate,
    current_user = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Weryfikacja: Czy sesja w ogóle istnieje w bazie?
    session = db.query(UserSession).filter(UserSession.id == session_id).first()

    if not session:
        raise HTTPException(status_code=404, detail="Nie znaleziono takiej sesji")

    # Bezpieczeństwo: Czy wysyłający jest uczestnikiem tej rozmowy?
    if current_user.id not in [session.user_id, session.mentor_id]:
        raise HTTPException(status_code=403, detail="Nie należysz do tej sesji czatu")

    # Zapisanie wiadomości przez warstwę CRUD
    return message_crud.create_session_message(
        db, 
        session_id=session_id, 
        sender_id=current_user.id, 
        message_data=data
    )

# 2. Endpoint do pobierania całej historii rozmowy dla danej sesji
@router.get("/{session_id}", response_model=list[MessageResponse])
def read_messages(
    session_id: int,
    current_user = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Weryfikacja istnienia sesji
    session = db.query(UserSession).filter(UserSession.id == session_id).first()

    if not session:
        raise HTTPException(status_code=404, detail="Nie znaleziono takiej sesji")

    # Bezpieczeństwo: Tylko uczeń lub mentor danej sesji może czytać historię
    if current_user.id not in [session.user_id, session.mentor_id]:
        raise HTTPException(status_code=403, detail="Nie masz dostępu do tej historii wiadomości")

    # Pobranie listy wiadomości z bazy
    return message_crud.get_session_messages(db, session_id=session_id)