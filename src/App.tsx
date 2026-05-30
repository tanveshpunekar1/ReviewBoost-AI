import { useState, useEffect } from "react";
import CustomerPage from "./components/CustomerPage";
import Dashboard from "./components/Dashboard";
import PublicPages from "./components/PublicPages";
import { supabase } from "./lib/supabase";
import { User } from "./types";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [reviewStandId, setReviewStandId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Check if we are a customer scanning a stand QR code
    // URL structure e.g. http://localhost:3000/?reviewStand=biz_demo_1
    const params = new URLSearchParams(window.location.search);
    const standId = params.get("reviewStand");
    if (standId) {
      setReviewStandId(standId);
      setLoading(false);
      return;
    }

    // 2. Check if we have an active logged-in merchant session
    const storedUser = localStorage.getItem("reviewboost_user");
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        setUser(parsed);
        
        // Quietly verify mock session with server header
        fetch("/api/auth/session", {
          headers: { "x-user-id": parsed.id }
        })
          .then(res => res.json())
          .then(data => {
            if (data.success) {
              setUser(data.user);
              localStorage.setItem("reviewboost_user", JSON.stringify(data.user));
            } else {
              // Stale session
              localStorage.removeItem("reviewboost_user");
              setUser(null);
            }
          })
          .catch(() => {
            // Offline/Network lag, trust local storage for prototype robustness
          });
      } catch (err) {
        localStorage.removeItem("reviewboost_user");
      }
    }
    setLoading(false);
  }, []);

  const handleLoginSuccess = (loggedInUser: User) => {
    setUser(loggedInUser);
    localStorage.setItem("reviewboost_user", JSON.stringify(loggedInUser));
  };

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    localStorage.removeItem("reviewboost_user");
  };

  const handleUpdateUser = (updatedUser: User) => {
    setUser(updatedUser);
    localStorage.setItem("reviewboost_user", JSON.stringify(updatedUser));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center font-sans">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-xs text-slate-500 uppercase tracking-widest font-black">Initializing SaaS Ecosystem...</p>
        </div>
      </div>
    );
  }

  // Router Dispatching
  if (reviewStandId) {
    // Customer perspective
    return <CustomerPage businessId={reviewStandId} />;
  }

  if (user) {
    // Business Owner workspace view
    return (
      <Dashboard 
        user={user} 
        onLogout={handleLogout} 
        onUpdateUser={handleUpdateUser} 
      />
    );
  }

  // Marketing and Authentication landing views
  return (
    <PublicPages 
      onLoginSuccess={handleLoginSuccess} 
    />
  );
}
