import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Initialize auth from localStorage on mount
  useEffect(() => {
    const storedAuth = localStorage.getItem('authToken');
    if (storedAuth) {
      try {
        const user = JSON.parse(storedAuth);
        setCurrentUser(user);
      } catch (error) {
        console.error('Failed to parse stored auth token:', error);
        localStorage.removeItem('authToken');
      }
    }
    setLoading(false);
  }, []);

  const handleLogin = (user) => {
    setCurrentUser(user);
    localStorage.setItem('authToken', JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('authToken');
  };

  const handleSignup = (user) => {
    setCurrentUser(user);
    localStorage.setItem('authToken', JSON.stringify(user));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen flex flex-col bg-[#f4f0ec] font-sans">
        {currentUser && <Navbar currentUser={currentUser} onLogout={handleLogout} />}
        
        <Routes>
          {/* Protected Home Route */}
          <Route 
            path="/" 
            element={
              currentUser ? (
                <Home currentUser={currentUser} />
              ) : (
                <Navigate to="/sign-on" replace />
              )
            } 
          />
          
          {/* Login Route */}
          <Route 
            path="/sign-on" 
            element={
              !currentUser ? (
                <Login onLogin={handleLogin} /> 
              ) : (
                <Navigate to="/" replace />
              )
            } 
          />

          {/* Signup Route */}
          <Route 
            path="/signup" 
            element={
              !currentUser ? (
                <Signup onSignup={handleSignup} /> 
              ) : (
                <Navigate to="/" replace />
              )
            } 
          />
          
          {/* 404 Route */}
          <Route 
            path="*" 
            element={<main className="p-12 text-center text-2xl text-gray-600 flex-grow">404 - Page Not Found</main>} 
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;