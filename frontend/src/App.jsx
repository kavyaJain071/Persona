import { useState, useEffect } from 'react'
import './App.css'
import Navbar from './components/Navbar'
import Login from './components/Login'
import Register from './components/Register'
import { Routes, Route, useLocation, Navigate, Outlet } from 'react-router-dom'
import useUser, { UserProvider } from './context/UserContext'
import { ThemeProvider } from './context/ThemeContext'
import RolePage from './components/RolePage'
import RoadmapPage from './components/RoadmapPage'
import Dashboard from './components/Dashboard'
import FeedbackPage from './components/FeedbackPage'
import LoadingScreen from './components/LoadingScreen'
import InterviewPage from './components/InterviewPage'
import PastInterviews from './components/PastInterviews'
import TopicPracticePage from './components/TopicPracticePage'
import StoryBank from './components/StoryBank'
import ReviewMistakes from './components/ReviewMistakes'
import NotFound from './components/NotFound'
import QuestionBank from './components/QuestionBank'
import Applications from './components/Applications'
import Progress from './components/Progress'
import ResumeMock from './components/ResumeMock'
import AdminPage from './components/AdminPage'
import CodingList from './components/CodingList'
import CodingProblem from './components/CodingProblem'
import Aptitude from './components/Aptitude'
import AptitudeTest from './components/AptitudeTest'
import CompanyPrep from './components/CompanyPrep'
import Events from './components/Events'
import { apiFetch } from './api'

function ProtectedRoute({ isLoggingOut, setIsLoggingOut }) {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const { setUserName, setIsAdmin } = useUser();
  const location = useLocation();

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const res = await apiFetch("/me");
        const data = await res.json();
        if (isMounted) {
          if (res.ok && data.username) {
            setUserName(data.username);
          }
          setIsAdmin(Boolean(data.admin));
          setAuthenticated(res.ok);
        }
      } catch {
        if (isMounted) setAuthenticated(false);
      } finally {
        if (isMounted) setLoading(false);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [location.pathname, setUserName, setIsAdmin]);

  if (loading) return <LoadingScreen />;

  if (!authenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070b14] text-slate-900 dark:text-slate-100 transition-colors duration-200">
      <Navbar isLoggingOut={isLoggingOut} setIsLoggingOut={setIsLoggingOut} />
      <main>
        <Outlet />
      </main>
    </div>
  );
}

function App() {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [userName, setUserName] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);

  return (
    <ThemeProvider>
      <UserProvider value={{ userName, setUserName, isAdmin, setIsAdmin }}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route
            element={
              <ProtectedRoute
                isLoggingOut={isLoggingOut}
                setIsLoggingOut={setIsLoggingOut}
              />
            }
          >
            <Route
              path="/"
              element={isLoggingOut ? <LoadingScreen title="Logging Out..." /> : <Dashboard />}
            />
            <Route
              path="/role/:id"
              element={isLoggingOut ? <LoadingScreen title="Logging Out..." /> : <RolePage />}
            />
            <Route
              path="/roadmap/:id"
              element={isLoggingOut ? <LoadingScreen title="Logging Out..." /> : <RoadmapPage />}
            />
            <Route
              path="/roadmap/:id/practice/:stepNumber/:topicIndex"
              element={<TopicPracticePage />}
            />
            <Route path="/interview/:id" element={<InterviewPage />} />
            <Route
              path="/feedback/:sessionId"
              element={isLoggingOut ? <LoadingScreen title="Logging Out..." /> : <FeedbackPage />}
            />
            <Route path="/past-interviews" element={<PastInterviews />} />
            <Route path="/review" element={<ReviewMistakes />} />
            <Route path="/stories" element={<StoryBank />} />
            <Route path="/questions" element={<QuestionBank />} />
            <Route path="/applications" element={<Applications />} />
            <Route path="/progress" element={<Progress />} />
            <Route path="/mock" element={<ResumeMock />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/coding" element={<CodingList />} />
            <Route path="/coding/:problemId" element={<CodingProblem />} />
            <Route path="/aptitude" element={<Aptitude />} />
            <Route path="/companies" element={<CompanyPrep />} />
            <Route path="/events" element={<Events />} />
            <Route path="/aptitude/:attemptId" element={<AptitudeTest />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </UserProvider>
    </ThemeProvider>
  );
}

export default App;
