import { useState, useEffect } from 'react'
import './App.css'
import Navbar from './components/Navbar'
import Login from './components/Login'
import Register from './components/Register'
import { BrowserRouter, Routes, Route, useLocation, useNavigate, Outlet } from 'react-router-dom'
import { UserProvider } from './context/UserContext'
import RoleGrid from './components/RoleGrid'
import RolePage from './components/RolePage'
import RoadmapPage from './components/RoadmapPage'
import Dashboard from './components/Dashboard'
import FeedbackPage from './components/FeedbackPage'
import LoadingScreen from './components/LoadingScreen'
import InterviewPage from './components/InterviewPage'
import PastInterviews from './components/PastInterviews'

function App() {
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [userName, setUserName] = useState("");

  function ProtectedRoute() {
    const [loading, setLoading] = useState(true);
    const [authenticated, setAuthenticated] = useState(false);

    useEffect(() => {
    if (
        location.pathname === "/register" ||
        location.pathname === "/login"
    ) {
        return;
    }
      (async () => {
        const res = await fetch("http://localhost:5000/me", {
          credentials: "include",
        });
        const data = await res.json();
        if (res.ok){
          setUserName(data.username);
        }
        setAuthenticated(res.ok);
        setLoading(false);
      })();
    }, []);

    if (loading) return <LoadingScreen />;

    return authenticated ? <> <Navbar isLoggingOut={isLoggingOut} setIsLoggingOut={setIsLoggingOut}/> <Outlet /> </>: navigate("/login", { replace: true });;
  }

  return (
    <UserProvider value={{ userName, setUserName }}>
    
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={ isLoggingOut?<LoadingScreen title="Logging Out" />:<Dashboard /> } />
        <Route path="/role/:id" element={ isLoggingOut?<LoadingScreen title="Logging Out" />:<RolePage /> } />
        <Route path="/roadmap/:id" element={ isLoggingOut?<LoadingScreen title="Logging Out" />:<RoadmapPage /> } />
        <Route path="/interview/:id" element={<><InterviewPage /></> } />
        <Route path="/feedback/:sessionId" element={ isLoggingOut?<LoadingScreen title="Logging Out" />:<FeedbackPage /> } />
        <Route path="/past-interviews" element={<><PastInterviews></PastInterviews></>} />
      </Route>
    </Routes>

    </UserProvider>
  )
}

export default App
