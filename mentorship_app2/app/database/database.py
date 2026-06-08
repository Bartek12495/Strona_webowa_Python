# app/database/db.py
# Konfiguracja bazy danych PostgreSQL
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
import os
from dotenv import load_dotenv

# 1. Ładowanie zmiennych środowiskowych z pliku .env
load_dotenv()  

DB_HOST = os.getenv("DB_HOST")
DB_PORT = os.getenv("DB_PORT")
DB_NAME = os.getenv("DB_NAME")
DB_USER = os.getenv("DB_USER")
DB_PASSWORD = os.getenv("DB_PASSWORD")

# Tworzenie adresu URL do połączenia z bazą danych
DATABASE_URL = f"postgresql://{DB_USER}:{DB_PASSWORD}@{DB_HOST}:{DB_PORT}/{DB_NAME}"

# 2. Inicjalizacja silnika SQLAlchemy i sesji
engine = create_engine(DATABASE_URL)
# SessionLocal tworząca poszczególne połączenia w endpointach
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# 3. Funkcja generująca sesję bazy danych dla każdego zapytania
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        #Zamknięcie połączenia po zakończeniu zapytania
        db.close()