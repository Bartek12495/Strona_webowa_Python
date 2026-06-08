import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/api";

// Definicja typu sesji odzwierciedlająca dane z bazy danych
type Session = {
  id: number;
  mentor_id: number;
  user_id: number;
  status: string;
  created_at: string;
};

export default function Sessions() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Pobiera listę sesji i filtruje tylko te, które są aktualnie otwarte
  const fetchActiveSessions = async () => {
    try {
      const res = await API.get("/sessions/");
      const active = res.data.filter((s: Session) => s.status === "active");
      
      // Sortowanie: najnowsze sesje pojawiają się na początku listy
      const sorted = active.sort((a: Session, b: Session) => {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
      setSessions(sorted);
    } catch (err) {
      console.error("Błąd pobierania sesji");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActiveSessions();
  }, []);

  // Zamyka sesję, co uniemożliwia dalsze pisanie i przenosi ją do archiwum
  const handleFinish = async (id: number) => {
    if (window.confirm("Zakończyć tę współpracę?")) {
      try {
        // Wywołanie endpointu zmieniającego status sesji na "finished"
        await API.put(`/sessions/${id}/finish`);
        // Po zakończeniu przenosimy użytkownika do czatu, aby mógł wystawić ocenę
        navigate(`/chat/${id}`);
      } catch (err) {
        alert("Wystąpił błąd podczas kończenia sesji.");
      }
    }
  };

  if (loading) return <div style={{ color: "white", padding: "20px" }}>Ładowanie...</div>;

  return (
    <div style={{ maxWidth: "800px", margin: "20px auto", color: "white", fontFamily: "Arial" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <h2 style={{ margin: 0 }}>Aktywne Sesje</h2>
        {/* Przycisk nawigacji do historycznych/zakończonych sesji */}
        <button 
          onClick={() => navigate("/sessions/history")}
          style={{ background: "#444", color: "white", border: "none", padding: "8px 15px", borderRadius: "5px", cursor: "pointer" }}
        >
          Zobacz Historię
        </button>
      </div>

      {sessions.length === 0 ? (
        <p style={{ color: "#666" }}>Brak aktywnych sesji.</p>
      ) : (
        sessions.map((s) => (
          <div key={s.id} style={{ 
            backgroundColor: "#1a1a1a", 
            border: "1px solid #333", 
            padding: "20px", 
            borderRadius: "10px", 
            margin: "15px 0", 
            display: "flex", 
            justifyContent: "space-between",
            alignItems: "center"
          }}>
            <div>
              <h3 style={{ margin: 0, color: "#646cff" }}>Sesja #{s.id}</h3>
              <p style={{ color: "#888", fontSize: "12px", marginTop: "5px" }}>
                Rozpoczęto: {new Date(s.created_at).toLocaleString()}
              </p>
            </div>
            
            <div style={{ display: "flex", gap: "10px", marginLeft: "20px" }}>
              {/* Przycisk wejścia do aktywnego pokoju rozmów*/}
              <button 
                onClick={() => navigate(`/chat/${s.id}`)} 
                style={{ backgroundColor: "#646cff", color: "white", border: "none", padding: "10px 20px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold" }}
              >
                Czat
              </button>
              {/* Przycisk wyzwalający proces zamykania sesji*/}
              <button 
                onClick={() => handleFinish(s.id)} 
                style={{ background: "none", border: "1px solid #ff4b4b", color: "#ff4b4b", padding: "10px 20px", borderRadius: "5px", cursor: "pointer" }}
              >
                Zakończ
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}