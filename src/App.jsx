import { useState, useEffect } from 'react'
import './App.css'
import Navbar from './components/Navbar'
import Login from './components/Login'
import Register from './components/Register'
import { BrowserRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom'
import { UserProvider } from './context/UserContext'
import RoleGrid from './components/RoleGrid'
import RolePage from './components/RolePage'
import RoadmapPage from './components/RoadmapPage'
import Dashboard from './components/Dashboard'
import InterviewPage from './components/Interview/InterviewPage'
import FeedbackPage from './components/FeedbackPage'

function App() {
  const navigate = useNavigate();

  const [userName, setUserName] = useState("");
  useEffect(()=>{
    if (
        location.pathname === "/register" ||
        location.pathname === "/login"
    ) {
        return;
    }
    (async () => {
      const res = await fetch("http://localhost:5000/me", {
        credentials: "include"
      });
      const data = await res.json();
      if (res.ok){
        setUserName(data.username);
      }
      else{
        navigate("/login");
      }
    })();
  }, [navigate])


  return (
    <UserProvider value={{ userName, setUserName }}>
    
      <Routes>
          <Route path='/register' element={<Register />} />
          <Route path='/login' element={<Login />} />
          <Route path='/' element={<><Navbar /> <Dashboard /></>} />
          <Route path='/role/:id' element={<><Navbar /> <RolePage /></>} />
          <Route path='/roadmap/:id' element={<><Navbar /> <RoadmapPage /></>} />
          <Route path='/interview/:sessionId' element={<><Navbar /> <InterviewPage /></>} />
          <Route path='/feedback/:sessionId' element={<><Navbar /> <FeedbackPage /></>} />
      </Routes>

    </UserProvider>
  )
}

export default App
