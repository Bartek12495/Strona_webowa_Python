#app/crud/review_crud.py
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database.models import Review, User 

# 1. Tworzy nową recenzję dla sesji i przypisuje jej autora
def create_review(db: Session, session_obj, user_id: int, rating: int, comment: str):
    new_review = Review(
        session_id=session_obj.id,
        user_id=user_id,
        mentor_id=session_obj.mentor_id,
        rating=rating,
        comment=comment
    )
    db.add(new_review)
    db.commit()
    db.refresh(new_review)
    
    # Pobieramy email autora, aby wyświetlić go przy recenzji w odpowiedzi
    user = db.query(User).filter(User.id == user_id).first()
    new_review.reviewer_name = user.email if user else "Anonim"
    
    return new_review

# # 2. Oblicza średnią ocenę mentora na podstawie wszystkich recenzji
# def get_mentor_rating(db: Session, mentor_id: int):
#     avg = db.query(func.avg(Review.rating)).filter(Review.mentor_id == mentor_id).scalar()
#     # Zwraca zaokrągloną średnią lub 0.0, jeśli brak ocen
#     return round(float(avg), 2) if avg is not None else 0.0

# 3. Pobiera listę wszystkich recenzji mentora wraz z adresami email autorów
def get_reviews_by_mentor(db: Session, mentor_id: int):
    # Łączymy tabelę Review z User, aby wyciągnąć e-mail recenzenta
    results = db.query(Review, User.email).join(User, Review.user_id == User.id).filter(
        Review.mentor_id == mentor_id
    ).all()
    
    reviews = []
    for review, email in results:
        # Przypisujemy email do tymczasowego pola w obiekcie, aby frontend mógł go wyświetlić
        review.reviewer_name = email
        reviews.append(review)
    return reviews