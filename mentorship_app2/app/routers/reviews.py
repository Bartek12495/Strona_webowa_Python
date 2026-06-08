# app/routers/reviews.py
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session as DBSession

# Importujemy narzędzia bazy danych, modele i schematy
from app.database.database import get_db 
from app.database.models import UserSession, Review 
from app.schemas.review_schema import ReviewCreate, ReviewResponse
from app.crud.review_crud import create_review, get_reviews_by_mentor
from app.routers.auth import get_current_user

router = APIRouter(prefix="/reviews", tags=["Reviews"])

# 1. Endpoint do wystawiania nowej oceny po zakończeniu sesji
@router.post("/{session_id}", response_model=ReviewResponse)
def add_review(
    session_id: int,
    data: ReviewCreate,
    db: DBSession = Depends(get_db),
    current_user = Depends(get_current_user)
):
    # Weryfikacja istnienia sesji
    session_obj = db.query(UserSession).filter(UserSession.id == session_id).first()

    if not session_obj:
        raise HTTPException(status_code=404, detail="Nie znaleziono sesji")

    # Bezpieczeństwo: Sprawdzenie, czy to uczeń przypisany do tej sesji wystawia ocenę
    if current_user.id != session_obj.user_id:
        raise HTTPException(status_code=403, detail="Tylko uczeń przypisany do sesji może wystawić ocenę")

    # Logika biznesowa: Ocena jest możliwa tylko dla sesji ze statusem 'finished'
    if session_obj.status != "finished":
        raise HTTPException(status_code=400, detail="Można ocenić tylko zakończoną sesję")

    # Blokada duplikatów: Jedna sesja może mieć tylko jedną recenzję
    existing = db.query(Review).filter(Review.session_id == session_id).first()
    if existing:
        raise HTTPException(status_code=400, detail="Ta sesja została już oceniona")

    # Zapisanie recenzji w bazie danych
    return create_review(
        db=db, 
        session_obj=session_obj, 
        user_id=current_user.id, 
        rating=data.rating, 
        comment=data.comment
    )

# # 2. Pobieranie średniej oceny gwiazdkowej dla konkretnego mentora
# @router.get("/mentor/{mentor_id}")
# def mentor_rating(mentor_id: int, db: DBSession = Depends(get_db)):
#     rating = get_mentor_rating(db, mentor_id)
#     return {
#         "mentor_id": mentor_id,
#         "average_rating": rating
#     }

# 3. Pobieranie listy wszystkich komentarzy i ocen dla danego mentora
@router.get("/mentor/{mentor_id}/reviews", response_model=list[ReviewResponse])
def get_all_mentor_reviews(mentor_id: int, db: DBSession = Depends(get_db)):
    """
    Pobiera pełną listę wszystkich recenzji wraz z informacją, kto je wystawił.
    """
    return get_reviews_by_mentor(db, mentor_id)