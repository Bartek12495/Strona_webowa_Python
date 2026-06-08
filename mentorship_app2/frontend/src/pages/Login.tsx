import { useState } from "react";
import API from "../api/api";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  
  const navigate = useNavigate(); // Hook używany do przekierowań po akcjach

  const handleLogin = async () => {
    setError(""); // Resetowanie stanu błędu przy nowej próbie logowania
    try {
      // Backend FastAPI OAuth2 oczekuje danych w formacie formularza
      const formData = new URLSearchParams();
      formData.append("username", email);
      formData.append("password", password);

      const res = await API.post("/auth/login", formData);

      // Zapisujemy otrzymany token JWT w pamięci przeglądarki
      localStorage.setItem("token", res.data.access_token);

      console.log("Zalogowano pomyślnie!");
      
      // Przeniesienie użytkownika do panelu profilu po sukcesie
      navigate("/profile"); 
      
    } catch (err: any) {
      // Obsługa błędów zwracanych przez serwer (np. błędne hasło)
      const msg = err.response?.data?.detail || "Błąd logowania. Sprawdź dane.";
      setError(msg);
    }
  };

  return (
    <div style={{ maxWidth: "300px", margin: "auto", paddingTop: "50px" }}>
      <h2>Logowanie</h2>

      {/* Komunikat o błędzie wyświetlany tylko gdy logowanie się nie uda */}
      {error && <p style={{ color: "red", fontSize: "14px" }}>{error}</p>}

      <div style={{ marginBottom: "10px" }}>
        <input
          placeholder="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ width: "100%", padding: "8px" }}
        />
      </div>

      <div style={{ marginBottom: "10px" }}>
        <input
          placeholder="Hasło"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ width: "100%", padding: "8px" }}
        />
      </div>

      <button 
        onClick={handleLogin}
        style={{ 
          width: "100%", 
          padding: "10px", 
          backgroundColor: "#4CAF50", 
          color: "white", 
          border: "none", 
          borderRadius: "4px",
          cursor: "pointer" 
        }}
      >
        Zaloguj się
      </button>

      <p style={{ marginTop: "15px", fontSize: "14px" }}>
        Nie masz konta? <span 
          onClick={() => navigate("/register")} 
          style={{ color: "#646cff", cursor: "pointer", textDecoration: "underline" }}
        >
          Zarejestruj się
        </span>
      </p>
    </div>
  );
}