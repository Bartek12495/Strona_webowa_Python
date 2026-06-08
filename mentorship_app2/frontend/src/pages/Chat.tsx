import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import API from "../api/api";

type Message = {
  id: number;
  sender_id: number;
  content: string;
  created_at: string;
};

type SessionInfo = {
  id: number;
  status: string; // Steruje możliwością pisania: "active" lub "finished"
};

export default function Chat() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([]);
  const [sessionInfo, setSessionInfo] = useState<SessionInfo | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);

  // Stany dla panelu oceniania mentora po zakończeniu sesji
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [hasRated, setHasRated] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Zapewnia, że po dodaniu nowej wiadomości widok zjedzie na sam dół
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Pobiera historię rozmowy oraz sprawdza, czy sesja nie została już oceniona
  const fetchData = async () => {
    try {
      const msgRes = await API.get(`/messages/${sessionId}`);
      setMessages(msgRes.data);

      const sessRes = await API.get("/sessions/");
      const currentSess = sessRes.data.find((s: SessionInfo) => s.id === Number(sessionId));
      if (currentSess) {
        setSessionInfo(currentSess);
      }

      // Próba sprawdzenia, czy recenzja już istnieje, aby nie pokazywać formularza dwa razy
      try {
          const reviewCheck = await API.get(`/reviews/mentor/${currentSess?.mentor_id}/reviews`);
          const alreadyReviewed = reviewCheck.data.some((r: any) => r.session_id === Number(sessionId));
          setHasRated(alreadyReviewed);
      } catch (e) { /* Pomijamy błąd, jeśli recenzji brak */ }

    } catch (err) {
      console.error("Błąd pobierania danych czatu:", err);
    } finally {
      setLoading(false);
    }
  };

  // Pobranie ID aktualnego użytkownika, by odróżnić swoje wiadomości od cudzych
  const fetchUserData = async () => {
    try {
      const res = await API.get("/auth/me");
      setCurrentUserId(res.data.id);
    } catch (err) { console.error(err); }
  };

  // Wysyłanie wiadomości - blokowane, jeśli sesja jest zamknięta ("finished")
  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || sessionInfo?.status === "finished") return;

    try {
      await API.post(`/messages/${sessionId}`, { content: newMessage });
      setNewMessage("");
      fetchData();
    } catch (err) {
      alert("Nie udało się wysłać wiadomości.");
    }
  };

  // Finalizacja sesji poprzez wysłanie oceny i komentarza do mentora
  const submitReview = async () => {
    setSubmittingReview(true);
    try {
      await API.post(`/reviews/${sessionId}`, {
        session_id: Number(sessionId),
        rating: rating,               
        comment: comment.trim() || null
      });
      alert("Opinia została wysłana!");
      setHasRated(true);
    } catch (err: any) {
      alert(err.response?.data?.detail || "Błąd podczas wystawiania oceny.");
    } finally {
      setSubmittingReview(false);
    }
  };

  // Uruchamia polling (odświeżanie co 3 sekundy) tylko wtedy, gdy sesja jest aktywna
  useEffect(() => {
    fetchUserData();
    fetchData();
    const interval = setInterval(() => {
        if (sessionInfo?.status === "active") fetchData();
    }, 3000);
    return () => clearInterval(interval);
  }, [sessionId, sessionInfo?.status]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  if (loading) return <div style={{ color: "white", padding: "20px" }}>Ładowanie...</div>;

  const isFinished = sessionInfo?.status === "finished";

  return (
    <div style={{ maxWidth: "700px", margin: "20px auto", color: "white", fontFamily: "Arial" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
            <button onClick={() => navigate(-1)} style={{ background: "#333", color: "white", border: "none", padding: "8px 15px", borderRadius: "5px", cursor: "pointer" }}>←</button>
            <h2 style={{ margin: 0 }}>Czat #{sessionId}</h2>
        </div>
        {/* Etykieta informująca, że sesja jest zamknięta dla nowych wiadomości */}
        {isFinished && <span style={{ color: "#ffca28", fontWeight: "bold", fontSize: "12px", border: "1px solid #ffca28", padding: "4px 10px", borderRadius: "20px" }}>SESJA ARCHIWALNA</span>}
      </div>

      {/* Główne okno wiadomości z logiką pozycjonowania (prawo/lewo) */}
      <div style={{ height: "450px", overflowY: "auto", backgroundColor: "#111", borderRadius: "15px", padding: "20px", border: "1px solid #333", display: "flex", flexDirection: "column", gap: "8px" }}>
        {messages.map((msg) => {
          const isMe = msg.sender_id === currentUserId;
          return (
            <div key={msg.id} style={{ alignSelf: isMe ? "flex-end" : "flex-start", maxWidth: "75%", display: "flex", flexDirection: "column", alignItems: isMe ? "flex-end" : "flex-start" }}>
              <div style={{ backgroundColor: isMe ? "#0084ff" : "#333", padding: "10px 16px", borderRadius: isMe ? "18px 18px 4px 18px" : "18px 18px 18px 4px", fontSize: "14px" }}>
                {msg.content}
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Warunkowy render: pole tekstowe LUB system oceniania mentora */}
      {!isFinished ? (
        <form onSubmit={sendMessage} style={{ display: "flex", gap: "10px", marginTop: "15px" }}>
          <input type="text" value={newMessage} onChange={(e) => setNewMessage(e.target.value)} placeholder="Napisz wiadomość..." style={{ flex: 1, padding: "14px", borderRadius: "25px", border: "1px solid #444", backgroundColor: "#1a1a1a", color: "white" }} />
          <button type="submit" style={{ backgroundColor: "#0084ff", color: "white", border: "none", width: "50px", height: "50px", borderRadius: "50%", cursor: "pointer" }}>➤</button>
        </form>
      ) : (
        <div style={{ marginTop: "20px" }}>
          {!hasRated ? (
            <div style={{ backgroundColor: "#1a1a1a", padding: "20px", borderRadius: "15px", border: "1px solid #ffca28" }}>
              <h3 style={{ margin: "0 0 10px 0", color: "#ffca28" }}>Oceń mentora</h3>
              <div style={{ display: "flex", gap: "5px", fontSize: "28px", marginBottom: "15px" }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <span 
                    key={star} 
                    onClick={() => setRating(star)} 
                    style={{ cursor: "pointer", color: rating >= star ? "#ffca28" : "#444", transition: "0.2s" }}
                  >
                    ★
                  </span>
                ))}
              </div>
              <textarea 
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Dodaj opcjonalny komentarz..."
                style={{ width: "100%", height: "80px", backgroundColor: "#000", color: "#fff", border: "1px solid #333", borderRadius: "10px", padding: "10px", marginBottom: "10px", resize: "none" }}
              />
              <button 
                onClick={submitReview}
                disabled={submittingReview}
                style={{ width: "100%", backgroundColor: "#ffca28", color: "#000", border: "none", padding: "12px", borderRadius: "10px", fontWeight: "bold", cursor: submittingReview ? "not-allowed" : "pointer" }}
              >
                {submittingReview ? "Wysyłanie..." : "Zapisz ocenę"}
              </button>
            </div>
          ) : (
            <div style={{ textAlign: "center", color: "#666", fontStyle: "italic", padding: "15px", backgroundColor: "#1a1a1a", borderRadius: "10px" }}>
              Dziękujemy za wystawienie oceny tej sesji!
            </div>
          )}
        </div>
      )}
    </div>
  );
}