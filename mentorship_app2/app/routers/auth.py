# app/routers/auth.py

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm  
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.schemas.user_schema import UserCreate, UserResponse, UserUpdate
from app.crud.user_crud import create_user, get_user_by_email,delete_user,update_user_profile,add_technology_to_user
from app.core.security import verify_password, create_access_token, decode_token 

router = APIRouter(prefix="/auth", tags=["auth"])

# Wyciągania tokena z nagłówka Authorization
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")


# Funkcja zabezpieczająca: sprawdza czy token jest poprawny i zwraca zalogowanego użytkownika
def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
):
    payload = decode_token(token)# Odszyfrowanie danych z tokena

    if payload is None:
        raise HTTPException(status_code=401, detail="Invalid token")

    email = payload.get("sub")
    user = get_user_by_email(db, email)

    if user is None:
        raise HTTPException(status_code=401, detail="User not found")

    return user

# --- ENDPOINTY ---

# 1. Rejestracja nowego użytkownika
@router.post("/register")
def register(user: UserCreate, db: Session = Depends(get_db)):
    existing_user = get_user_by_email(db, user.email)
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already exists")
    new_user = create_user(db, user.email, user.password, user.role)
    return {"message": "User created", "user_id": new_user.id}

# 2. Logowanie: wymiana hasła na token dostępu
@router.post("/login")
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
   # .username w formularzu to email użytkownika
    db_user = get_user_by_email(db, form_data.username) 

    if not db_user or not verify_password(form_data.password, db_user.password_hash):
        raise HTTPException(status_code=400, detail="Invalid credentials")
    
    # Tworzenie podpisanego tokena JWT
    token = create_access_token({"sub": db_user.email})
    
    return {"access_token": token, "token_type": "bearer"}

# 3. Pobieranie danych aktualnie zalogowanego profilu
@router.get("/me", response_model=UserResponse)
def get_me(current_user = Depends(get_current_user)):
    return current_user


# 4. Aktualizacja informacji w profilu (np. bio, poziom doświadczenia)
@router.put("/me", response_model=UserResponse)
def update_me(
    user_data: UserUpdate, 
    current_user = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    updated_user = update_user_profile(db, current_user, user_data) 
    return updated_user

# 5. Dodawanie nowej technologii (umiejętności) do konta
@router.post("/me/add-technology")
def add_technology(
    tech_name: str,
    current_user = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    tech = add_technology_to_user(db, current_user, tech_name)
    return {"message": f"Added {tech.name}"}

# 6. Usuwanie konta aktualnie zalogowanego użytkownika
@router.delete("/me/delete", status_code=status.HTTP_200_OK)
def delete_my_account(
    current_user = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    # Wywołujemy funkcję z CRUD przekazując ID zalogowanego użytkownika
    success = delete_user(db, user_id=current_user.id)

    if not success:
        raise HTTPException(status_code=404, detail="User not found")

    return {"message": "Account successfully deleted"}
