# app/schemas/user_schema.py

from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime

# 1. Dane wymagane do utworzenia nowego konta
class UserCreate(BaseModel):
    email: EmailStr # Automatyczna walidacja formatu e-mail
    password: str
    role: str # Określa czy to uzytkownik czy mentor

# 2. Schemat używany przy procesie logowania
class UserLogin(BaseModel):
    email: EmailStr
    password: str

# 3. Informacje o technologiach (używane wewnątrz profilu użytkownika)
class TechnologyResponse(BaseModel):
    id: int
    name: str

    class Config:
        from_attributes = True
        
# 4. Pełna odpowiedź o profilu użytkownika (np. dla endpointu /me)
class UserResponse(BaseModel):
    id: int
    email: EmailStr
    role: str
    bio: Optional[str] = None
    level: Optional[str] = None # Poziom doświadczenia
    mentoring_description: Optional[str] = None
    technologies: List[TechnologyResponse] = []

    class Config:
        from_attributes = True

# 5. Dane, które użytkownik może samodzielnie zaktualizować w profilu
class UserUpdate(BaseModel):
    bio: Optional[str] = None
    level: Optional[str] = None
    mentoring_description: Optional[str] = None


# 6. Prosty schemat do dodawania technologii
class TechRequest(BaseModel):
    name: str

# 7. Specjalny profil mentora widoczny na liście wyszukiwania
class MentorResponse(BaseModel):
    id: int
    email: EmailStr
    bio: Optional[str]= None
    level: Optional[str]= None
    mentoring_description: Optional[str] = None
    technologies: List[TechnologyResponse]= []
    # Dodatkowe pole na średnią ocen wyliczoną z recenzji
    average_rating: float = 0.0

    class Config:
        from_attributes = True

