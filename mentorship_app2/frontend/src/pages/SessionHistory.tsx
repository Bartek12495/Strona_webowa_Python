import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/api";

// Definicja struktury sesji na podstawie danych z backendu
type Session = {
  id: number;
  status: string;
  created_at: string;
  ended_at?: string;
};

export default function SessionHistory() {
  const [history, setHistory] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Efekt pobierający historię sesji użytkownika przy montowaniu komponentu
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        // Zapytanie do dedykowanego endpointu zwracającego zakończone sesje
        const res = await API.get("/sessions/my-history");
        
        // Sortowanie otrzymanych sesji: najnowsze (ostatnio zakończone) pojawiają się na górze
        const sorted = res.data.sort((a: Session, b: Session) => {
          const dateA = a.ended_at ? new Date(a.ended_at).getTime() : 0;
          const dateB = b.ended_at ? new Date(b.ended_at).getTime() : 0;
          return dateB - dateA;
        });
        
        setHistory(sorted);
      } catch (err) {
        console.error("Błąd pobierania historii");
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  if (loading) return <div style={{ color: "white", padding: "20px" }}>Ładowanie historii...</div>;

  return (
    <div style={{ maxWidth: "800px", margin: "20px auto", color: "white", fontFamily: "Arial" }}>
      
      {/* Pasek nawigacyjny z przyciskiem powrotu do listy aktywnych sesji */}
      <div style={{ 
        display: "flex", 
        alignItems: "center", 
        gap: "15px", 
        marginBottom: "20px", 
        borderBottom: "1px solid #444", 
        paddingBottom: "15px" 
      }}>
        <button 
          onClick={() => navigate("/sessions")} 
          style={{ 
            background: "#333", 
            color: "white", 
            border: "none", 
            padding: "8px 15px", 
            borderRadius: "5px", 
            cursor: "pointer",
            fontWeight: "bold"
          }}
        >
           ← 
        </button>
        <h2 style={{ margin: 0, color: "#888" }}>Archiwum Sesji</h2>
      </div>

      {/* Wyświetlanie listy sesji lub komunikatu o braku historii */}
      {history.length === 0 ? (
        <p>Twoja historia jest pusta.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {history.map((s) => (
            <div key={s.id} style={{ 
              backgroundColor: "#111", 
              border: "1px solid #222", 
              padding: "15px", 
              borderRadius: "8px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center"
            }}>
              <div>
                <strong style={{ color: "#aaa" }}>Sesja #{s.id}</strong>
                <p style={{ fontSize: "12px", color: "#555", margin: "5px 0 0 0" }}>
                  {/* Formatowanie daty zakończenia do czytelnej postaci lokalnej */}
                  Zakończono: {s.ended_at ? new Date(s.ended_at).toLocaleString() : "Brak daty"}
                </p>
              </div>
              
              <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
                <span style={{ fontSize: "10px", color: "#ff4b4b", border: "1px solid #ff4b4b", padding: "2px 8px", borderRadius: "4px" }}>
                  ZAKOŃCZONA
                </span>
                
                {/* Przycisk nawigujący do widoku czatu w trybie archiwalnym (tylko do odczytu) */}
                <button 
                  onClick={() => navigate(`/chat/${s.id}`)}
                  style={{ 
                    backgroundColor: "#333", 
                    color: "white", 
                    border: "none", 
                    padding: "8px 12px", 
                    borderRadius: "5px", 
                    cursor: "pointer",
                    fontSize: "12px"
                  }}
                >
                  Pokaż rozmowę
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}