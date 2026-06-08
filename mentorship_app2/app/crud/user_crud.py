# app/crud/user_crud.py
from sqlalchemy.orm import Session, joinedload
from app.database.models import User,Technology, UserTechnology, Review
from app.core.security import hash_password
from sqlalchemy import func, desc,text
from typing import Optional, List

# 1.Pobiera użytkownika na podstawie adresu email wraz z przypisanymi technologiami
def get_user_by_email(db: Session, email: str):
    return db.query(User).options(joinedload(User.technologies)).filter(User.email == email).first()

# 2.Tworzy nowego użytkownika, haszuje hasło i zapisuje rolę (użytkownik/mentor)
def create_user(db: Session, email: str, password: str, role: str):
    hashed_password = hash_password(password)

    new_user = User(
        email=email,
        password_hash=hashed_password,
        role=role
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user

# 3.Aktualizuje opcjonalne pola profilu, takie jak bio czy opis mentoringu
def update_user_profile(db, user, data):
    if data.bio is not None:
        user.bio = data.bio
    if data.level is not None:
        user.level = data.level
    if data.mentoring_description is not None:
        user.mentoring_description = data.mentoring_description

    db.commit()
    db.refresh(user)
    return user


# 4. Usuwanie konta
def delete_user(db: Session, user_id: int) -> bool:
    
    # Wykonujemy zapytanie usuwające użytkownika bezpośrednio z tabeli
    result = db.execute(
        text("DELETE FROM users WHERE id = :user_id"), 
        {"user_id": user_id}
    )
    
    # Zapisujemy zmianę w bazie danych. 
    db.commit()
    
    # Jeśli rowcount > 0, to znaczy, że użytkownik istniał i został pomyślnie skasowany.
    return result.rowcount > 0

# 5.Sprawdza czy technologia istnieje; jeśli nie, tworzy nową w bazie danych
def get_or_create_technology(db, name: str):
    tech = db.query(Technology).filter(Technology.name == name).first()
    if not tech:
        tech = Technology(name=name)
        db.add(tech)
        db.commit()
        db.refresh(tech)
    return tech

# 6.Przypisuje technologię do użytkownika, unikając duplikatów w tabeli
def add_technology_to_user(db, user, tech_name: str):
    tech = get_or_create_technology(db, tech_name)

    existing = db.query(UserTechnology).filter_by(
        user_id=user.id,
        technology_id=tech.id
    ).first()

    if not existing:
        user_tech = UserTechnology(user_id=user.id, technology_id=tech.id)
        db.add(user_tech)
        db.commit()

    return tech

# # 7.Pobiera podstawową listę wszystkich użytkowników z rolą mentora
# def get_mentors(db):
#     return db.query(User).options(joinedload(User.technologies)).filter(User.role == "mentor").all()

# 8.Zaawansowane pobieranie mentorów z filtrowaniem po technologii i sortowaniem według ocen
def get_mentors_filtered(db: Session, tech_id: Optional[int] = None, sort_by_rating: bool = False):
    # Obliczamy średnią ocenę za pomocą agregacji SQL; func.coalesce zamienia NULL na 0.0
    avg_rating_label = func.coalesce(func.avg(Review.rating), 0.0).label("average_rating")

    # Budowanie zapytania z JOIN do tabeli Review i grupowaniem po ID użytkownik
    query = db.query(User, avg_rating_label)\
        .outerjoin(Review, Review.mentor_id == User.id)\
        .options(joinedload(User.technologies))\
        .filter(User.role == "mentor")\
        .group_by(User.id)

    # Opcjonalne filtrowanie po konkretnym ID technologii
    if tech_id:
        query = query.join(User.technologies).filter(Technology.id == tech_id)

    # Opcjonalne sortowanie malejące według wyliczonej średniej ocen
    if sort_by_rating:
        query = query.order_by(desc("average_rating"))
    
    results = query.all()

    # Dynamiczne przypisywanie obliczonej oceny do obiektu użytkownika przed zwróceniem
    mentors = []
    for user, avg_rating in results:
        user.average_rating = avg_rating
        mentors.append(user)
        
    return mentors