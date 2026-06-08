import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import Mentors from "./pages/Mentors";
import Sessions from "./pages/Sessions"
import SessionHistory from "./pages/SessionHistory";
import Chat from "./pages/Chat";
import Navbar from "./components/Navbar";

function App() {
  return (
    // BrowserRouter to główny komponent obsługujący historię nawigacji w przeglądarce
    <BrowserRouter>
      <Navbar /> 
      {/* Routes grupuje wszystkie dostępne ścieżki (URL) w Twojej aplikacji */}
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/mentors" element={<Mentors />} />
        <Route path="/sessions" element={<Sessions />} />
        <Route path="/sessions/history" element={<SessionHistory />} />
        <Route path="/chat/:sessionId" element={<Chat />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

