import { useNavigate, Link } from "react-router-dom";

export default function Navbar() {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  return (
    <nav style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "10px 20px",
      background: "#1a1a1a",
      borderBottom: "1px solid #333",
      marginBottom: "20px"
    }}>
      <div style={{ display: "flex", gap: "20px", alignItems: "center" }}>
        <h1 style={{ fontSize: "20px", color: "#646cff", margin: 0 }}>MentorApp</h1>
        <Link to="/mentors" style={{ color: "white", textDecoration: "none", fontWeight: "bold" }}>Mentorzy</Link>
        <Link to="/sessions" style={{ color: "white", textDecoration: "none" }}>Moje Sesje</Link>
      </div>
      
      <div style={{ display: "flex", gap: "15px", alignItems: "center" }}>
        <Link to="/profile" style={{ color: "white", textDecoration: "none" }}>Mój Profil</Link>
        <button 
          onClick={handleLogout}
          style={{ background: "#ff4b4b", color: "white", border: "none", padding: "5px 12px", borderRadius: "5px", cursor: "pointer" }}
        >
          Wyloguj
        </button>
      </div>
    </nav>
  );
}