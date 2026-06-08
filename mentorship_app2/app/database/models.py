# app/database/models.py
from sqlalchemy import Column, Integer, String, TIMESTAMP,Text
from sqlalchemy import Enum
from sqlalchemy import ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from .database import Base

# 1. Tabela Użytkowników - przechowuje dane kont, profile i role
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(String, nullable=False)# Określa czy użytkownik to mentor czy uczeń
    created_at = Column(TIMESTAMP, server_default=func.now())
    bio = Column(String, nullable=True)
    level = Column(Enum('beginner', 'junior', 'mid', 'senior', name='user_level'), nullable=True)
    mentoring_description = Column(String, nullable=True)# Opis potrzebny dla AI do dopasowania

    # Relacja wiele-do-wielu z technologiami
    technologies = relationship(
        "Technology",
        secondary="user_technologies",
        back_populates="users"
    )

# 2. Tabela Technologii - słownik dostępnych umiejętności
class Technology(Base):
    __tablename__ = "technologies"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)

    users = relationship(
        "User",
        secondary="user_technologies",
        backref="tech_users"
    )

# Tabela łącząca dla relacji User <-> Technology
class UserTechnology(Base):
    __tablename__ = "user_technologies"

    user_id = Column(Integer, ForeignKey("users.id",ondelete="CASCADE"), primary_key=True)
    technology_id = Column(Integer, ForeignKey("technologies.id",ondelete="CASCADE"), primary_key=True)

# 3. Tabela Sesji - zarządza procesem mentoringowym (czatami)
class UserSession(Base):
    __tablename__ = "sessions"

    id = Column(Integer, primary_key=True, index=True)
    mentor_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"))
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"))

    status = Column(String, default="active")# active lub finished
    created_at = Column(TIMESTAMP, server_default=func.now())
    ended_at = Column(TIMESTAMP, nullable=True)

# 4. Tabela Wiadomości - przechowuje całą historię rozmów
class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"))
    sender_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"))

    content = Column(Text, nullable=False)
    created_at = Column(TIMESTAMP, server_default=func.now())

# 5. Tabela Recenzji - system ocen po zakończeniu współpracy
class Review(Base):
    __tablename__ = "reviews"

    id = Column(Integer, primary_key=True, index=True)
    
    # Gwarantuje tylko jedną opinię na sesję
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), unique=True, nullable=False)
    
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)# Autor oceny
    mentor_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)# Oceniany mentor

    rating = Column(Integer, nullable=False) # Skala 1-5
    comment = Column(Text, nullable=True)     
    created_at = Column(TIMESTAMP, server_default=func.now())