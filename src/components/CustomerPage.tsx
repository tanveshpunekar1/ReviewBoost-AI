import React, { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { Star, Copy, MessageSquare, Check, Globe, Send, ThumbsDown, Heart } from "lucide-react";
import { Business, ReviewTemplate, Language, TemplateStyle } from "../types";

interface CustomerPageProps {
  businessId: string;
}

export default function CustomerPage({ businessId }: CustomerPageProps) {
  const [business, setBusiness] = useState<Business | null>(null);
  const [originalTemplates, setOriginalTemplates] = useState<ReviewTemplate[]>([]);
  const [templates, setTemplates] = useState<ReviewTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter States
  const [selectedLang, setSelectedLang] = useState<Language>("en");
  const [selectedStyle, setSelectedStyle] = useState<TemplateStyle | "all">("all");

  // Interaction States
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [showFeedbackForm, setShowFeedbackForm] = useState(false);
  const [ratingInput, setRatingInput] = useState<number>(5);

  // Private feedback input
  const [custName, setCustName] = useState("");
  const [custContact, setCustContact] = useState("");
  const [custComments, setCustComments] = useState("");
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [sendingFeedback, setSendingFeedback] = useState(false);

  useEffect(() => {
    // Record SCAN analytics endpoint (public)
    const recordScan = async () => {
      try {
        const platform = /Mobi|Android|iPhone/i.test(navigator.userAgent)
          ? "mobile"
          : /Tablet|iPad/i.test(navigator.userAgent)
          ? "tablet"
          : "desktop";

        await fetch("/api/analytics/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ businessId, platform })
        });
      } catch (err) {
        console.warn("Could not track scan event", err);
      }
    };

    const fetchProfile = async () => {
      try {
        setLoading(true);
        const res = await fetch(`/api/businesses/public/${businessId}`);
        if (!res.ok) {
          throw new Error("Unable to load profile. Please verify the URL or link.");
        }
        const data = await res.json();
        if (data.success) {
          setBusiness(data.business);
          setOriginalTemplates(data.templates);
          
          // Randomize / rotate default reviews to avoid repetitive Google review spikes
          const randomized = [...data.templates].sort(() => Math.random() - 0.5);
          setTemplates(randomized);
          
          // Auto-select language based on available templates, default to en or first template
          if (randomized.length > 0) {
            const languagesAvailable = randomized.map(t => t.language);
            if (!languagesAvailable.includes("en") && languagesAvailable.length > 0) {
              setSelectedLang(languagesAvailable[0]);
            }
          }
        } else {
          throw new Error(data.error || "Profile could not be found");
        }
      } catch (err: any) {
        setError(err.message || "An unexpected error occurred");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
    recordScan();
  }, [businessId]);

  // Filtering Templates
  const filteredTemplates = templates.filter(t => {
    const langMatch = t.language === selectedLang;
    const styleMatch = selectedStyle === "all" || t.style === selectedStyle;
    return langMatch && styleMatch;
  });

  const triggerConfetti = () => {
    // Fire double burst confetti
    confetti({
      particleCount: 150,
      spread: 80,
      origin: { y: 0.6 }
    });
  };

  const handleCopyReview = async (template: ReviewTemplate) => {
    try {
      await navigator.clipboard.writeText(template.text);
      setCopiedText(template.text);
      triggerConfetti();

      // Track CLICK analytic event
      const platform = /Mobi|Android|iPhone/i.test(navigator.userAgent) ? "mobile" : "desktop";
      await fetch("/api/analytics/click", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessId: business?.id,
          templateId: template.id,
          platform
        })
      });

      // Show temporary popup instruction, copy clipboard and launch redirect timer
      setTimeout(() => {
        if (business?.googleReviewLink) {
          window.location.href = business.googleReviewLink;
        }
      }, 2500);
    } catch (err) {
      console.error("Failed to copy", err);
    }
  };

  const submitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ratingInput) return;
    setSendingFeedback(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessId,
          customerName: custName,
          customerContact: custContact,
          rating: ratingInput,
          comments: custComments
        })
      });
      if (res.ok) {
        setFeedbackSent(true);
        // If Whatsapp integration is on, give them quick contact link
        if (business?.enableWhatsApp && business.whatsAppPhone) {
          setTimeout(() => {
            const text = encodeURIComponent(`Hi ${business.name}, I'd like to share some feedback regarding my recent experience: ${custComments}`);
            window.location.href = `https://wa.me/${business.whatsAppPhone.replace(/\D/g, "")}?text=${text}`;
          }, 2000);
        }
      }
    } catch (err) {
      console.error("Failed to submit review", err);
    } finally {
      setSendingFeedback(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-950 p-6">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300 font-medium">Connecting to secure review stand...</p>
        </div>
      </div>
    );
  }

  if (error || !business) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-950 p-6">
        <div className="max-w-md w-full bg-white dark:bg-slate-950 border border-gray-100 dark:border-slate-800 rounded-3xl p-8 text-center shadow-xl">
          <div className="w-16 h-16 bg-red-50 dark:bg-red-950/45 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <ThumbsDown className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">Review Stand Offline</h2>
          <p className="text-gray-500 dark:text-gray-400 mb-6">{error || "The specified business profile is not configured."}</p>
          <a href="/" className="inline-block bg-indigo-600 text-white rounded-xl px-5 py-2.5 font-medium hover:bg-indigo-700 transition">
            Go to ReviewBoost AI Homepage
          </a>
        </div>
      </div>
    );
  }

  // Set style variable dynamically
  const primaryBg = business.themeColor?.background || "#fdfaf2";
  const primaryBrand = business.themeColor?.primary || "#d97706";
  const secondaryBrand = business.themeColor?.secondary || "#1e1b4b";

  return (
    <div 
      className="min-h-screen flex flex-col font-sans transition-colors duration-300 pb-16"
      style={{ backgroundColor: primaryBg }}
    >
      {/* Background Gradient Orbs */}
      <div className="absolute top-0 left-0 right-0 h-48 opacity-20 pointer-events-none" style={{ background: `radial-gradient(circle at top, ${primaryBrand}, transparent)` }} />

      {/* Main Container */}
      <div className="max-w-lg w-full mx-auto px-4 pt-8 flex-grow">
        
        {/* Copied Overlay Alert */}
        {copiedText && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn">
            <div className="bg-white dark:bg-slate-900 border border-emerald-500 rounded-3xl max-w-sm w-full p-6 text-center shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-2 bg-emerald-500 animate-shrinkWidth" />
              <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
                <Check className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2 font-sans">Template Copied!</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 font-sans">
                Excellent! The review has been copied, and we're redirecting you to Google Reviews. Just <strong className="text-emerald-600">paste</strong> and press submit!
              </p>
              <a 
                href={business.googleReviewLink} 
                onClick={() => setCopiedText(null)}
                className="inline-flex items-center gap-2 justify-center w-full px-5 py-3 text-white rounded-xl font-medium transition duration-200"
                style={{ backgroundColor: primaryBrand }}
              >
                Go to Google Reviews Directly <Heart className="w-4 h-4 fill-white" />
              </a>
              <p className="text-xs text-gray-400 mt-3 animate-pulse">Redirecting in 2 seconds...</p>
            </div>
          </div>
        )}

        {/* Business Header */}
        <div className="text-center mb-8">
          <div className="relative inline-block mb-3">
            {business.logoUrl ? (
              <img 
                src={business.logoUrl} 
                alt={`${business.name} logo`} 
                className="w-20 h-20 rounded-full object-cover border-4 border-white dark:border-slate-800 shadow-md ring-2 ring-amber-500/10 mx-auto"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div 
                className="w-20 h-20 rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-lg mx-auto"
                style={{ backgroundColor: primaryBrand }}
              >
                {business.name.split(" ").map(w => w[0]).join("").substring(0, 2).toUpperCase()}
              </div>
            )}
            <span className="absolute -bottom-1 -right-1 bg-yellow-400 text-slate-900 rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wide flex items-center gap-0.5 shadow-sm">
              <Star className="w-3 h-3 fill-slate-900 stroke-none" /> Certified
            </span>
          </div>

          <h1 className="text-2xl font-black tracking-tight mt-2" style={{ color: secondaryBrand }}>
            {business.name}
          </h1>
          <p className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-4 mt-0.5">
            {business.category} Partner
          </p>

          <div className="bg-white/70 dark:bg-slate-900/40 backdrop-blur-md border border-gray-100 dark:border-slate-800 rounded-2xl p-4 max-w-sm mx-auto text-sm shadow-sm ring-1 ring-black/5">
            <p className="text-gray-600 dark:text-gray-300 font-medium leading-relaxed">
              {business.welcomeMessage}
            </p>
          </div>
        </div>

        {/* Happy vs Unhappy Flow Trigger */}
        {!showFeedbackForm ? (
          <div>
            {/* Rating Prompt block */}
            <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-850 rounded-2xl p-5 text-center mb-6 shadow-sm">
              <p className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">How would you rate your experience today?</p>
              <div className="flex justify-center gap-2.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    id={`rating-star-btn-${star}`}
                    onClick={() => {
                      if (star <= 3) {
                        // Negative review trap - route to private feedback
                        setRatingInput(star);
                        setShowFeedbackForm(true);
                      } else {
                        // Safe 4-5 stars: Highlight templates
                        setRatingInput(star);
                      }
                    }}
                    className="p-1 text-yellow-400 hover:scale-125 transition active:scale-95 cursor-pointer"
                  >
                    <Star className={`w-8 h-8 ${star <= ratingInput ? "fill-yellow-400" : "text-gray-300 dark:text-gray-600"}`} />
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-400 mt-2.5">Select a rating of 1 to 5 stars above</p>
            </div>

            {/* Quick Filter Bar */}
            <div className="flex flex-col gap-3 mb-4">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-gray-500 px-1">
                <span className="flex items-center gap-1"><Globe className="w-3.5 h-3.5" /> Language</span>
                <span>Select Style</span>
              </div>
              
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: "en", label: "English" },
                  { key: "hi", label: "हिंदी" },
                  { key: "mr", label: "मराठी" }
                ].map(lang => (
                  <button
                    key={lang.key}
                    id={`lang-sel-${lang.key}`}
                    onClick={() => setSelectedLang(lang.key as Language)}
                    className="py-1.5 px-3 text-xs font-bold rounded-xl border transition-all cursor-pointer"
                    style={{
                      backgroundColor: selectedLang === lang.key ? primaryBrand : "#ffffff",
                      color: selectedLang === lang.key ? "#ffffff" : "#4b5563",
                      borderColor: selectedLang === lang.key ? primaryBrand : "#e5e7eb"
                    }}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>

              {/* Style quick pill lists */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
                {["all", "short", "premium", "genz", "emotional", "luxury", "funny"].map((st) => (
                  <button
                    key={st}
                    id={`style-btn-${st}`}
                    onClick={() => setSelectedStyle(st as any)}
                    className={`px-3 py-1.5 rounded-full border border-gray-200 capitalize font-medium transition cursor-pointer shrink-0 ${
                      selectedStyle === st 
                        ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950 border-transparent font-semibold" 
                        : "bg-white text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Template review card grids */}
            <h3 className="text-sm font-extrabold mb-3 flex items-center gap-1.5 px-1" style={{ color: secondaryBrand }}>
              <Heart className="w-4 h-4 fill-amber-500 text-amber-500" /> TAP TO COPY TEMPLATE REVIEW
            </h3>
            
            {filteredTemplates.length === 0 ? (
              <div className="bg-white/40 dark:bg-slate-900/30 border border-dashed border-gray-300 rounded-3xl p-8 text-center text-sm text-gray-400">
                No custom review templates matches your selection currently. Please toggle English, Hindi or other styles.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredTemplates.map((template) => (
                  <div
                    key={template.id}
                    id={`template-click-card-${template.id}`}
                    onClick={() => handleCopyReview(template)}
                    className="bg-white dark:bg-slate-900 border border-gray-100 hover:border-amber-400 dark:border-slate-800 rounded-2xl p-5 text-left shadow-sm hover:shadow-md transition duration-200 relative cursor-pointer group hover:-translate-y-0.5"
                  >
                    {/* Style Indicator badge */}
                    <div className="flex items-center justify-between mb-2">
                      <span className="bg-amber-100/60 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">
                        {template.style} Style
                      </span>
                      <div className="p-1 rounded-full group-hover:bg-amber-50 dark:group-hover:bg-amber-950/40 transition">
                        <Copy className="w-4 h-4 text-gray-400 group-hover:text-amber-500" />
                      </div>
                    </div>

                    <p className="text-gray-700 dark:text-gray-200 font-medium leading-relaxed text-sm antialiased">
                      {template.text}
                    </p>

                    <div className="mt-4 flex items-center justify-between border-t border-gray-50 dark:border-slate-800/60 pt-3">
                      <span className="text-[10px] text-gray-400 flex items-center gap-1 font-mono">
                        <Heart className="w-3 h-3 fill-gray-300 stroke-none" /> {template.clicks + 14} copies
                      </span>
                      <span className="text-xs text-amber-600 group-hover:text-amber-700 font-bold flex items-center gap-1.5 transition">
                        Click to Copy & Live Review ➜
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Direct Redirect link */}
            <div className="text-center mt-6">
              <a
                href={business.googleReviewLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs font-bold hover:underline transition"
                style={{ color: primaryBrand }}
              >
                Or, directly open standard Google write-review page ➜
              </a>
            </div>

            {/* Unhappy? Feed form option */}
            <div className="text-center mt-8 border-t border-gray-200/50 pt-5">
              <p className="text-xs text-gray-400">Unhappy with something?</p>
              <button
                id="unhappy-feedback-toggle"
                onClick={() => {
                  setRatingInput(2);
                  setShowFeedbackForm(true);
                }}
                className="mt-1 text-sm font-bold text-red-500 hover:text-red-600 underline cursor-pointer"
              >
                Share private feedback directly to the owner instead.
              </button>
            </div>
          </div>
        ) : (
          /* Negative Review Trap: Internal Private Feedback */
          <div className="bg-white dark:bg-slate-900 border border-red-100 rounded-3xl p-6 shadow-xl animate-fadeIn relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-red-400" />
            
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold text-gray-900 dark:text-white flex items-center gap-1.5">
                <MessageSquare className="w-5 h-5 text-red-500" /> Share Private Feedback
              </h3>
              <button
                id="unhappy-close-btn"
                onClick={() => setShowFeedbackForm(false)}
                className="text-xs font-bold text-gray-400 hover:text-gray-600 px-2.5 py-1 rounded-lg hover:bg-gray-100 transition"
              >
                Return
              </button>
            </div>

            {feedbackSent ? (
              <div className="text-center py-6">
                <div className="w-14 h-14 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Check className="w-7 h-7" />
                </div>
                <h4 className="text-md font-bold text-gray-800 dark:text-white">Feedback Sent Internally!</h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 max-w-sm mx-auto">
                  We sincerely appreciate your private comments. Our management team will review this instantly to rectify any concerns.
                </p>
                {business.enableWhatsApp && (
                  <div className="mt-4 bg-emerald-50/60 dark:bg-emerald-950/10 border border-emerald-100 dark:border-emerald-900 rounded-2xl p-4">
                    <p className="text-xs text-emerald-800 dark:text-emerald-300 font-semibold mb-2">Want instant resolution?</p>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 mb-3">You are being redirected to chat with the business owner on WhatsApp.</p>
                    <span className="inline-block bg-emerald-500 text-white rounded-xl px-4 py-2 text-xs font-black">
                      Connecting WhatsApp chat...
                    </span>
                  </div>
                )}
                <button
                  id="final-fb-reset"
                  onClick={() => {
                    setShowFeedbackForm(false);
                    setFeedbackSent(false);
                  }}
                  className="mt-6 text-xs text-indigo-600 font-bold hover:underline"
                >
                  Return to positive templates
                </button>
              </div>
            ) : (
              <form onSubmit={submitFeedback} className="space-y-4">
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Your comments are strictly private. Writing your feedback here ensures the owner receives it instantly without damaging our Google reputation!
                </p>

                {/* Rating review state */}
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Your Rating</label>
                  <div className="flex gap-1.5 text-yellow-400">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button
                        key={star}
                        id={`feedback-star-${star}`}
                        type="button"
                        onClick={() => setRatingInput(star)}
                        className="cursor-pointer hover:scale-110 transition"
                      >
                        <Star className={`w-6 h-6 ${star <= ratingInput ? "fill-yellow-400 text-yellow-400" : "text-gray-300"}`} />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Your Name</label>
                  <input
                    id="feedback-cust-name"
                    type="text"
                    required
                    value={custName}
                    onChange={(e) => setCustName(e.target.value)}
                    placeholder="e.g. Rohit Patel"
                    className="w-full bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Your Phone / Email (Optional)</label>
                  <input
                    id="feedback-cust-contact"
                    type="text"
                    value={custContact}
                    onChange={(e) => setCustContact(e.target.value)}
                    placeholder="e.g. +91 98XXX-XXXXX"
                    className="w-full bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">What went wrong?</label>
                  <textarea
                    id="feedback-cust-comments"
                    required
                    rows={3}
                    value={custComments}
                    onChange={(e) => setCustComments(e.target.value)}
                    placeholder="Describe your dining or service issue..."
                    className="w-full bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
                  />
                </div>

                <button
                  id="unhappy-submit-btn"
                  type="submit"
                  disabled={sendingFeedback}
                  className="w-full bg-red-500 text-white font-bold text-sm py-3 rounded-xl hover:bg-red-600 transition flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {sendingFeedback ? "Saving Privately..." : "Submit Private Feedback"} <Send className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        )}
      </div>

      {/* Branded Footer */}
      <footer className="text-center mt-12 text-[10px] text-gray-400 font-medium">
        Powered by ReviewBoost AI Certified System • Real-Time Safety Secured
      </footer>
    </div>
  );
}
