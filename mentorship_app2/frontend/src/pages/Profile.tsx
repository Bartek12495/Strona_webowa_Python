import { useEffect, useState } from "react";
import API from "../api/api";
import { useNavigate } from "react-router-dom";

// Definicje typów danych odwzorowujące strukturę z backendu FastAPI
type Technology = {
  id: number;
  name: string;
};

type User = {
  id: number;
  email: string;
  role: string;
  bio?: string;
  level?: string;
  mentoring_description?: string;
  technologies?: Technology[]; 
};

export default function Profile() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  
  // Stany lokalne formularza synchronizowane z danymi użytkownika
  const [bio, setBio] = useState("");
  const [level, setLevel] = useState("");
  const [description, setDescription] = useState("");
  const [newTechName, setNewTechName] = useState("");

  const navigate = useNavigate();

  // Pobieranie danych aktualnie zalogowanego użytkownika (na podstawie tokena JWT w nagłówku)
  const fetchUser = async () => {
    try {
      const res = await API.get("/auth/me");
      const userData = res.data;
      setUser(userData);
      // Inicjalizacja stanów edycji wartościami z bazy danych
      setBio(userData.bio || "");
      setLevel(userData.level || "");
      setDescription(userData.mentoring_description || "");
    } catch (err) {
      console.error("Błąd pobierania profilu:", err);
      // W przypadku wygaśnięcia sesji lub błędu auth, czyścimy token i wracamy do logowania
      localStorage.removeItem("token");
      navigate("/");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();
  }, []);

  // Aktualizacja podstawowych informacji o profilu (bio, poziom, opis dla AI)
  const updateProfile = async () => {
    try {
      await API.put("/auth/me", {
        bio: bio,
        level: level,
        mentoring_description: description,
      });
      alert("Profil zaktualizowany!");
      setIsEditing(false); // Wyjście z trybu edycji po sukcesie
      fetchUser();        // Odświeżenie widoku nowymi danymi
    } catch (err) {
      alert("Błąd aktualizacji profilu.");
    }
  };

  // Funkcja bezpowrotnego usuwania konta użytkownika z systemu
  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      "Czy na pewno chcesz bezpowrotnie usunąć swoje konto? Wszystkie Twoje dane zostaną skasowane."
    );

    if (confirmed) {
      try {
        // Wywołanie endpointu DELETE w FastAPI przy użyciu Twojej instancji API
        await API.delete("/auth/me/delete");
        
        // Czyszczenie tokena z pamięci podręcznej przeglądarki
        localStorage.removeItem("token");
        
        alert("Twoje konto zostało pomyślnie usunięte.");
        
        // Przekierowanie użytkownika na stronę główną
        navigate("/");
      } catch (err) {
        console.error("Błąd podczas usuwania konta:", err);
        alert("Nie udało się usunąć konta. Spróbuj ponownie.");
      }
    }
  };

  // Dodawanie nowej umiejętności/technologii do profilu użytkownika
  const handleAddTech = async () => {
    if (!newTechName.trim()) return;
    try {
      // Przesłanie nazwy technologii jako Query Parameter zgodnie z wymaganiami endpointu FastAPI
      await API.post(`/auth/me/add-technology?tech_name=${encodeURIComponent(newTechName.trim())}`);
      
      setNewTechName(""); // Reset pola wpisywania
      fetchUser();        // Ponowne pobranie profilu z nową listą technologii
      alert(`Dodano: ${newTechName}`);
    } catch (err: any) {
      console.error("Błąd:", err.response?.data);
      alert("Nie udało się dodać technologii.");
    }
  };

  if (loading) return <div style={{ color: "white", padding: "20px" }}>Ładowanie profilu...</div>;
  if (!user) return null;
  

  return (
    <div style={{ maxWidth: "600px", margin: "20px auto", padding: "20px", color: "white", fontFamily: "Arial" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <h2>Mój Profil ({user.role})</h2>
        <button 
          onClick={() => { localStorage.removeItem("token"); navigate("/"); }}
          style={{ backgroundColor: "#ff4b4b", color: "white", border: "none", padding: "8px 15px", borderRadius: "5px", cursor: "pointer" }}
        >
          Wyloguj
        </button>
      </div>

      {/* --- SEKCJA PODGLĄDU: Wyświetlanie aktualnych informacji o użytkowniku --- */}
      <div style={{ backgroundColor: "white", color: "black", padding: "20px", borderRadius: "10px", marginBottom: "20px" }}>
        <p><strong>Email:</strong> {user.email}</p>
        <p><strong>Poziom:</strong> {user.level || "Nie ustawiono"}</p>
        <p><strong>Bio:</strong> {user.bio || "Brak opisu"}</p>
        
        <div style={{ marginTop: "10px" }}>
          <strong>Moje Technologie:</strong>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "8px" }}>
            {user.technologies && user.technologies.length > 0 ? (
              user.technologies.map((tech) => (
                <span key={tech.id} style={{ backgroundColor: "#646cff", color: "white", padding: "5px 12px", borderRadius: "20px", fontSize: "12px" }}>
                  {tech.name}
                </span>
              ))
            ) : (
              <span style={{ color: "#888", fontSize: "12px" }}>Brak dodanych technologii</span>
            )}
          </div>
        </div>

        {!isEditing && (
          <button 
            onClick={() => setIsEditing(true)}
            style={{ marginTop: "20px", width: "100%", padding: "10px", backgroundColor: "#646cff", color: "white", border: "none", borderRadius: "5px", cursor: "pointer", fontWeight: "bold" }}
          >
            Edytuj profil i umiejętności
          </button>
        )}
      </div>

      {/* --- SEKCJA EDYCJI: Formularze do zmiany danych i dodawania technologii --- */}
      {isEditing && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px", backgroundColor: "#1a1a1a", padding: "20px", borderRadius: "10px", border: "1px solid #333" }}>
          <h3>Tryb edycji</h3>
          
          <div>
            <label style={{ display: "block", marginBottom: "5px" }}>Bio:</label>
            <textarea 
              value={bio} 
              onChange={(e) => setBio(e.target.value)}
              style={{ width: "100%", padding: "10px", borderRadius: "5px", backgroundColor: "#333", color: "white", border: "1px solid #444" }}
            />
          </div>

          <div>
            <label style={{ display: "block", marginBottom: "5px" }}>Poziom doświadczenia:</label>
            <select 
              value={level} 
              onChange={(e) => setLevel(e.target.value)}
              style={{ width: "100%", padding: "10px", borderRadius: "5px", backgroundColor: "#333", color: "white", border: "1px solid #444" }}
            >
              <option value="">Wybierz...</option>
              <option value="beginner">Beginner</option>
              <option value="junior">Junior</option>
              <option value="mid">Mid</option>
              <option value="senior">Senior</option>
            </select>
          </div>

          {/* Zarządzanie technologiami: osobny formularz wewnątrz edycji profilu */}
          <div style={{ padding: "15px", backgroundColor: "#222", borderRadius: "8px", border: "1px solid #444" }}>
            <label style={{ display: "block", marginBottom: "10px" }}>Dodaj technologię (np. Python, React):</label>
            <div style={{ display: "flex", gap: "10px" }}>
              <input 
                type="text"
                value={newTechName}
                onChange={(e) => setNewTechName(e.target.value)}
                placeholder="Nazwa..."
                style={{ flex: 1, padding: "10px", borderRadius: "5px", backgroundColor: "#333", color: "white", border: "1px solid #555" }}
              />
              <button 
                onClick={handleAddTech}
                style={{ backgroundColor: "#4CAF50", color: "white", padding: "10px 20px", border: "none", borderRadius: "5px", cursor: "pointer" }}
              >
                Dodaj
              </button>
            </div>
          </div>

          <div>
            <label style={{ display: "block", marginBottom: "5px" }}>Opis dla AI / Mentoringu:</label>
            <textarea 
              value={description} 
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Opisz swoje cele lub to, czego nauczasz..."
              style={{ width: "100%", padding: "10px", borderRadius: "5px", backgroundColor: "#111", color: "white", border: "1px solid #646cff", minHeight: "100px" }}
            />
          </div>

          <div style={{ display: "flex", gap: "10px" }}>
            <button 
              onClick={updateProfile}
              style={{ flex: 2, backgroundColor: "#646cff", color: "white", padding: "12px", border: "none", borderRadius: "5px", fontWeight: "bold", cursor: "pointer" }}
            >
              Zapisz zmiany
            </button>
            <button 
              onClick={() => setIsEditing(false)}
              style={{ flex: 1, backgroundColor: "#444", color: "white", padding: "12px", border: "none", borderRadius: "5px", cursor: "pointer" }}
            >
              Anuluj
            </button>
          </div>
        </div>
      )}
      {/* Sekcja usuwania konta widoczna poza trybem edycji profilu */}
      {!isEditing && (
        <div style={{ marginTop: "40px", padding: "20px", border: "1px solid #ff4b4b", borderRadius: "10px", backgroundColor: "rgba(255, 75, 75, 0.05)" }}>
          <h3 style={{ color: "#ff4b4b", marginTop: 0, marginBottom: "10px" }}>Strefa zagrożenia</h3>
          <p style={{ color: "#bbb", fontSize: "14px", marginBottom: "15px" }}>
            Po usunięciu konta nie będzie możliwości odzyskania profilu ani powiązanych danych.
          </p>
          <button
            onClick={handleDeleteAccount}
            style={{ width: "100%", padding: "12px", backgroundColor: "#ff4b4b", color: "white", border: "none", borderRadius: "5px", fontWeight: "bold", cursor: "pointer" }}
          >
            Usuń konto
          </button>
        </div>
      )}
    </div>
  );
}