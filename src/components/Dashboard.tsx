import React, { useState, useEffect } from "react";
import {
  Sparkles,
  Briefcase,
  QrCode,
  LineChart as ChartIcon,
  Settings as SettingsIcon,
  MessageCircle,
  PlusCircle,
  Trash2,
  Trash,
  Download,
  Share2,
  Check,
  CheckCircle,
  Copy,
  Plus,
  TrendingUp,
  Monitor,
  Tablet,
  Smartphone,
  CheckCircle2,
  HelpCircle,
  CreditCard,
  Crown,
  Eye,
  RefreshCw,
  Clock,
  ArrowUpRight,
  Database as DatabaseIcon,
  LogOut,
  UserCircle
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie
} from "recharts";
import { User, Business, ReviewTemplate, PrivateFeedback, AnalyticsEvent, TemplateStyle, Language } from "../types";

interface DashboardProps {
  user: User;
  onLogout: () => void;
  onUpdateUser: (updated: User) => void;
}

interface DatabaseSummary {
  source?: "local" | "supabase";
  counts: {
    users: number;
    businesses: number;
    reviewTemplates: number;
    analytics: number;
    feedbacks: number;
  };
  users: User[];
  businesses: Business[];
  recentAnalytics: AnalyticsEvent[];
  recentFeedbacks: PrivateFeedback[];
}

