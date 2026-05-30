import React, { useEffect, useState } from "react";
import {
  Sparkles,
  QrCode,
  Globe,
  Star,
  CheckCircle,
  TrendingUp,
  MessageSquare,
  Shield,
  ArrowRight,
  ChevronRight,
  Smartphone,
  Check,
  Zap,
  Lock,
  Heart
} from "lucide-react";
import { User } from "../types";
import { isSupabaseEnabled, supabase } from "../lib/supabase";

interface PublicPagesProps {
  onLoginSuccess: (user: User) => void;
  initialRoute?: "home" | "pricing" | "features" | "login" | "signup";
}

export default function PublicPages({ onLoginSuccess, initialRoute = "home" }: PublicPagesProps) {
  const [currentRoute, setCurrentRoute] = useState<"home" | "pricing" | "features" | "login" | "signup">(initialRoute);

  // Authentication states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [authSuccess, setAuthSuccess] = useState(false);

  // Demo QR Interactive trigger
  const [demoCopied, setDemoCopied] = useState(false);

  useEffect(() => {
    if (!supabase) return;

    const syncSupabaseSession = async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session?.access_token) return;

      const res = await fetch("/api/auth/supabase", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${data.session.access_token}`
        }
      });
      const payload = await res.json();
      if (res.ok && payload.success) {
        onLoginSuccess(payload.user);
      }
    };

    syncSupabaseSession().catch(() => {
      setErrorMsg("Could not restore Supabase session.");
    });
  }, [onLoginSuccess]);

  const handleAuthSubmit = async (e: React.FormEvent, mode: "login" | "signup") => {
    e.preventDefault();
    setErrorMsg("");
    setSubmitting(true);

    try {
      if (supabase) {
        const result = mode === "login"
          ? await supabase.auth.signInWithPassword({ email, password })
          : await supabase.auth.signUp({
              email,
              password,
              options: { data: { full_name: name || email } }
            });

        if (result.error) {
          throw new Error(result.error.message);
        }

        if (result.data.session?.access_token) {
          const res = await fetch("/api/auth/supabase", {
            method: "POST",
            headers: { "Authorization": `Bearer ${result.data.session.access_token}` }
          });
          const data = await res.json();
          if (res.ok && data.success) {
            setAuthSuccess(true);
            setTimeout(() => onLoginSuccess(data.user), 500);
            return;
          }
          throw new Error(data.error || "Supabase profile sync failed.");
        }

        setAuthSuccess(true);
        setErrorMsg("Check your email to confirm your Supabase account, then sign in.");
        return;
      }

      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload = mode === "login" ? { email, password } : { email, password, name };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setAuthSuccess(true);
        setTimeout(() => {
          onLoginSuccess(data.user);
        }, 800);
      } else {
        setErrorMsg(data.error || "Authentication failed. Please verify credentials.");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Network error trying to connect to server backend.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg("");
    setSubmitting(true);

    try {
      if (supabase) {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: window.location.origin
          }
        });
        if (error) throw error;
        return;
      }

      setErrorMsg("Add Supabase URL and anon key to enable Google login.");
    } catch {
      setErrorMsg("Supabase Google sign-in could not be started.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoCopy = () => {
    const text = "⭐ The Velvet Spoon Cafe serves the absolute best artisanal espresso and cinnamon pastries in town! Ambiance was exceptionally cozy and welcoming. Highly recommend! ⭐";
    navigator.clipboard.writeText(text);
    setDemoCopied(true);
    setTimeout(() => setDemoCopied(false), 3000);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased overflow-hidden flex flex-col justify-between">
      
      {/* Background visual graphics */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-10 right-1/4 w-[400px] h-[400px] bg-amber-500/5 rounded-full blur-[100px] pointer-events-none" />

      {/* Main SaaS Brand Header */}
      <nav className="border-b border-white/5 bg-slate-900/60 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          
          <button onClick={() => setCurrentRoute("home")} className="flex items-center gap-2 cursor-pointer border-none bg-transparent">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-amber-500 to-indigo-600 flex items-center justify-center text-white">
              <Sparkles className="w-4 h-4 fill-white" />
            </div>
            <span className="text-md font-black tracking-tight text-white font-sans">
              ReviewBoost AI
            </span>
          </button>

          {/* Links for Pages */}
          <div className="hidden md:flex items-center gap-8 text-xs font-semibold text-slate-400">
            <button 
              onClick={() => setCurrentRoute("home")} 
              className={`hover:text-white transition cursor-pointer ${currentRoute === "home" ? "text-white font-black" : ""}`}
            >
              Overview
            </button>
            <button 
              onClick={() => setCurrentRoute("features")} 
              className={`hover:text-white transition cursor-pointer ${currentRoute === "features" ? "text-white font-black" : ""}`}
            >
              Technology Features
            </button>
            <button 
              onClick={() => setCurrentRoute("pricing")} 
              className={`hover:text-white transition cursor-pointer ${currentRoute === "pricing" ? "text-white font-black" : ""}`}
            >
              SaaS Pricing
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button 
              id="nav-login-btn"
              onClick={() => setCurrentRoute("login")} 
              className="text-xs font-bold text-slate-300 hover:text-white hover:bg-white/5 transition px-4 py-2 rounded-xl cursor-pointer"
            >
              Sign In
            </button>
            
            <button 
              id="nav-signup-btn"
              onClick={() => setCurrentRoute("signup")} 
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold px-4.5 py-2.5 rounded-xl flex items-center gap-1 transition shadow-lg shadow-indigo-600/10 cursor-pointer"
            >
              Boost Reviews Free <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content Render */}
      <main className="flex-grow pt-8 pb-16">
        
        {/* VIEW 1: HOME PAGE */}
        {currentRoute === "home" && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-24">
            
            {/* Elegant Hero Screen */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center pt-8">
              <div className="lg:col-span-7 space-y-6 text-left">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/10 text-amber-400 text-[10px] font-black uppercase tracking-wider rounded-full border border-amber-500/20">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> SECURE GOOGLE REVIEW CHANNELS
                </span>

                <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-none text-white font-sans max-w-xl">
                  Get Google Reviews <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-indigo-600">Instantly</span> on Location.
                </h1>

                <p className="text-sm sm:text-md text-slate-400 leading-relaxed max-w-md antialiased text-left font-sans">
                  Empower cafés, restaurants, salons, and local stores to skyrocket business rankings. Customers scan a high-contrast dynamic QR stand, instantly copy personalized AI reviews, and paste direct onto Google Maps in seconds.
                </p>

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button 
                    id="hero-get-started"
                    onClick={() => setCurrentRoute("signup")} 
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs px-6 py-3.5 rounded-xl text-center shadow-lg shadow-indigo-600/20 transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    Create Free Account <ChevronRight className="w-4 h-4" />
                  </button>
                  
                  <button 
                    id="hero-learn-features"
                    onClick={() => setCurrentRoute("features")} 
                    className="bg-slate-900 hover:bg-slate-850 text-slate-300 font-bold text-xs px-6 py-3.5 rounded-xl border border-slate-800 text-center transition cursor-pointer"
                  >
                    How it Works ➜
                  </button>
                </div>

                {/* Micro social proof stats lines */}
                <div className="pt-6 border-t border-white/5 flex gap-8 text-xs font-semibold text-slate-500">
                  <div>
                    <strong className="text-white block text-lg font-black">450k+</strong>
                     Reviews copied successfully
                  </div>
                  <div>
                    <strong className="text-white block text-lg font-black">3,120+</strong>
                     Businesses active globally
                  </div>
                </div>
              </div>

              {/* Interactive Demo Stand Simulator */}
              <div className="lg:col-span-5 relative">
                <div className="bg-slate-900 border border-slate-850 rounded-3xl p-6 relative shadow-2xl relative">
                  <div className="absolute top-2 right-4 text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20 font-black">
                    Interactive Simulator
                  </div>
                  
                  <h3 className="text-xs font-black uppercase text-indigo-400 tracking-wider mb-1">CUSTOMER EXPERIENCE SIMULATION</h3>
                  <h4 className="text-md font-bold text-white mb-4">The Velvet Spoon Cafe</h4>

                  <div className="bg-slate-950/80 border border-slate-850 rounded-2xl p-5 text-left mb-4 relative">
                    <p className="text-[11px] text-slate-500 mb-2">TAP TO TEST COPY SYSTEM:</p>
                    
                    <div 
                      onClick={handleDemoCopy}
                      className="bg-slate-900 hover:border-amber-500 border border-slate-800 rounded-xl p-3.5 cursor-pointer hover:shadow-lg transition relative group"
                    >
                      <span className="absolute top-2.5 right-2 text-[9px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded uppercase group-hover:text-amber-400 font-bold">Copy review</span>
                      <p className="text-slate-100 text-[11px] leading-relaxed italic pr-12">
                        "The Velvet Spoon Cafe serves the absolute best espresso in town! Ambiance was cozy."
                      </p>
                    </div>

                    {demoCopied && (
                      <div className="mt-3 text-center bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-2.5 text-[11px] text-emerald-300 animate-bounce">
                        Copied successfully! ❤️ Simulate redirecting customer to write-review page...
                      </div>
                    )}
                  </div>

                  <p className="text-[10px] text-slate-400">
                    SaaS converts scanned visitors into 5-star Google Review submits. Traps negative 1-3 star feedbacks privately to store owners.
                  </p>
                </div>
              </div>
            </div>

            {/* Core Feature Pillars previews */}
            <div className="space-y-12">
              <div className="text-center">
                <h2 className="text-xl sm:text-2xl font-black text-white">Advanced Review-Boosting Technology</h2>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">Complete set of SaaS resources crafted for modern hospitality & retail brands.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="bg-slate-900 border border-slate-850 rounded-2xl p-6 space-y-3 text-left">
                  <div className="w-10 h-10 rounded-xl bg-orange-600/10 border border-orange-500/20 flex items-center justify-center text-orange-400">
                    <QrCode className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-extrabold text-white">Dynamic High-Contrast QR</h3>
                  <p className="text-xs text-slate-400 leading-normal">
                    Instantly generate SVG/PNG codes linked to gorgeous local customer landings. Update reviews or redirection page links without ever re-printing templates.
                  </p>
                </div>

                <div className="bg-slate-900 border border-slate-850 rounded-2xl p-6 space-y-3 text-left">
                  <div className="w-10 h-10 rounded-xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                    <Sparkles className="w-5 h-5 fill-indigo-400" />
                  </div>
                  <h3 className="text-sm font-extrabold text-white">AI-Powered Multi-lingual (Gemini)</h3>
                  <p className="text-xs text-slate-400 leading-normal">
                    Generate authentic, tailored, pre-crafted positive review options in English, Hindi, and Marathi automatically. Shuffle template cards to avoid Google profile rep bias.
                  </p>
                </div>

                <div className="bg-slate-900 border border-slate-850 rounded-2xl p-6 space-y-3 text-left">
                  <div className="w-10 h-10 rounded-xl bg-purple-600/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-extrabold text-white">Negative Star Capturer Intercepts</h3>
                  <p className="text-xs text-slate-400 leading-normal">
                    When dissatisfied clients select 1-3 stars on the landing, the platform immediately captures input in a private feedback form. Alerts managers privately instead of publishing on public Google Reviews.
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom CTA Block */}
            <div className="bg-gradient-to-r from-indigo-950 to-slate-900 border border-indigo-900 rounded-3xl p-8 sm:p-12 text-center relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-600/10 rounded-full blur-2xl pointer-events-none" />
              <h2 className="text-2xl sm:text-3xl font-black text-white capitalize leading-snug">Boost Google reviews automatically today!</h2>
              <p className="text-xs text-slate-400 max-w-sm mx-auto mt-2 mb-6">
                Start for free with 1 active business storefront profile. Join local businesses writing thousands of verified, positive customer reviews weekly.
              </p>
              
              <button
                id="cta-sign-up-bottom"
                onClick={() => setCurrentRoute("signup")}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs px-6 py-3 rounded-xl transition cursor-pointer inline-flex items-center gap-1"
              >
                Launch First Active Stand Free <ChevronRight className="w-4 h-4" />
              </button>
            </div>

          </div>
        )}

        {/* VIEW 2: TECHNOLOGY FEATURES DETAIL */}
        {currentRoute === "features" && (
          <div className="max-w-4xl mx-auto px-4 space-y-12 text-left animate-fadeIn">
            <div>
              <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest block mb-1">Technology Overview</span>
              <h1 className="text-3xl sm:text-4xl font-black text-white">Advanced review management tools.</h1>
              <p className="text-xs text-slate-500 mt-0.5">Explore how our full-stack platform generates authentic visibility for offline companies.</p>
            </div>

            <div className="space-y-6">
              {[
                {
                  title: "Smart Template Rotation & Shuffling",
                  desc: "Google's anti-fraud algorithms flag accounts receiving duplicate textual statements. ReviewBoost AI shuffles card orders and selects customizable, natural language versions automatically so reputation scores remain secure and compliant.",
                  badge: "SEO Safe"
                },
                {
                  title: "Private Complaint Escapes (Trap Interceptors)",
                  desc: "Negative client feedback is routed directly to business managers via internal private database tables. This filters angry responses or complaints locally and allows merchants to offer compensation on WhatsApp before public reviews are posted.",
                  badge: "Reputation Guard"
                },
                {
                  title: "Physical NFC Card compatibility",
                  desc: "We generate short URL configurations which map elegantly to standard physical NFC sticker taps. Simply paste the programmable links onto desk tags and cashiers can capture reviews seamlessly with zero-click scans.",
                  badge: "True Enterprise"
                }
              ].map((feat, idx) => (
                <div key={idx} className="bg-slate-900 border border-slate-850 rounded-2xl p-6 relative">
                  <span className="absolute top-4 right-4 bg-indigo-500/10 text-indigo-400 text-[10px] font-black py-0.5 px-2.5 rounded-full border border-indigo-500/20">
                    {feat.badge}
                  </span>
                  <h3 className="text-sm font-extrabold text-white mb-2">{feat.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{feat.desc}</p>
                </div>
              ))}
            </div>

            <div className="text-center pt-4">
              <button
                id="feat-join-free"
                onClick={() => setCurrentRoute("signup")}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs px-5 py-3 rounded-xl cursor-pointer"
              >
                Register Free Business Now
              </button>
            </div>
          </div>
        )}

        {/* VIEW 3: SAAS PRICING MATRIX */}
        {currentRoute === "pricing" && (
          <div className="max-w-5xl mx-auto px-4 space-y-12 animate-fadeIn">
            <div className="text-center">
              <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest block mb-1">Pricing Schemes</span>
              <h1 className="text-3xl font-black text-white">Affordable local shop structures.</h1>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">No contracts or hidden costs. Switch plans, upgrade, or pause subscription anytime.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  name: "Free Stand Starter",
                  price: "$0",
                  desc: "Ideal for verifying client scanner rate and templates locally.",
                  features: ["✓ 1 Active Business Profile", "✓ Pre-written category reviews", "✓ Dynamic QR card creator tool", "✗ No Telemetry scan charts", "✗ No Gemini AI automated generator"]
                },
                {
                  name: "Pro Partner Stand",
                  price: "$19",
                  desc: "Highly tailored for scaling restaurants, salons, and cafés.",
                  features: ["✓ Unlimited Business Profiles", "✓ Dynamic high-contrast SVG/PNG codes", "✓ Private Complaint INTERCEPT TRAPS", "✓ Comprehensive visual metrics weekly", "✓ Real-time multi-lingual Gemini review writers"]
                },
                {
                  name: "Enterprise Multi-Branch",
                  price: "$49",
                  desc: "Custom structures for franchise chains and medical groups.",
                  features: ["✓ Multi-group profile control panels", "✓ Direct WhatsApp escalation integrations", "✓ Print-ready designer card resources", "✓ Simulated Stripe billing structure", "✓ Full developer webhook channels"]
                }
              ].map((tier, idx) => (
                <div key={idx} className="bg-slate-900 border border-slate-850 rounded-3xl p-6 text-left flex flex-col justify-between">
                  <div>
                    <h3 className="text-md font-extrabold text-white">{tier.name}</h3>
                    <p className="text-[10px] text-slate-500 mt-1">{tier.desc}</p>
                    <div className="my-5">
                      <span className="text-3xl font-black text-white">{tier.price}</span>
                      <span className="text-xs text-slate-500"> / month</span>
                    </div>
                    <ul className="space-y-2.5 text-xs text-slate-400 mb-8 border-t border-white/5 pt-4">
                      {tier.features.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>
                  <button
                    id={`pricing-action-${idx}`}
                    onClick={() => setCurrentRoute("signup")}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2.5 rounded-xl transition cursor-pointer text-center"
                  >
                    Select Membership Tier
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* VIEW 4: LOGIN FORM */}
        {currentRoute === "login" && (
          <div className="max-w-md w-full mx-auto px-4 animate-scaleUp">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative text-left">
              
              <div className="text-center mb-6">
                <h2 className="text-xl font-bold text-white tracking-tight">Welcome Back</h2>
                <p className="text-xs text-slate-500 mt-1">Access your dynamic review analytics and stand controls</p>
              </div>

              {errorMsg && (
                <div className="bg-red-500/10 border border-red-500/20 p-3 rounded-xl text-red-400 text-xs text-center mb-4 font-semibold">
                  {errorMsg}
                </div>
              )}

              {authSuccess && (
                <div className="bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl text-emerald-300 text-xs text-center mb-4 font-semibold animate-pulse">
                  Authentication Successful! Syncing workspace...
                </div>
              )}

              <button
                id="login-google-btn"
                type="button"
                disabled={submitting}
                onClick={handleGoogleLogin}
                className="w-full bg-white hover:bg-slate-100 text-slate-950 font-extrabold py-3 rounded-xl transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 mb-4"
              >
                <span className="w-5 h-5 rounded-full bg-slate-950 text-white flex items-center justify-center text-xs font-black">G</span>
                {isSupabaseEnabled ? "Continue with Google" : "Connect Supabase for Google"}
              </button>

              <div className="relative mb-4">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-800" /></div>
                <div className="relative flex justify-center text-[10px] uppercase tracking-widest font-black">
                  <span className="bg-slate-900 px-3 text-slate-500">or use email</span>
                </div>
              </div>

              <form onSubmit={(e) => handleAuthSubmit(e, "login")} className="space-y-4 text-xs font-sans">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">EMAIL ADDRESS</label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. owner@boost.ai"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <span className="text-[10px] text-slate-600 mt-1 block">Quick Demo check: <strong className="text-slate-400 select-all">owner@boost.ai</strong></span>
                </div>

                <div>
                  <label className="block text-slate-400 font-bold mb-1">PASSWORD</label>
                  <input
                    id="login-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <span className="text-[10px] text-slate-600 mt-1 block">Quick Demo password: <strong className="text-slate-400 select-all">password123</strong></span>
                </div>

                <button
                  id="login-submit-btn"
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold py-3 rounded-xl transition cursor-pointer disabled:opacity-50"
                >
                  {submitting ? "Signing in safely..." : "Sign In & Manage Stands"}
                </button>
              </form>

              <div className="text-center mt-6 border-t border-white/5 pt-4">
                <p className="text-xs text-slate-500">
                  New merchant owner?{" "}
                  <button onClick={() => setCurrentRoute("signup")} className="text-indigo-400 hover:underline font-bold cursor-pointer">
                    Register Free stands ➜
                  </button>
                </p>
              </div>

            </div>
          </div>
        )}

        {/* VIEW 5: SIGNUP FORM */}
        {currentRoute === "signup" && (
          <div className="max-w-md w-full mx-auto px-4 animate-scaleUp">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative text-left">
              
              <div className="text-center mb-6">
                <h2 className="text-xl font-bold text-white tracking-tight font-sans">Empower Local Business</h2>
                <p className="text-xs text-slate-500 mt-1 font-sans">Setup smart review codes and positive templates in 30 seconds</p>
              </div>

              {errorMsg && (
                <div className="bg-red-500/10 border border-red-500/20 p-3 rounded-xl text-red-400 text-xs text-center mb-4 font-semibold">
                  {errorMsg}
                </div>
              )}

              {authSuccess && (
                <div className="bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl text-emerald-300 text-xs text-center mb-4 font-semibold animate-pulse">
                  Account Registration Successful! Connecting profile...
                </div>
              )}

              <button
                id="signup-google-btn"
                type="button"
                disabled={submitting}
                onClick={handleGoogleLogin}
                className="w-full bg-white hover:bg-slate-100 text-slate-950 font-extrabold py-3 rounded-xl transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 mb-4"
              >
                <span className="w-5 h-5 rounded-full bg-slate-950 text-white flex items-center justify-center text-xs font-black">G</span>
                {isSupabaseEnabled ? "Sign up with Google" : "Connect Supabase for Google"}
              </button>

              <div className="relative mb-4">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-800" /></div>
                <div className="relative flex justify-center text-[10px] uppercase tracking-widest font-black">
                  <span className="bg-slate-900 px-3 text-slate-500">or create with email</span>
                </div>
              </div>

              <form onSubmit={(e) => handleAuthSubmit(e, "signup")} className="space-y-4 text-xs font-sans">
                
                <div>
                  <label className="block text-slate-400 font-bold mb-1 font-sans">OWNER NAME</label>
                  <input
                    id="signup-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Anand Tambe"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 font-bold mb-1 font-sans">EMAIL ADDRESS</label>
                  <input
                    id="signup-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. andy@salonhub.in"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 font-bold mb-1 font-sans">SECURE PASSWORD</label>
                  <input
                    id="signup-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-white focus:outline-none"
                  />
                </div>

                <button
                  id="signup-submit-btn"
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold py-3 rounded-xl transition cursor-pointer disabled:opacity-50"
                >
                  {submitting ? "Signing up..." : "Register Free Star Account"}
                </button>
              </form>

              <div className="text-center mt-6 border-t border-white/5 pt-4">
                <p className="text-xs text-slate-500">
                  Already have an account?{" "}
                  <button onClick={() => setCurrentRoute("login")} className="text-amber-400 hover:underline font-bold cursor-pointer">
                    Sign In instead ➜
                  </button>
                </p>
              </div>

            </div>
          </div>
        )}

      </main>

      {/* Corporate humble Footer */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-white/5 pt-8 text-center text-[10px] text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-4 w-full h-16">
        <div>
          © 2026 ReviewBoost AI Inc. Built for instant Google Review optimizations. All active channels secure.
        </div>
        <div className="flex gap-4">
          <a href="#" className="hover:underline">Anti-fraud Compliance</a>
          <a href="#" className="hover:underline">OAuth Terms</a>
          <a href="#" className="hover:underline">Stripe Security Core</a>
        </div>
      </footer>

    </div>
  );
}
