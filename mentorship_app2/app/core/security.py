# app/core/security.py
import os
from passlib.context import CryptContext
from datetime import datetime, timedelta
from jose import jwt, JWTError  
from dotenv import load_dotenv

# Wczytanie zmiennych środowiskowych z pliku .env
load_dotenv()

# Konfiguracja kluczy i algorytmów pobierana z pliku .env (z wartościami domyślnymi)
SECRET_KEY = os.getenv("SECRET_KEY", "klucz_domyslny") 
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", 60))

# Konfiguracja biblioteki passlib do bezpiecznego haszowania haseł algorytmem bcrypt
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


# 1.Funkcja zamieniająca hasło tekstowe na bezpieczny skrót (hash) przed zapisem do bazy
def hash_password(password: str) -> str:
    return pwd_context.hash(password)


# 2.Funkcja weryfikująca, czy hasło podane przy logowaniu pasuje do hasha zapisanego w bazie
def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


# 3.Funkcja tworząca token JWT, który służy do uwierzytelniania użytkownika w kolejnych zapytaniach
def create_access_token(data: dict):
    to_encode = data.copy()
    # Obliczenie czasu wygaśnięcia tokena na podstawie aktualnej godziny i ustawień
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    # Dodanie pola 'exp' (expiration) do danych tokena
    to_encode.update({"exp": expire})
    # Podpisanie tokena kluczem prywatnym i zwrócenie gotowego ciągu znaków
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


# 4. Odczytuje dane z tokena i sprawdza jego ważność
def decode_token(token: str):
    try:
        # Weryfikacja podpisu i daty ważności tokena
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        return None # Zwraca None, jeśli token jest błędny lub wygasł