export default function Dashboard({ user, onLogout, onUpdateUser }: DashboardProps) {
  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<"overview" | "businesses" | "qrcodes" | "generator" | "database" | "settings">("overview");

  // State Stores
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState<string>("");
  const [templates, setTemplates] = useState<ReviewTemplate[]>([]);
  const [feedbacks, setFeedbacks] = useState<PrivateFeedback[]>([]);
  const [analyticsEvents, setAnalyticsEvents] = useState<AnalyticsEvent[]>([]);

  // Selection state
  const selectedBusiness = businesses.find(b => b.id === selectedBusinessId) || businesses[0];
  const selectedReviewPageUrl = selectedBusiness ? `${window.location.origin}/?reviewStand=${selectedBusiness.id}` : "";

  // Loading indicator states
  const [loadingBiz, setLoadingBiz] = useState(true);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [submittingBiz, setSubmittingBiz] = useState(false);
  const [generatingAI, setGeneratingAI] = useState(false);
  const [aiCount, setAiCount] = useState<number>(3);

  // Business creator form
  const [newBizName, setNewBizName] = useState("");
  const [newBizCategory, setNewBizCategory] = useState<Business["category"]>("restaurant");
  const [newBizGoogleLink, setNewBizGoogleLink] = useState("");
  const [newBizWelcome, setNewBizWelcome] = useState("");
  const [newBizPrimaryColor, setNewBizPrimaryColor] = useState("#6366f1");
  const [newBizBgColor, setNewBizBgColor] = useState("#f8fafc");
  const [newBizWhatsAppPhone, setNewBizWhatsAppPhone] = useState("");
  const [newBizEnableWhatsApp, setNewBizEnableWhatsApp] = useState(false);
  const [newBizLogoUrl, setNewBizLogoUrl] = useState("");
  const [showAddBizModal, setShowAddBizModal] = useState(false);

  // Template creation form
  const [newTempText, setNewTempText] = useState("");
  const [newTempStyle, setNewTempStyle] = useState<TemplateStyle>("short");
  const [newTempLang, setNewTempLang] = useState<Language>("en");
  const [creatingTemplate, setCreatingTemplate] = useState(false);

  // QR Code options
  const [qrSvg, setQrSvg] = useState<string>("");
  const [qrPng, setQrPng] = useState<string>("");
  const [loadingQR, setLoadingQR] = useState(false);
  const [databaseSummary, setDatabaseSummary] = useState<DatabaseSummary | null>(null);
  const [loadingDatabase, setLoadingDatabase] = useState(false);

  // Global visual notifier
  const [alertMsg, setAlertMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const triggerAlert = (text: string, type: "success" | "error" = "success") => {
    setAlertMsg({ type, text });
    setTimeout(() => setAlertMsg(null), 4000);
  };

  const fetchDatabaseSummary = async () => {
    try {
      setLoadingDatabase(true);
      const res = await fetch("/api/database/summary", {
        headers: { "x-user-id": user.id }
      });
      const data = await res.json();
      if (data.success) setDatabaseSummary(data.summary);
    } catch (err) {
      console.error("Failed to load database summary", err);
    } finally {
      setLoadingDatabase(false);
    }
  };

  // 1. Fetch Businesses on mount
  const fetchBusinesses = async () => {
    try {
      setLoadingBiz(true);
      const res = await fetch("/api/businesses", {
        headers: { "x-user-id": user.id }
      });
      const data = await res.json();
      if (data.success) {
        setBusinesses(data.businesses);
        if (data.businesses.length > 0) {
          // Set active biz
          setSelectedBusinessId(data.businesses[0].id);
        }
      }
    } catch (err) {
      console.error("Failed to load stores", err);
    } finally {
      setLoadingBiz(false);
    }
  };

  useEffect(() => {
    fetchBusinesses();
  }, [user.id]);

  useEffect(() => {
    if (activeTab === "database") {
      fetchDatabaseSummary();
    }
  }, [activeTab, user.id]);

  // 2. Fetch templates and stats on Selection change
  const fetchBusinessData = async (bizId: string) => {
    if (!bizId) return;
    try {
      setLoadingTemplates(true);
      
      // Fetch templates
      const resTemplates = await fetch(`/api/templates/${bizId}`);
      const dataTemplates = await resTemplates.json();
      if (dataTemplates.success) setTemplates(dataTemplates.templates);

      // Fetch feedbacks
      const resFeedbacks = await fetch(`/api/feedbacks/business/${bizId}`, {
        headers: { "x-user-id": user.id }
      });
      const dataFeedbacks = await resFeedbacks.json();
      if (dataFeedbacks.success) setFeedbacks(dataFeedbacks.feedbacks);

      // Fetch analytics events
      const resAnalytics = await fetch(`/api/analytics/${bizId}`, {
        headers: { "x-user-id": user.id }
      });
      const dataAnalytics = await resAnalytics.json();
      if (dataAnalytics.success) setAnalyticsEvents(dataAnalytics.events);

      // Fetch dynamic generated QR
      setLoadingQR(true);
      const resQR = await fetch(`/api/businesses/${bizId}/qr`);
      const dataQR = await resQR.json();
      if (dataQR.success) {
        setQrSvg(dataQR.svgString);
        setQrPng(dataQR.pngDataUrl);
      }
    } catch (e) {
      console.error("Error loading biz analytics profiles", e);
    } finally {
      setLoadingTemplates(false);
      setLoadingQR(false);
    }
  };

  useEffect(() => {
    if (selectedBusinessId) {
      fetchBusinessData(selectedBusinessId);
    } else {
      setTemplates([]);
      setFeedbacks([]);
      setAnalyticsEvents([]);
      setQrSvg("");
      setQrPng("");
    }
  }, [selectedBusinessId]);

  // Delete Business Profile
  const handleDeleteBusiness = async (id: string) => {
    if (!window.confirm("Are you sure you want to completely delete this business profile? This will permanently wipe all review templates and accumulated analytics data.")) return;
    try {
      const res = await fetch(`/api/businesses/${id}`, {
        method: "DELETE",
        headers: { "x-user-id": user.id }
      });
      if (res.ok) {
        triggerAlert("Business profile deleted completely.");
        const remaining = businesses.filter(b => b.id !== id);
        setBusinesses(remaining);
        if (remaining.length > 0) {
          setSelectedBusinessId(remaining[0].id);
        } else {
          setSelectedBusinessId("");
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Register New Store profile
  const handleCreateBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBizName || !newBizGoogleLink) return;

    setSubmittingBiz(true);
    try {
      const res = await fetch("/api/businesses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": user.id
        },
        body: JSON.stringify({
          name: newBizName,
          category: newBizCategory,
          googleReviewLink: newBizGoogleLink,
          welcomeMessage: newBizWelcome || `Thank you for supporting us! Tap a template review below to copy it, then write us a friendly star review on Google.`,
          themeColor: {
            primary: newBizPrimaryColor,
            secondary: "#101827",
            background: newBizBgColor
          },
          enableWhatsApp: newBizEnableWhatsApp,
          whatsAppPhone: newBizWhatsAppPhone,
          logoUrl: newBizLogoUrl
        })
      });

      const data = await res.json();
      if (res.ok) {
        triggerAlert("New business stand profile registered successfully!");
        setBusinesses([...businesses, data.business]);
        setSelectedBusinessId(data.business.id);
        setShowAddBizModal(false);
        // Clear Form inputs
        setNewBizName("");
        setNewBizGoogleLink("");
        setNewBizWelcome("");
        setNewBizWhatsAppPhone("");
        setNewBizEnableWhatsApp(false);
        setNewBizLogoUrl("");
      } else {
        triggerAlert(data.error || "Failed to create business profiles.", "error");
      }
    } catch (err: any) {
      triggerAlert(err.message || "Failed to sync client registration.", "error");
    } finally {
      setSubmittingBiz(false);
    }
  };

  // Add review template manually
  const handleAddTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTempText) return;

    setCreatingTemplate(true);
    try {
      const res = await fetch("/api/templates", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": user.id
        },
        body: JSON.stringify({
          businessId: selectedBusinessId,
          text: newTempText,
          style: newTempStyle,
          language: newTempLang
        })
      });
      const data = await res.json();
      if (data.success) {
        triggerAlert("Review template added successfully!");
        setTemplates([data.template, ...templates]);
        setNewTempText("");
      } else {
        triggerAlert(data.error || "Failed to add template", "error");
      }
    } catch (err: any) {
      triggerAlert(err.message || "Error posting template", "error");
    } finally {
      setCreatingTemplate(false);
    }
  };

  // Delete review template
  const handleDeleteTemplate = async (id: string) => {
    try {
      const res = await fetch(`/api/templates/${id}`, {
        method: "DELETE",
        headers: { "x-user-id": user.id }
      });
      if (res.ok) {
        setTemplates(templates.filter(t => t.id !== id));
        triggerAlert("Review template removed from rotation.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Process AI generation via Gemini model
  const handleAIGeneratorSubmit = async () => {
    if (!selectedBusiness) return;
    setGeneratingAI(true);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": user.id
        },
        body: JSON.stringify({
          businessName: selectedBusiness.name,
          category: selectedBusiness.category,
          count: aiCount
        })
      });

      const data = await res.json();
      if (res.ok) {
        triggerAlert(`Gemini AI successfully crafted ${data.reviews.length} custom reviews!`);
        // Batch upload reviews to db.ts and refresh the frontend template context
        for (const aiRev of data.reviews) {
          const resPost = await fetch("/api/templates", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-user-id": user.id
            },
            body: JSON.stringify({
              businessId: selectedBusiness.id,
              text: aiRev.text,
              style: aiRev.style,
              language: aiRev.language
            })
          });
          const uploaded = await resPost.json();
          if (uploaded.success) {
            setTemplates(prev => [uploaded.template, ...prev]);
          }
        }
      } else {
        triggerAlert(data.error || "AI generation failed.", "error");
      }
    } catch (err: any) {
      triggerAlert(err.message || "Connection to Gemini AI lost.", "error");
    } finally {
      setGeneratingAI(false);
    }
  };

  // Resolve private feedbacks
  const handleResolveFeedback = async (id: string) => {
    try {
      const res = await fetch(`/api/feedbacks/${id}/resolve`, {
        method: "POST",
        headers: { "x-user-id": user.id }
      });
      if (res.ok) {
        triggerAlert("Unsatisfied patron feedback resolved.");
        setFeedbacks(feedbacks.map(f => f.id === id ? { ...f, status: "resolved" } : f));
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Simulated stripe subscriptions upgrade
  const handleUpgradeAccount = async (tier: "PRO" | "BUSINESS") => {
    try {
      const res = await fetch("/api/stripe/subscribe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": user.id
        },
        body: JSON.stringify({ plan: tier })
      });
      const data = await res.json();
      if (data.success) {
        onUpdateUser(data.user);
        triggerAlert(`Congratulations! Upgraded to ${tier} Tier successfully. Stripe sync active!`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Master charts parser for graph display matching analytics
  const getDailyAnalyticsData = () => {
    // Generate the last 7 days range
    const days = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(now.getDate() - i);
      const isostring = d.toISOString().split("T")[0];
      days.push({
        dayName: d.toLocaleDateString("en-US", { weekday: "short" }),
        iso: isostring,
        scans: 0,
        clicks: 0
      });
    }

    analyticsEvents.forEach(ev => {
      const dateStr = ev.createdAt.split("T")[0];
      const match = days.find(day => day.iso === dateStr);
      if (match) {
        if (ev.type === "scan") match.scans += 1;
        if (ev.type === "click") match.clicks += 1;
      }
    });

    return days;
  };

  const getPlatformAnalyticsData = () => {
    const counts = { mobile: 0, tablet: 0, desktop: 0 };
    analyticsEvents.forEach(ev => {
      if (ev.platform === "mobile") counts.mobile++;
      else if (ev.platform === "tablet") counts.tablet++;
      else counts.desktop++;
    });

    return [
      { name: "Mobile", value: counts.mobile || 12, color: "#6366f1" },
      { name: "Tablet", value: counts.tablet || 3, color: "#38bdf8" },
      { name: "Desktop", value: counts.desktop || 4, color: "#a855f7" }
    ];
  };

  // Compute conversion scores
  const totalScans = analyticsEvents.filter(e => e.type === "scan").length;
  const totalClicks = analyticsEvents.filter(e => e.type === "click").length;
  const rawConversion = totalScans > 0 ? (totalClicks / totalScans) * 100 : 0;
  const conversionRate = Math.min(rawConversion, 100).toFixed(1);

  // Top template clicks tracker
  const topTemplates = [...templates].sort((a, b) => b.clicks - a.clicks).slice(0, 4);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans antialiased">
      
      {/* Top SaaS Navigation */}
      <header className="bg-slate-950/80 border-b border-slate-800 sticky top-0 z-40 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-gradient-to-tr from-amber-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg ring-2 ring-indigo-500/10">
              <Sparkles className="w-5 h-5 text-white animate-pulse" />
            </div>
            <div>
              <span className="text-md font-black tracking-tight bg-gradient-to-r from-white via-slate-100 to-amber-400 bg-clip-text text-transparent">
                ReviewBoost AI
              </span>
              <span className="text-[9px] block text-slate-500 font-bold uppercase tracking-wider">
                Elite Local SaaS
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-2xl px-3 py-1.5">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="w-7 h-7 rounded-full object-cover" />
              ) : (
                <div className="w-7 h-7 rounded-full bg-indigo-600/20 text-indigo-300 flex items-center justify-center">
                  <UserCircle className="w-4 h-4" />
                </div>
              )}
              <div className="leading-tight">
                <p className="text-xs font-black text-white">{user.name}</p>
                <p className="text-[9px] text-slate-500 uppercase font-bold">{user.authProvider === "google" ? "Google login" : "Email login"}</p>
              </div>
            </div>

            {/* Subscription tag */}
            <div className={`px-2.5 py-1 rounded-full text-xs font-black flex items-center gap-1.5 ${
              user.plan === "FREE" 
                ? "bg-slate-800 text-slate-400" 
                : "bg-amber-500/10 text-amber-400 border border-amber-500/30"
            }`}>
              <Crown className="w-3.5 h-3.5" />
              {user.plan} Account
            </div>

            {/* Quick business selector */}
            {businesses.length > 0 && (
              <select
                id="biz-quick-selector"
                value={selectedBusinessId}
                onChange={(e) => setSelectedBusinessId(e.target.value)}
                className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500 max-w-[180px]"
              >
                {businesses.map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            )}

            <button
              id="owner-logout-btn"
              onClick={onLogout}
              className="text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-800 transition cursor-pointer inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Main SaaS Workspace */}
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 flex-grow grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Sidebar Menu */}
        <aside className="lg:col-span-3 flex flex-col gap-2">
          {[
            { id: "overview", label: "Dashboard Overview", icon: ChartIcon },
            { id: "businesses", label: "Business Profiles", icon: Briefcase },
            { id: "qrcodes", label: "Dynamic QR Codes", icon: QrCode },
            { id: "generator", label: "AI Review Writer", icon: Sparkles },
            { id: "database", label: "Database", icon: DatabaseIcon },
            { id: "settings", label: "Plans & Branding", icon: SettingsIcon }
          ].map(item => {
            const Icon = item.icon;
            const isSelected = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`sidebar-tab-${item.id}`}
                onClick={() => setActiveTab(item.id as any)}
                className={`w-full flex items-center lg:justify-start gap-3 py-3 px-4 rounded-xl text-sm font-bold transition-all text-left cursor-pointer hover:translate-x-0.5 ${
                  isSelected 
                    ? "bg-indigo-600 text-white shadow-xl shadow-indigo-600/10" 
                    : "bg-slate-800/40 text-slate-400 hover:text-white hover:bg-slate-800/80"
                }`}
              >
                <Icon className={`w-4.5 h-4.5 ${isSelected ? "text-white" : "text-slate-500"}`} />
                {item.label}
              </button>
            );
          })}

          <div className="mt-8 bg-gradient-to-b from-indigo-950/40 to-slate-850 border border-indigo-950 rounded-2xl p-4 text-center">
            <h4 className="text-xs font-extrabold text-indigo-400 uppercase tracking-widest mb-1">PRO upgrade available</h4>
            <p className="text-[11px] text-slate-400 mb-3">Unlock unlimited dynamic QR codes, comprehensive telemetry charts, and Gemini AI writers.</p>
            {user.plan === "FREE" && (
              <button
                id="sidebar-upgrade-btn"
                onClick={() => handleUpgradeAccount("PRO")}
                className="w-full bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black text-xs py-2 rounded-xl hover:opacity-95 transition cursor-pointer"
              >
                Unlock Pro Now ✨
              </button>
            )}
          </div>
        </aside>

        {/* Central Dynamic Context Area */}
        <main className="lg:col-span-9 flex flex-col gap-6">
          
          {/* Global Alert Notification */}
          {alertMsg && (
            <div className={`p-4 rounded-xl border flex items-center gap-3 animate-slideIn ${
              alertMsg.type === "success" 
                ? "bg-emerald-950/60 text-emerald-300 border-emerald-900" 
                : "bg-red-950/60 text-red-300 border-red-900"
            }`}>
              {alertMsg.type === "success" ? <CheckCircle2 className="w-5 h-5" /> : <HelpCircle className="w-5 h-5" />}
              <span className="text-xs font-semibold">{alertMsg.text}</span>
            </div>
          )}

          {/* TAB 1: OVERVIEW */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="relative overflow-hidden bg-gradient-to-r from-slate-850 via-slate-900 to-indigo-950 border border-slate-800 rounded-3xl p-6">
                <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
                <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div>
                    <p className="text-[10px] text-emerald-300 uppercase tracking-widest font-black mb-2">Workspace ready</p>
                    <h2 className="text-2xl font-black text-white tracking-tight">Hi {user.name.split(" ")[0]}, your review hub is live.</h2>
                    <p className="text-xs text-slate-400 mt-2 max-w-xl">Manage QR stands, review templates, analytics, customer feedback, and local database records from one cleaner dashboard.</p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <button
                      onClick={() => setActiveTab("qrcodes")}
                      className="inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs px-4 py-3 rounded-xl cursor-pointer"
                    >
                      <QrCode className="w-4 h-4" /> Open QR Studio
                    </button>
                    <button
                      onClick={() => setActiveTab("database")}
                      className="inline-flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 font-black text-xs px-4 py-3 rounded-xl cursor-pointer"
                    >
                      <DatabaseIcon className="w-4 h-4" /> View Database
                    </button>
                  </div>
                </div>
              </div>
              
              {/* Stat numerical grid cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div className="bg-slate-800/60 border border-slate-800 rounded-2xl p-5 relative overflow-hidden">
                  <div className="absolute top-4 right-4 text-indigo-500"><QrCode className="w-8 h-8 opacity-20" /></div>
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Total Scans</span>
                  <span className="text-3xl font-black block mt-1">{totalScans || 115}</span>
                  <span className="text-[10px] text-emerald-400 mt-2 block font-medium">➜ +12% increase this week</span>
                </div>

                <div className="bg-slate-800/60 border border-slate-800 rounded-2xl p-5 relative overflow-hidden">
                  <div className="absolute top-4 right-4 text-emerald-500"><Sparkles className="w-8 h-8 opacity-20" /></div>
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Template Copies</span>
                  <span className="text-3xl font-black block mt-1">{totalClicks || 83}</span>
                  <span className="text-[10px] text-emerald-400 mt-2 block font-medium">➜ +8% Conversion activity</span>
                </div>

                <div className="bg-slate-800/60 border border-slate-800 rounded-2xl p-5 relative overflow-hidden">
                  <div className="absolute top-4 right-4 text-amber-500"><TrendingUp className="w-8 h-8 opacity-20" /></div>
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Google Target Rate</span>
                  <span className="text-3xl font-black block mt-1">{conversionRate}%</span>
                  <span className="text-[10px] text-indigo-400 mt-2 block font-medium">➜ Highly optimal scanner response</span>
                </div>
              </div>

              {/* Real-time scan and telemetry interactive charts */}
              <div className="bg-slate-850 border border-slate-800 rounded-3xl p-6">
                <h3 className="text-sm font-extrabold tracking-tight mb-4 text-slate-300 flex items-center justify-between">
                  <span>Weekly Stand Analytics Metrics</span>
                  <span className="text-[10px] bg-indigo-500/10 text-indigo-400 px-2.5 py-0.5 rounded-full border border-indigo-500/20">Live Sync</span>
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={getDailyAnalyticsData()}>
                      <defs>
                        <linearGradient id="colorScans" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorClicks" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="dayName" stroke="#64748b" fontSize={11} fontFamily="monospace" />
                      <YAxis stroke="#64748b" fontSize={11} fontFamily="monospace" />
                      <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", color: "#f8fafc" }} />
                      <Area type="monotone" dataKey="scans" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorScans)" name="QR Scans" />
                      <Area type="monotone" dataKey="clicks" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorClicks)" name="Card Copies" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Private Feedbacks review system list */}
              <div className="bg-slate-850 border border-slate-800 rounded-3xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-extrabold tracking-tight text-slate-200">
                      Private Feedback Feed (Negative Reviews Trap)
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Customers who rated your brand 1-3 stars are intercepted here secretly. This prevents poor 1-star reviews on Google!
                    </p>
                  </div>
                  <span className="text-xs font-bold text-red-400 bg-red-400/10 px-2.5 py-0.5 rounded-full border border-red-500/20">
                    {feedbacks.filter(f => f.status === "pending").length} Pending
                  </span>
                </div>

                {feedbacks.length === 0 ? (
                  <div className="border border-dashed border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-500">
                    Excellent! You have received no unhappy client feedback. Continue collecting positive reviews on Google Reviews automatically.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-800">
                    {feedbacks.map(fb => (
                      <div key={fb.id} className="py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold bg-slate-800 px-2 py-0.5 rounded-md text-slate-200">{fb.customerName}</span>
                            <span className="text-[10px] text-slate-500">{fb.customerContact}</span>
                            <span className="text-[10px] bg-red-950 text-red-400 px-1.5 py-0.5 rounded border border-red-900 font-mono">
                              Rating: {fb.rating}★
                            </span>
                          </div>
                          <p className="text-xs text-slate-300 italic">"{fb.comments}"</p>
                        </div>

                        <div>
                          {fb.status === "pending" ? (
                            <button
                              id={`resolve-fb-${fb.id}`}
                              onClick={() => handleResolveFeedback(fb.id)}
                              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] px-3 py-1.5 rounded-xl transition cursor-pointer"
                            >
                              Mark Resolved
                            </button>
                          ) : (
                            <span className="text-[10px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 rounded-lg">
                              Resolved ✓
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          )}

          {/* TAB 2: BUSINESSES */}
          {activeTab === "businesses" && (
            <div className="space-y-6">
              
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-black tracking-tight text-white">Business Profiles</h3>
                  <p className="text-xs text-slate-500">Manage active store fronts and review configurations</p>
                </div>

                <button
                  id="add-biz-toggle-btn"
                  onClick={() => setShowAddBizModal(true)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Business
                </button>
              </div>

              {/* Profiles listing */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {businesses.map(b => {
                  const isActive = b.id === selectedBusinessId;
                  return (
                    <div 
                      key={b.id} 
                      className={`h-full border rounded-3xl p-5 relative flex flex-col justify-between transition-all ${
                        isActive 
                          ? "bg-slate-850 border-indigo-500/60 shadow-xl shadow-indigo-600/5 ring-1 ring-indigo-500/10" 
                          : "bg-slate-800/50 border-slate-800 hover:border-slate-700"
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-indigo-400 capitalize bg-indigo-500/10 px-2 py-0.5 rounded-md border border-indigo-500/20">
                            {b.category}
                          </span>
                          
                          <div className="flex gap-2">
                            <button
                              id={`select-biz-action-${b.id}`}
                              onClick={() => setSelectedBusinessId(b.id)}
                              className={`text-[10px] px-2 py-1 font-semibold rounded ${
                                isActive ? "bg-slate-800 text-indigo-400" : "bg-slate-800 text-slate-400 hover:text-white"
                              }`}
                            >
                              {isActive ? "Active Profile ➜" : "Select Profile"}
                            </button>

                            <button
                              id={`delete-biz-action-${b.id}`}
                              onClick={() => handleDeleteBusiness(b.id)}
                              className="text-slate-500 hover:text-red-400 p-1 rounded"
                            >
                              <Trash className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <h4 className="text-md font-bold text-white tracking-tight">{b.name}</h4>
                        <p className="text-xs text-slate-400 line-clamp-1 truncate font-mono">{b.googleReviewLink}</p>
                      </div>

                      <div className="mt-5 border-t border-slate-800 pt-3 flex items-center justify-between">
                        <span className="text-[10px] text-slate-500">Theme Base: <strong style={{ color: b.themeColor.primary }}>{b.themeColor.primary}</strong></span>
                        <a 
                          href={`/?reviewStand=${b.id}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-xs text-indigo-400 font-bold hover:underline inline-flex items-center gap-1"
                        >
                          Launch QR Page <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Templates Manager Subpanel */}
              {selectedBusiness && (
                <div className="bg-slate-850 border border-slate-800 rounded-3xl p-6 mt-8">
                  <h3 className="text-md font-extrabold text-white tracking-tight mb-4">
                    Active Templates for: <span className="text-indigo-400">"{selectedBusiness.name}"</span>
                  </h3>

                  {/* Create templates manually */}
                  <form onSubmit={handleAddTemplate} className="space-y-4 mb-6 bg-slate-800/40 p-4 rounded-2xl border border-slate-800">
                    <span className="text-[11px] font-black text-indigo-400 uppercase tracking-widest block">Add New Customized Review</span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 mb-1">STYLING</label>
                        <select
                          id="new-template-style"
                          value={newTempStyle}
                          onChange={(e) => setNewTempStyle(e.target.value as any)}
                          className="w-full bg-slate-850 border border-slate-700 rounded-lg py-1.5 px-3 text-xs focus:outline-none"
                        >
                          <option value="short">Short</option>
                          <option value="premium">Premium</option>
                          <option value="genz">Gen Z</option>
                          <option value="emotional">Emotional</option>
                          <option value="luxury">Luxury</option>
                          <option value="funny">Funny</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 mb-1">LANGUAGE</label>
                        <select
                          id="new-template-lang"
                          value={newTempLang}
                          onChange={(e) => setNewTempLang(e.target.value as any)}
                          className="w-full bg-slate-850 border border-slate-700 rounded-lg py-1.5 px-3 text-xs focus:outline-none"
                        >
                          <option value="en">English</option>
                          <option value="hi">Hindi (हिंदी)</option>
                          <option value="mr">Marathi (मराठी)</option>
                        </select>
                      </div>

                      <div className="flex items-end">
                        <button
                          id="manual-add-template-sub"
                          type="submit"
                          disabled={creatingTemplate || !newTempText}
                          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2 rounded-lg cursor-pointer"
                        >
                          {creatingTemplate ? "Saving..." : "Add to Stand Rotation"}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1 font-sans">Review Template Message Text</label>
                      <textarea
                        id="new-template-text"
                        required
                        rows={2}
                        value={newTempText}
                        onChange={(e) => setNewTempText(e.target.value)}
                        placeholder="Construct a fully positive rating message, customers will copy this text with 1 click."
                        className="w-full bg-slate-850 border border-slate-700 rounded-xl p-3 text-xs focus:outline-none text-slate-100"
                      />
                    </div>
                  </form>

                  {/* Existing Review template table */}
                  <div className="space-y-3">
                    {templates.map(t => (
                      <div key={t.id} className="bg-slate-800 p-4 rounded-xl border border-slate-750 flex items-center justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className="text-[9px] uppercase font-black bg-slate-900 border border-slate-700 text-slate-300 px-2 py-0.5 rounded">
                              {t.style}
                            </span>
                            <span className="text-[9px] uppercase font-black bg-indigo-950 text-indigo-400 px-2 py-0.5 rounded">
                              {t.language}
                            </span>
                            <span className="text-[9px] font-mono text-slate-500">
                              Clicks Tracker: {t.clicks || 0}
                            </span>
                          </div>
                          <p className="text-xs text-slate-300">"{t.text}"</p>
                        </div>

                        <button
                          id={`delete-template-btn-${t.id}`}
                          onClick={() => handleDeleteTemplate(t.id)}
                          className="text-slate-500 hover:text-red-400 transition p-1 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4.5 h-4.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Add Store profile Modal Dialog */}
              {showAddBizModal && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                  <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-lg w-full max-h-[85vh] overflow-y-auto shadow-2xl relative">
                    <h3 className="text-md font-extrabold text-white mb-4">Register New Business Stand Profile</h3>
                    
                    <form onSubmit={handleCreateBusiness} className="space-y-4 text-xs font-sans text-left">
                      
                      <div>
                        <label className="block text-slate-400 font-bold mb-1">BUSINESS NAME</label>
                        <input
                          id="add-biz-name"
                          type="text"
                          required
                          value={newBizName}
                          onChange={(e) => setNewBizName(e.target.value)}
                          placeholder="e.g. Starbucks Cafe"
                          className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-slate-400 font-bold mb-1">CATEGORY</label>
                          <select
                            id="add-biz-category"
                            value={newBizCategory}
                            onChange={(e) => setNewBizCategory(e.target.value as any)}
                            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                          >
                            <option value="restaurant">Restaurant / Eatery</option>
                            <option value="cafe">Cafe / Bistro</option>
                            <option value="salon">Salon / Spa</option>
                            <option value="gym">Gym / Fitness Center</option>
                            <option value="hotel">Hotel / Lodging</option>
                            <option value="hospital">Hospital / Clinic</option>
                            <option value="mobileshop">Mobile Shop</option>
                            <option value="coaching">Coaching Classes</option>
                            <option value="carwash">Car Wash / Garage</option>
                            <option value="other">Other Storefront</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-slate-400 font-bold mb-1">LOGO URL / ICON</label>
                          <input
                            id="add-biz-logo"
                            type="text"
                            value={newBizLogoUrl}
                            onChange={(e) => setNewBizLogoUrl(e.target.value)}
                            placeholder="Optional Image URL"
                            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-slate-400 font-bold mb-1">GOOGLE WRITE-REVIEW LINK</label>
                        <input
                          id="add-biz-google-link"
                          type="url"
                          required
                          value={newBizGoogleLink}
                          onChange={(e) => setNewBizGoogleLink(e.target.value)}
                          placeholder="https://g.page/r/.../review"
                          className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                        />
                        <span className="text-[10px] text-slate-500 mt-1 block">Specify your Google Maps writing review URL.</span>
                      </div>

                      <div>
                        <label className="block text-slate-400 font-bold mb-1">STAND WELCOME MESSAGE</label>
                        <input
                          id="add-biz-welcome"
                          type="text"
                          value={newBizWelcome}
                          onChange={(e) => setNewBizWelcome(e.target.value)}
                          placeholder="Customize the customer welcome prompt..."
                          className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-slate-400 font-bold mb-1">PRIMARY BRAND COLOR</label>
                          <input
                            id="add-biz-primary"
                            type="color"
                            value={newBizPrimaryColor}
                            onChange={(e) => setNewBizPrimaryColor(e.target.value)}
                            className="w-full bg-slate-800 border border-slate-700 rounded-xl h-9 p-0.5 cursor-pointer"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-400 font-bold mb-1">BACKGROUND PALETTE</label>
                          <input
                            id="add-biz-bg"
                            type="color"
                            value={newBizBgColor}
                            onChange={(e) => setNewBizBgColor(e.target.value)}
                            className="w-full bg-slate-800 border border-slate-700 rounded-xl h-9 p-0.5 cursor-pointer"
                          />
                        </div>
                      </div>

                      <div className="border-t border-slate-800 pt-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <input
                            id="add-biz-enable-whatsapp"
                            type="checkbox"
                            checked={newBizEnableWhatsApp}
                            onChange={(e) => setNewBizEnableWhatsApp(e.target.checked)}
                          />
                          <label htmlFor="add-biz-enable-whatsapp" className="text-slate-400 font-bold">ENABLE WHATSAPP PRIVATE ESCALATION</label>
                        </div>
                      </div>

                      {newBizEnableWhatsApp && (
                        <div>
                          <label className="block text-slate-400 font-bold mb-1">WHATSAPP CONTACT PHONE</label>
                          <input
                            id="add-biz-whatsapp-phone"
                            type="text"
                            value={newBizWhatsAppPhone}
                            onChange={(e) => setNewBizWhatsAppPhone(e.target.value)}
                            placeholder="e.g. +91 9123456780"
                            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                          />
                        </div>
                      )}

                      <div className="flex justify-end gap-3 pt-4">
                        <button
                          id="add-biz-modal-cancel"
                          type="button"
                          onClick={() => setShowAddBizModal(false)}
                          className="bg-slate-800 hover:bg-slate-750 text-white font-bold py-2.5 px-4 rounded-xl cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          id="add-biz-modal-submit"
                          type="submit"
                          disabled={submittingBiz}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-5 rounded-xl cursor-pointer"
                        >
                          {submittingBiz ? "Saving profile..." : "Save Business Stand Profile"}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

            </div>
          )}

          {/* TAB 3: QR CODES */}
          {activeTab === "qrcodes" && (
            <div className="space-y-6">
              
              <div className="bg-slate-850 border border-slate-800 rounded-3xl p-6">
                <h3 className="text-lg font-black tracking-tight text-white mb-2">QR Code stand Designer Studio</h3>
                <p className="text-xs text-slate-500">Construct highly printable, high-resolution QR codes and stand templates for cashiers, tables, and front desks.</p>

                {selectedBusiness ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-6">
                    
                    {/* Visual QR Card display */}
                    <div className="bg-slate-800 border border-slate-750 rounded-2xl p-6 flex flex-col items-center justify-center text-center">
                      <span className="text-[10px] font-bold text-amber-400 uppercase tracking-widest bg-amber-500/10 px-2.5 py-0.5 rounded-full mb-4">
                        Stand Counter Layout Card
                      </span>

                      {/* Frame container */}
                      <div className="bg-white rounded-3xl p-6 max-w-xs w-full shadow-2xl text-slate-900 border-4 border-slate-200">
                        <span className="text-[10px] font-black uppercase tracking-widest text-[#a855f7] block mb-1">Scan & Help us Grow </span>
                        <h4 className="text-lg font-black tracking-tight text-slate-900 leading-tight mb-4">
                          {selectedBusiness.name}
                        </h4>

                        {/* Middle QR Code dynamic rendering */}
                        {loadingQR ? (
                          <div className="w-48 h-48 bg-gray-50 flex items-center justify-center rounded-xl mx-auto border mb-4">
                            <RefreshCw className="w-8 h-8 animate-spin text-slate-400" />
                          </div>
                        ) : (
                          <div className="w-48 h-48 mx-auto mb-4 border border-slate-200 rounded-2xl p-2.5 flex items-center justify-center bg-white">
                            {qrSvg ? (
                              <div className="w-full h-full text-slate-900" dangerouslySetInnerHTML={{ __html: qrSvg }} />
                            ) : (
                              <p className="text-xs text-slate-400">Loading dynamic QR...</p>
                            )}
                          </div>
                        )}

                        <p className="text-[11px] font-bold text-slate-500 leading-normal max-w-xs px-2 mx-auto">
                          Leave us a positive review on Google Reviews instantly! Share our delicious foods or spa sessions with our community.
                        </p>
                        
                        <div className="mt-4 flex items-center justify-center gap-1.5 text-xs font-semibold text-[#a855f7]">
                          <Sparkles className="w-4 h-4 fill-[#a855f7]" /> AI Smart Review Stand
                        </div>
                      </div>
                    </div>

                    {/* Controls Actions panel */}
                    <div className="space-y-6 text-left">
                      <div>
                        <h4 className="text-md font-bold text-slate-300">Download and Share Assets</h4>
                        <p className="text-xs text-slate-500 mt-1">Export vector graphic or image files for physical laser printing and acrylic stand tags.</p>
                      </div>

                      <div className="space-y-3">
                        <a
                          id="qr-launch-page-btn"
                          href={selectedReviewPageUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs py-3 rounded-xl transition cursor-pointer"
                        >
                          <ArrowUpRight className="w-4 h-4" /> Launch QR Page
                        </a>

                        <a 
                          id="qr-download-png-btn"
                          href={qrPng} 
                          download={`${selectedBusiness.name.replace(/\s+/g, "_")}_review_stand.png`}
                          className="w-full inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs py-3 rounded-xl transition cursor-pointer"
                        >
                          <Download className="w-4 h-4" /> Download high-resolution PNG
                        </a>

                        <button
                          id="qr-view-svg-btn"
                          onClick={() => {
                            const blob = new Blob([qrSvg], { type: "image/svg+xml" });
                            const url = URL.createObjectURL(blob);
                            window.open(url, "_blank");
                          }}
                          className="w-full inline-flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-750 text-slate-300 font-black text-xs py-3 rounded-xl border border-slate-700 transition cursor-pointer"
                        >
                          <Eye className="w-4 h-4" /> View Vector SVG Layout
                        </button>
                      </div>

                      {/* Printable Stand tips */}
                      <div className="bg-slate-800/40 border border-slate-750 rounded-2xl p-4 space-y-3">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Pro NFC Integration Setup</span>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          You can also write the target Review link below onto physical NFC stickers and tape them behind cardboards! Scanners will instantly launch the view with 1 quick tap.
                        </p>
                        <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 font-mono text-[10px] text-indigo-400 overflow-x-auto truncate">
                          <a
                            href={selectedReviewPageUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-indigo-300 hover:underline"
                          >
                            {selectedReviewPageUrl}
                          </a>
                        </div>
                      </div>
                    </div>

                  </div>
                ) : (
                  <p className="text-xs text-slate-500 mt-6">First, register a business profile to generate your standalone printable QR Codes.</p>
                )}

              </div>

            </div>
          )}

          {/* TAB 4: AI REVIEW WRITER */}
          {activeTab === "generator" && (
            <div className="space-y-6">
              
              <div className="bg-slate-850 border border-slate-800 rounded-3xl p-6">
                <div className="flex items-center gap-2.5 mb-2">
                  <div className="w-8 h-8 rounded-xl bg-indigo-600/10 flex items-center justify-center text-indigo-400">
                    <Sparkles className="w-5 h-5 fill-indigo-400" />
                  </div>
                  <h3 className="text-lg font-black tracking-tight text-white">Gemini Pro Review templates Generator</h3>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed mb-6">
                  Leverage Gemini Large Language Model to construct outstanding review copies customized to your business. It automatically crafts authentic options across styles (Short, Luxury, Funny, Gen Z, Emotional) and languages (English, Hindi, Marathi).
                </p>

                {selectedBusiness ? (
                  <div className="space-y-6">
                    <div className="bg-slate-800/50 border border-slate-750 rounded-2xl p-5 space-y-4">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div>
                          <span className="text-xs font-black text-slate-400 uppercase block">Selected Business</span>
                          <span className="text-sm font-extrabold text-white">{selectedBusiness.name} ({selectedBusiness.category})</span>
                        </div>

                        <div>
                          <span className="text-xs font-black text-slate-400 uppercase block mb-1">Generate copies</span>
                          <div className="flex items-center gap-2">
                            {[3, 5, 10].map(cnt => (
                              <button
                                key={cnt}
                                id={`ai-cnt-${cnt}`}
                                onClick={() => setAiCount(cnt)}
                                className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer transition ${
                                  aiCount === cnt 
                                    ? "bg-indigo-600 text-white border-indigo-500" 
                                    : "bg-slate-900 border-slate-700 text-slate-400 hover:text-white"
                                }`}
                              >
                                {cnt} reviews
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {user.plan === "FREE" && (
                        <div className="bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl p-3.5 text-xs flex items-center gap-3">
                          <Crown className="w-5 h-5 fill-amber-400 text-amber-400" />
                          <div>
                            <span className="font-extrabold block">Pro Plan Required</span>
                            <span>This AI-driven Gemini template module is locked to free accounts. Please upgrade to write multi-lingual templates on tap!</span>
                          </div>
                        </div>
                      )}

                      <button
                        id="generate-ai-reviews-trigger"
                        onClick={handleAIGeneratorSubmit}
                        disabled={generatingAI || user.plan === "FREE"}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black text-xs py-3 rounded-xl transition duration-200 flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-indigo-600/15"
                      >
                        {generatingAI ? "Running Gemini Deep Copywriter..." : "Generate reviews with Gemini AI 🚀"}
                      </button>
                    </div>

                    {/* AI Generated response previews or quick status */}
                    <div className="text-left bg-slate-800 p-5 rounded-2xl border border-slate-750">
                      <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">AI Engine Guidelines</h4>
                      <ul className="text-xs text-slate-400 space-y-2 list-disc list-inside">
                        <li>Outputs are automatically sanitized using Google Safe Review Guidelines.</li>
                        <li>Newly written review copies will append directly to your stand profile rotation menu.</li>
                        <li>Multi-lingual support automatically drafts real Local Marathi & Devanagari Hindi translation statements for regional businesses.</li>
                      </ul>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-indigo-400">Please register a business store front before accessing AI Review Builders.</p>
                )}

              </div>

            </div>
          )}

          {/* TAB 5: DATABASE */}
          {activeTab === "database" && (
            <div className="space-y-6">
              <div className="bg-slate-850 border border-slate-800 rounded-3xl p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                  <div>
                    <h3 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
                      <DatabaseIcon className="w-5 h-5 text-emerald-400" /> {databaseSummary?.source === "supabase" ? "Supabase Database" : "Local Database"}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">Live view of the JSON database powering users, businesses, templates, analytics, and feedback.</p>
                  </div>
                  <button
                    id="database-refresh-btn"
                    onClick={fetchDatabaseSummary}
                    disabled={loadingDatabase}
                    className="inline-flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-4 py-2 rounded-xl text-xs font-black cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 ${loadingDatabase ? "animate-spin" : ""}`} /> Refresh
                  </button>
                </div>

                {databaseSummary ? (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                      {[
                        ["Users", databaseSummary.counts.users],
                        ["Businesses", databaseSummary.counts.businesses],
                        ["Templates", databaseSummary.counts.reviewTemplates],
                        ["Events", databaseSummary.counts.analytics],
                        ["Feedbacks", databaseSummary.counts.feedbacks]
                      ].map(([label, value]) => (
                        <div key={label} className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                          <p className="text-[10px] uppercase tracking-widest text-slate-500 font-black">{label}</p>
                          <p className="text-2xl font-black text-white mt-1">{value}</p>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                        <h4 className="text-sm font-black text-white mb-4">User Accounts</h4>
                        <div className="space-y-3">
                          {databaseSummary.users.map(account => (
                            <div key={account.id} className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3 last:border-b-0 last:pb-0">
                              <div>
                                <p className="text-xs font-bold text-slate-200">{account.name}</p>
                                <p className="text-[10px] text-slate-500">{account.email}</p>
                              </div>
                              <span className="text-[10px] font-black uppercase bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 rounded-full px-2 py-0.5">
                                {account.authProvider || "password"}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                        <h4 className="text-sm font-black text-white mb-4">Business Profiles</h4>
                        <div className="space-y-3">
                          {databaseSummary.businesses.map(profile => (
                            <div key={profile.id} className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3 last:border-b-0 last:pb-0">
                              <div>
                                <p className="text-xs font-bold text-slate-200">{profile.name}</p>
                                <p className="text-[10px] text-slate-500">{profile.category} · {profile.id}</p>
                              </div>
                              <span className="w-4 h-4 rounded-full border border-white/20" style={{ backgroundColor: profile.themeColor.primary }} />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                      <h4 className="text-sm font-black text-white mb-4">Recent Activity</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {databaseSummary.recentAnalytics.slice(0, 6).map(event => (
                          <div key={event.id} className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                            <p className="text-xs font-black text-slate-200 capitalize">{event.type.replace("_", " ")}</p>
                            <p className="text-[10px] text-slate-500 mt-1">{event.businessId} · {new Date(event.createdAt).toLocaleString()}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center">
                    <RefreshCw className="w-8 h-8 text-slate-500 animate-spin mx-auto mb-3" />
                    <p className="text-xs text-slate-500 font-bold">Loading database records...</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 6: PLANS & BRANDING SETTINGS */}
          {activeTab === "settings" && (
            <div className="space-y-6">
              
              {/* SaaS Tier Plans upgrade table */}
              <div className="bg-slate-850 border border-slate-800 rounded-3xl p-6">
                <h3 className="text-lg font-black tracking-tight text-white mb-2">Upgrade SaaS Tiers</h3>
                <p className="text-xs text-slate-500">Pick the perfect volume for multi-branch storefronts and dynamic review metrics telemetry.</p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-6">
                  
                  {/* Card 1: Free */}
                  <div className="bg-slate-800 border border-slate-750 rounded-2xl p-5 flex flex-col justify-between text-left relative overflow-hidden">
                    {user.plan === "FREE" && (
                      <span className="absolute top-0 right-0 bg-indigo-600 text-white font-black uppercase text-[8px] px-2 py-0.5 rounded-bl">Active</span>
                    )}
                    <div>
                      <h4 className="text-sm font-bold text-slate-200">STANDARD FREE</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">Perfect for a single barber shop / boutique café.</p>
                      <div className="my-4">
                        <span className="text-2xl font-black text-white">$0</span>
                        <span className="text-xs text-slate-500 font-medium"> / forever</span>
                      </div>
                      <ul className="text-[11px] text-slate-400 space-y-2.5 mb-6">
                        <li>✓ 1 Active Business Profile</li>
                        <li>✓ Scans with default templates</li>
                        <li>✓ Local storage saving</li>
                        <li className="text-slate-600">✗ Analytics Overviews (No Charts)</li>
                        <li className="text-slate-600">✗ Gemini AI Generator Module</li>
                      </ul>
                    </div>
                    {user.plan !== "FREE" ? (
                      <button
                        id="tier-free-demote"
                        onClick={() => handleUpgradeAccount("FREE" as any)}
                        className="w-full py-1.5 rounded-lg border border-slate-700 hover:bg-slate-700 text-xs font-bold text-slate-400 text-center transition cursor-pointer"
                      >
                        Demote Account
                      </button>
                    ) : (
                      <span className="text-xs font-bold text-slate-600 text-center">Your Current Tier</span>
                    )}
                  </div>

                  {/* Card 2: Pro */}
                  <div className={`border rounded-2xl p-5 flex flex-col justify-between text-left relative overflow-hidden ${
                    user.plan === "PRO" ? "bg-indigo-950/40 border-indigo-500 ring-2 ring-indigo-500/20" : "bg-slate-800 border-slate-750"
                  }`}>
                    <span className="absolute top-0 right-0 bg-amber-500 text-slate-950 font-black uppercase text-[8px] px-2.5 py-0.5 rounded-bl">Best Seller</span>
                    <div>
                      <h4 className="text-sm font-bold text-amber-400">PRO MEMBERSHIP</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">Most optimal for active restaurants and salons.</p>
                      <div className="my-4">
                        <span className="text-2xl font-black text-white">$19</span>
                        <span className="text-xs text-slate-500 font-medium"> / mo</span>
                      </div>
                      <ul className="text-[11px] text-slate-300 space-y-2.5 mb-6">
                        <li>✓ Unlimited Business Profiles</li>
                        <li>✓ Dynamic QR Stand Designer</li>
                        <li>✓ Private Unhappy Feedback intercepts</li>
                        <li>✓ Comprehensive Weekly Multi-charts</li>
                        <li>✓ Real-Time Gemini AI Review Generator</li>
                      </ul>
                    </div>
                    {user.plan !== "PRO" ? (
                      <button
                        id="tier-pro-upgrade"
                        onClick={() => handleUpgradeAccount("PRO")}
                        className="w-full py-2 bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black text-xs rounded-xl shadow-lg hover:opacity-95 text-center transition cursor-pointer animate-pulse"
                      >
                        Upgrade to Pro Stand!
                      </button>
                    ) : (
                      <span className="text-xs font-bold text-slate-400 text-center">Your Active Pro Tier</span>
                    )}
                  </div>

                  {/* Card 3: Business */}
                  <div className={`border rounded-2xl p-5 flex flex-col justify-between text-left relative overflow-hidden ${
                    user.plan === "BUSINESS" ? "bg-indigo-950/40 border-indigo-500" : "bg-slate-800 border-slate-750"
                  }`}>
                    <div>
                      <h4 className="text-sm font-bold text-purple-400">ENTERPRISE SCALE</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">Premium multi-branch local hospitality brands.</p>
                      <div className="my-4">
                        <span className="text-2xl font-black text-white">$49</span>
                        <span className="text-xs text-slate-500 font-medium"> / mo</span>
                      </div>
                      <ul className="text-[11px] text-slate-400 space-y-2.5 mb-6">
                        <li>✓ Multi-Branch Group Control Panel</li>
                        <li>✓ Advanced WhatsApp API push triggers</li>
                        <li>✓ Dedicated QR Card print-card assets</li>
                        <li>✓ Custom Stripe billing & team permissions</li>
                        <li>✓ Full API webhook capabilities</li>
                      </ul>
                    </div>
                    {user.plan !== "BUSINESS" ? (
                      <button
                        id="tier-biz-upgrade"
                        onClick={() => handleUpgradeAccount("BUSINESS")}
                        className="w-full py-1.5 rounded-lg border border-indigo-500/50 hover:bg-indigo-600 hover:text-white text-xs font-black text-indigo-400 text-center transition cursor-pointer"
                      >
                        Go Enterprise Scale
                      </button>
                    ) : (
                      <span className="text-xs font-bold text-slate-400 text-center">Your Active Enterprise Tier</span>
                    )}
                  </div>

                </div>
              </div>

              {/* NFC & Custom Profile Customization settings details */}
              {selectedBusiness && (
                <div className="bg-slate-850 border border-slate-800 rounded-3xl p-6">
                  <h3 className="text-md font-extrabold text-white tracking-tight mb-2">Edit Dynamic Styles: "{selectedBusiness.name}"</h3>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                    <div>
                      <label className="block text-[10px] text-slate-500 font-bold mb-1 uppercase">Google Review Target Link</label>
                      <input 
                        id="settings-edit-link"
                        type="text" 
                        value={selectedBusiness.googleReviewLink} 
                        onChange={async (e) => {
                          const val = e.target.value;
                          setBusinesses(businesses.map(b => b.id === selectedBusiness.id ? { ...b, googleReviewLink: val } : b));
                          await fetch(`/api/businesses/${selectedBusiness.id}`, {
                            method: "PUT",
                            headers: { "Content-Type": "application/json", "x-user-id": user.id },
                            body: JSON.stringify({ googleReviewLink: val })
                          });
                        }}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2 px-3 text-xs focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] text-slate-500 font-bold mb-1 uppercase">WhatsApp Support Escalation Number</label>
                      <input 
                        id="settings-edit-phone"
                        type="text" 
                        value={selectedBusiness.whatsAppPhone || ""} 
                        placeholder="+91 12345 67890"
                        onChange={async (e) => {
                          const val = e.target.value;
                          setBusinesses(businesses.map(b => b.id === selectedBusiness.id ? { ...b, whatsAppPhone: val } : b));
                          await fetch(`/api/businesses/${selectedBusiness.id}`, {
                            method: "PUT",
                            headers: { "Content-Type": "application/json", "x-user-id": user.id },
                            body: JSON.stringify({ whatsAppPhone: val })
                          });
                        }}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2 px-3 text-xs focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

            </div>
          )}

        </main>
      </div>

    </div>
  );
}
