import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/api";

// Definicje typów danych dla technologii, recenzji i profilu mentora
type Technology = {
  id: number;
  name: string;
};

type Review = {
  id: number;
  rating: number;
  comment: string | null;
  reviewer_name: string | null;
  created_at: string;
};

type Mentor = {
  id: number;
  email: string;
  bio?: string;
  level?: string;
  mentoring_description?: string;
  technologies: Technology[];
  average_rating: number;
  showReviews?: boolean; // Flaga sterująca rozwijaniem sekcji opinii
  reviewsList?: Review[]; // Lista opinii doczytywana tylko gdy użytkownik kliknie przycisk
};

type Recommendation = {
  id: number;
  reason: string;
};

export default function Mentors() {
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTechId, setSelectedTechId] = useState<string>("");
  const [sortByRating, setSortByRating] = useState(false);
  const navigate = useNavigate();

  // Stany obsługujące mechanizm rekomendacji AI
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [aiLoading, setAiLoading] = useState(false);

  // Funkcja pobierająca listę wszystkich mentorów z opcjonalnym filtrowaniem
  const fetchMentorsData = async () => {
    setLoading(true);
    try {
      let url = `/mentors/?sort_by_rating=${sortByRating}`;
      if (selectedTechId) url += `&tech_id=${selectedTechId}`;

      const res = await API.get(url);
      
      // Mapowanie danych, aby dodać stany potrzebne tylko do obsługi interfejsu (UI)
      const mentorsWithUI = res.data.map((m: Mentor) => ({
        ...m,
        showReviews: false,
        reviewsList: []
      }));

      setMentors(mentorsWithUI);
    } catch (err) {
      console.error("Błąd pobierania danych:", err);
    } finally {
      setLoading(false);
    }
  };

  // Wysyła zapytanie do modelu AI, aby dopasował mentorów na podstawie opisu z profilu ucznia
  const fetchAiRecommendations = async () => {
    setAiLoading(true);
    try {
      const res = await API.post("/recommendations/match");
      setRecommendations(res.data);
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || "Błąd limitów AI (429). Odczekaj chwilę.";
      alert(errorMsg);
    } finally {
      setAiLoading(false);
    }
  };

  // Automatyczne odświeżanie listy przy każdej zmianie filtra lub sortowania
  useEffect(() => {
    fetchMentorsData();
  }, [selectedTechId, sortByRating]);

  // Dynamiczne tworzenie listy technologii dostępnych w filtrze na podstawie danych mentorów
  const availableTechs = useMemo(() => {
    const techs: Technology[] = [];
    mentors.forEach(m => {
      m.technologies.forEach(t => {
        if (!techs.find(item => item.id === t.id)) techs.push(t);
      });
    });
    return techs;
  }, [mentors]);

  // Funkcja rozwijająca sekcję opinii - pobiera dane z API tylko przy pierwszym kliknięciu
  const toggleReviews = async (mentorId: number) => {
    setMentors(prev => prev.map(m => 
      m.id === mentorId ? { ...m, showReviews: !m.showReviews } : m
    ));

    const mentor = mentors.find(m => m.id === mentorId);
    if (mentor && mentor.reviewsList?.length === 0) {
      try {
        const res = await API.get(`/reviews/mentor/${mentorId}/reviews`);
        setMentors(prev => prev.map(m => 
          m.id === mentorId ? { ...m, reviewsList: res.data } : m
        ));
      } catch (err) {
        console.error("Błąd pobierania opinii:", err);
      }
    }
  };

  // Tworzy graficzną reprezentację gwiazdek na podstawie oceny liczbowej
  const renderStars = (rating: number = 0) => {
    if (rating === 0) return <span style={{ color: "#666", fontSize: "12px" }}>Brak ocen</span>;
    const fullStars = Math.floor(rating);
    return (
      <div style={{ display: "flex", alignItems: "center", gap: "2px" }}>
        <span style={{ color: "#ffca28" }}>{"★".repeat(fullStars)}</span>
        <span style={{ color: "#444" }}>{"★".repeat(5 - fullStars)}</span>
        <span style={{ marginLeft: "5px", fontSize: "14px", color: "#ccc" }}>({rating.toFixed(1)})</span>
      </div>
    );
  };

  // Tworzy nową sesję i przenosi użytkownika do okna czatu
  const startSession = async (mentorId: number) => {
    try {
      const res = await API.post(`/sessions/${mentorId}`);
      navigate(`/chat/${res.data.id}`);
    } catch (err) {
      alert("Błąd tworzenia sesji.");
    }
  };

  return (
    <div style={{ maxWidth: "800px", margin: "20px auto", color: "white", fontFamily: "Arial" }}>
      <h2 style={{ borderBottom: "2px solid #646cff", paddingBottom: "10px", textAlign: 'center' }}>Panel Mentoringowy</h2>

      {/* Sekcja rekomendacji AI - wyświetlana nad główną listą */}
      <div style={{ 
        backgroundColor: "#1e1e2e", 
        padding: "20px", 
        borderRadius: "15px", 
        marginBottom: "30px", 
        border: "2px solid #646cff",
        boxShadow: "0 4px 15px rgba(100, 108, 255, 0.2)"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}>
          <h3 style={{ margin: 0, color: "#646cff" }}>✨ Polecane przez AI</h3>
          <button 
            onClick={fetchAiRecommendations}
            disabled={aiLoading}
            style={{ 
              backgroundColor: "#646cff", color: "white", border: "none", 
              padding: "8px 16px", borderRadius: "20px", cursor: aiLoading ? "not-allowed" : "pointer",
              fontSize: "12px", fontWeight: "bold"
            }}
          >
            {aiLoading ? "Analizowanie..." : "Dopasuj mentorów"}
          </button>
        </div>

        {recommendations.length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {recommendations.map(rec => {
              const mentor = mentors.find(m => m.id === rec.id);
              if (!mentor) return null;
              return (
                <div key={rec.id} style={{ 
                  backgroundColor: "#2a2a3a", padding: "15px", borderRadius: "10px", borderLeft: "4px solid #4CAF50" 
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong style={{ color: "#fff" }}>{mentor.email}</strong>
                    <button 
                      onClick={() => startSession(mentor.id)}
                      style={{ background: "none", border: "none", color: "#4CAF50", cursor: "pointer", fontSize: "12px", fontWeight: "bold" }}
                    >
                      Czatuj teraz →
                    </button>
                  </div>
                  <p style={{ fontSize: "13px", color: "#bbb", margin: "8px 0 0 0", fontStyle: "italic", lineHeight: "1.4" }}>
                    "{rec.reason}"
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <p style={{ fontSize: "13px", color: "#888", textAlign: "center", margin: 0 }}>
            Kliknij przycisk, aby AI przeanalizowało Twoje potrzeby i znalazło mentorów.
          </p>
        )}
      </div>

      {/* Pasek filtrów: wybór technologii oraz sortowanie po ocenach */}
      <div style={{ 
        display: "flex", gap: "20px", marginBottom: "20px", alignItems: "center", justifyContent: 'center',
        backgroundColor: "#111", padding: "15px", borderRadius: "10px", border: "1px solid #333" 
      }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
          <span style={{ fontSize: "12px", color: "#888" }}>Technologia:</span>
          <select 
            value={selectedTechId} 
            onChange={(e) => setSelectedTechId(e.target.value)}
            style={{ backgroundColor: "#222", color: "white", border: "1px solid #444", padding: "8px", borderRadius: "5px" }}
          >
            <option value="">Wszystkie</option>
            {availableTechs.map(t => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </div>

        <button 
          onClick={() => setSortByRating(!sortByRating)}
          style={{ 
            marginTop: "20px",
            backgroundColor: sortByRating ? "#646cff" : "#333", 
            color: "white", border: "none", padding: "10px 15px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold"
          }}
        >
          {sortByRating ? "★ Sortowanie: Aktywne" : "★ Sortuj po ocenach"}
        </button>
      </div>

      {/* Wyświetlanie kart poszczególnych mentorów */}
      {loading && mentors.length === 0 ? (
        <div style={{ textAlign: 'center', padding: "20px" }}>Ładowanie mentorów...</div>
      ) : mentors.length === 0 ? (
        <p style={{ textAlign: 'center' }}>Brak mentorów spełniających kryteria.</p>
      ) : (
        mentors.map((mentor) => (
          <div key={mentor.id} style={{ 
            backgroundColor: "#1a1a1a", border: "1px solid #333", borderRadius: "10px", 
            margin: "15px 0", padding: "20px", display: "flex", flexDirection: "column", gap: "10px" 
          }}>
            
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
              <div>
                <h3 style={{ margin: 0, color: "#646cff" }}>{mentor.email}</h3>
                <div style={{ marginTop: "5px" }}>{renderStars(mentor.average_rating)}</div>
                <span style={{ fontSize: "12px", color: "#888", display: "block", marginTop: "5px" }}>
                  Poziom: {mentor.level || "Nieokreślony"}
                </span>
              </div>
              <button 
                onClick={() => startSession(mentor.id)}
                style={{ 
                  backgroundColor: "#4CAF50", 
                  color: "white", 
                  border: "none", 
                  padding: "10px 20px", 
                  borderRadius: "5px", 
                  cursor: "pointer", 
                  fontWeight: "bold",
                  marginLeft: "20px"
                }}
              >
                Rozpocznij sesję
              </button>
            </div>

            <p style={{ margin: "5px 0", fontStyle: mentor.bio ? "normal" : "italic", color: mentor.bio ? "#ccc" : "#666" }}>
              {mentor.bio || "Brak opisu biograficznego."}
            </p>

            <div style={{ backgroundColor: "#252525", padding: "10px", borderRadius: "5px", borderLeft: "4px solid #646cff" }}>
              <strong style={{ fontSize: "14px", display: "block", marginBottom: "5px" }}>O mentoringu:</strong>
              <p style={{ margin: 0, fontSize: "14px" }}>{mentor.mentoring_description || "Brak szczegółowego opisu."}</p>
            </div>

            <div style={{ marginTop: "5px" }}>
              <strong style={{ fontSize: "13px" }}>Specjalizacje:</strong>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "8px" }}>
                {mentor.technologies.map((t) => (
                  <span key={t.id} style={{ backgroundColor: "#646cff", color: "white", padding: "4px 12px", borderRadius: "15px", fontSize: "12px", fontWeight: "bold" }}>
                    {t.name}
                  </span>
                ))}
              </div>
            </div>

            <div style={{ marginTop: "10px", borderTop: "1px solid #333", paddingTop: "10px" }}>
              <button 
                onClick={() => toggleReviews(mentor.id)}
                style={{ background: "none", border: "none", color: "#888", fontSize: "13px", cursor: "pointer", padding: 0, textDecoration: "underline" }}
              >
                {mentor.showReviews ? "Ukryj opinie" : "Zobacz opinie użytkowników"}
              </button>

              {mentor.showReviews && (
                <div style={{ marginTop: "10px", display: "flex", flexDirection: "column", gap: "10px" }}>
                  {mentor.reviewsList && mentor.reviewsList.length > 0 ? (
                    mentor.reviewsList.map((review) => (
                      <div key={review.id} style={{ backgroundColor: "#000", padding: "12px", borderRadius: "8px", borderLeft: "3px solid #ffca28" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "5px" }}>
                          <strong style={{ fontSize: "13px", color: "#646cff" }}>{review.reviewer_name || "Użytkownik"}</strong>
                          <span style={{ color: "#ffca28", fontSize: "12px" }}>{"★".repeat(review.rating)}</span>
                        </div>
                        <p style={{ margin: 0, fontSize: "13px", color: "#ddd" }}>{review.comment || "Brak komentarza."}</p>
                        <small style={{ color: "#444", fontSize: "10px" }}>{new Date(review.created_at).toLocaleDateString()}</small>
                      </div>
                    ))
                  ) : (
                    <p style={{ fontSize: "12px", color: "#555", fontStyle: "italic" }}>Brak opinii.</p>
                  )}
                </div>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}