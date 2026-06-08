import { useState } from "react";
import API from "../api/api";
import { useNavigate } from "react-router-dom";

export default function Register() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  
  // Domyślna wartość roli ustawiona na 'użytkownik' zgodnie z walidacją w bazie danych
  const [role, setRole] = useState("użytkownik");
  const [error, setError] = useState("");
  
  const navigate = useNavigate();

  // Funkcja obsługująca proces rejestracji
  const handleRegister = async () => {
    setError(""); // Resetowanie komunikatów o błędach przed wysłaniem żądania
    try {
      // Przesłanie obiektu do endpointu /auth/register zgodnie ze schematem Pydantic
      await API.post("/auth/register", {
        email: email,
        password: password,
        role: role, // Przekazuje wybraną rolę: 'użytkownik' lub 'mentor'
      });

      alert("Zarejestrowano pomyślnie!");
      navigate("/"); // Powrót do strony logowania po pomyślnym utworzeniu konta
    } catch (err: any) {
      // Wyciąganie szczegółowego komunikatu o błędzie z odpowiedzi serwera
      const errorMsg = err.response?.data?.detail || "Błąd rejestracji";
      setError(errorMsg);
      console.error("Szczegóły błędu:", err);
    }
  };

  return (
    <div style={{ maxWidth: "300px", margin: "auto", paddingTop: "50px" }}>
      <h2>Rejestracja</h2>

      {/* Wyświetlanie błędów walidacji lub błędów serwera użytkownikowi */}
      {error && <p style={{ color: "red", fontSize: "14px" }}>{error}</p>}

      <div style={{ marginBottom: "10px" }}>
        <input
          placeholder="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ width: "100%", padding: "8px" }}
          required
        />
      </div>

      <div style={{ marginBottom: "10px" }}>
        <input
          placeholder="Hasło"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ width: "100%", padding: "8px" }}
          required
        />
      </div>

      <div style={{ marginBottom: "15px" }}>
        <label style={{ display: "block", marginBottom: "5px" }}>Wybierz rolę:</label>
        {/* Wybór roli, który musi odpowiadać ograniczeniom (CHECK) w schemacie bazy danych */}
        <select 
          value={role} 
          onChange={(e) => setRole(e.target.value)}
          style={{ width: "100%", padding: "8px" }}
        >
          <option value="użytkownik">Użytkownik</option>
          <option value="mentor">Mentor</option>
        </select>
      </div>

      <button 
        onClick={handleRegister}
        style={{ 
          width: "100%", 
          padding: "10px", 
          backgroundColor: "#646cff", 
          color: "white", 
          border: "none", 
          borderRadius: "4px",
          cursor: "pointer" 
        }}
      >
        Zarejestruj się
      </button>
      
      <p style={{ marginTop: "15px", fontSize: "14px" }}>
        Masz już konto? <span 
          onClick={() => navigate("/")} 
          style={{ color: "#646cff", cursor: "pointer", textDecoration: "underline" }}
        >
          Zaloguj się
        </span>
      </p>
    </div>
  );
}