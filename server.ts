import "dotenv/config";
import express from "express";
import path from "path";
import QRCode from "qrcode";
import { createServer as createViteServer } from "vite";
import { Database, User } from "./server/db";
import { generateReviewsAI } from "./server/gemini";
import { getSupabaseAuthUser, isSupabaseConfigured, supabaseAdmin } from "./server/supabase";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // JSON Body Parser
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ extended: true, limit: "10mb" }));

  // Middleware: Simple simulated session via headers
  // For easy prototype, we accept "x-user-id" to simulate authenticating
  const getAuthenticatedUser = (req: express.Request): User | null => {
    const userId = req.headers["x-user-id"] || req.query.userId;
    if (!userId || typeof userId !== "string") return null;
    const db = Database.load();
    return db.users.find(u => u.id === userId) || null;
  };

  const getSupabaseDatabaseSummary = async () => {
    if (!supabaseAdmin || !isSupabaseConfigured) return null;

    const [
      profiles,
      businesses,
      templatesCount,
      analyticsCount,
      feedbacksCount,
      recentAnalytics,
      recentFeedbacks
    ] = await Promise.all([
      supabaseAdmin.from("profiles").select("*"),
      supabaseAdmin.from("businesses").select("*"),
      supabaseAdmin.from("review_templates").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("analytics_events").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("private_feedbacks").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("analytics_events").select("*").order("created_at", { ascending: false }).limit(12),
      supabaseAdmin.from("private_feedbacks").select("*").order("created_at", { ascending: false }).limit(8)
    ]);

    if (profiles.error || businesses.error) return null;

    const users = (profiles.data || []).map(profile => ({
      id: profile.id,
      email: profile.email,
      name: profile.name,
      plan: profile.plan,
      authProvider: profile.auth_provider,
      avatarUrl: profile.avatar_url,
      subscriptionId: profile.subscription_id,
      stripeStatus: profile.stripe_status
    }));

    const mappedBusinesses = (businesses.data || []).map(biz => ({
      id: biz.id,
      ownerId: biz.owner_id,
      name: biz.name,
      googleReviewLink: biz.google_review_link,
      category: biz.category,
      logoUrl: biz.logo_url,
      themeColor: biz.theme_color,
      welcomeMessage: biz.welcome_message,
      enableNfc: biz.enable_nfc,
      enableWhatsApp: biz.enable_whatsapp,
      whatsAppPhone: biz.whatsapp_phone
    }));

    return {
      source: "supabase",
      counts: {
        users: users.length,
        businesses: mappedBusinesses.length,
        reviewTemplates: templatesCount.count || 0,
        analytics: analyticsCount.count || 0,
        feedbacks: feedbacksCount.count || 0
      },
      users,
      businesses: mappedBusinesses,
      recentAnalytics: (recentAnalytics.data || []).map(event => ({
        id: event.id,
        businessId: event.business_id,
        type: event.type,
        templateId: event.template_id,
        platform: event.platform,
        createdAt: event.created_at
      })),
      recentFeedbacks: (recentFeedbacks.data || []).map(feedback => ({
        id: feedback.id,
        businessId: feedback.business_id,
        customerName: feedback.customer_name,
        customerContact: feedback.customer_contact,
        rating: feedback.rating,
        comments: feedback.comments,
        createdAt: feedback.created_at,
        status: feedback.status
      }))
    };
  };

  // ==========================================
  // AUTHENTICATION API
  // ==========================================

  app.post("/api/auth/register", (req, res) => {
    try {
      const { email, password, name } = req.body;
      if (!email || !password || !name) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const existing = Database.findUserByEmail(email);
      if (existing) {
        return res.status(400).json({ error: "Email already registered" });
      }

      const user = Database.createUser({ email, password, name });
      res.json({ success: true, user });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/auth/login", (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ error: "Missing email or password" });
      }

      const user = Database.findUserByEmail(email);
      if (!user || user.password !== password) {
        return res.status(401).json({ error: "Invalid email or password" });
      }

      res.json({ success: true, user });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/auth/supabase", async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : "";
      if (!token) {
        return res.status(401).json({ error: "Missing Supabase access token" });
      }

      const supabaseUser = await getSupabaseAuthUser(token);
      if (!supabaseUser?.email) {
        return res.status(401).json({ error: "Supabase session is invalid or expired" });
      }

      const user = Database.findOrCreateSupabaseUser({
        email: supabaseUser.email,
        name: supabaseUser.user_metadata?.full_name || supabaseUser.user_metadata?.name || supabaseUser.email,
        avatarUrl: supabaseUser.user_metadata?.avatar_url || supabaseUser.user_metadata?.picture
      });

      if (supabaseAdmin) {
        await supabaseAdmin.from("profiles").upsert({
          id: user.id,
          email: user.email,
          name: user.name,
          plan: user.plan,
          auth_provider: "supabase",
          avatar_url: user.avatarUrl || null,
          subscription_id: user.subscriptionId || null,
          stripe_status: user.stripeStatus || "none"
        });
      }
      res.json({ success: true, user });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/auth/session", (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    res.json({ success: true, user });
  });

  app.get("/api/database/summary", async (req, res) => {
    try {
      const user = getAuthenticatedUser(req);
      if (!user) return res.status(401).json({ error: "Authentication required" });

      const supabaseSummary = await getSupabaseDatabaseSummary();
      res.json({ success: true, summary: supabaseSummary || { source: "local", ...Database.getSummary() } });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ==========================================
  // PLAN & SUBSCRIPTION BILLING API (Mock Stripe)
  // ==========================================

  app.post("/api/stripe/subscribe", (req, res) => {
    try {
      const user = getAuthenticatedUser(req);
      if (!user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const { plan } = req.body;
      if (!plan || !["FREE", "PRO", "BUSINESS"].includes(plan)) {
        return res.status(400).json({ error: "Invalid plan specified" });
      }

      const subId = plan === "FREE" ? undefined : `sub_mock_${Date.now()}`;
      const status = plan === "FREE" ? "none" : "active";

      const updatedUser = Database.updateUserPlan(user.id, plan, subId, status);
      res.json({ success: true, user: updatedUser });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ==========================================
  // BUSINESS MANAGEMENT API (CRUD)
  // ==========================================

  app.get("/api/businesses", (req, res) => {
    try {
      const user = getAuthenticatedUser(req);
      if (!user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const lists = Database.getBusinesses(user.id);
      res.json({ success: true, businesses: lists });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/businesses", async (req, res) => {
    try {
      const user = getAuthenticatedUser(req);
      if (!user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      // Check tier limitations
      const currentBusinesses = Database.getBusinesses(user.id);
      if (user.plan === "FREE" && currentBusinesses.length >= 1) {
        return res.status(403).json({
          error: "SaaS Plan Limit Exceeded",
          limitReached: true,
          message: "Free accounts are limited to 1 active business profile. Please upgrade to Pro for unlimited profiles."
        });
      }

      const { name, googleReviewLink, category, logoUrl, themeColor, welcomeMessage, enableWhatsApp, whatsAppPhone } = req.body;
      if (!name || !googleReviewLink || !category) {
        return res.status(400).json({ error: "Missing required business parameters" });
      }

      const newBiz = Database.createBusiness({
        ownerId: user.id,
        name,
        googleReviewLink,
        category,
        logoUrl: logoUrl || "",
        themeColor: themeColor || {
          primary: "#6366f1",
          secondary: "#1e1b4b",
          background: "#faf5ff"
        },
        welcomeMessage: welcomeMessage || "Thank you for supporting us! Tap a template below to copy it, then write us a super review on Google.",
        enableWhatsApp: !!enableWhatsApp,
        whatsAppPhone: whatsAppPhone || ""
      });

      // Automatically generate 3 default reviews for this category if none exist
      const fallbacks = await generateReviewsAI(name, category, 3);
      for (const item of fallbacks) {
        Database.createTemplate({
          businessId: newBiz.id,
          text: item.text,
          style: item.style,
          language: item.language
        });
      }

      res.json({ success: true, business: newBiz });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.put("/api/businesses/:id", (req, res) => {
    try {
      const user = getAuthenticatedUser(req);
      if (!user) return res.status(401).json({ error: "Authentication required" });

      const { id } = req.params;
      const existing = Database.getBusiness(id);
      if (!existing || existing.ownerId !== user.id) {
        return res.status(404).json({ error: "Business not found or access denied" });
      }

      const updated = Database.updateBusiness(id, req.body);
      res.json({ success: true, business: updated });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/businesses/:id", (req, res) => {
    try {
      const user = getAuthenticatedUser(req);
      if (!user) return res.status(401).json({ error: "Authentication required" });

      const { id } = req.params;
      const existing = Database.getBusiness(id);
      if (!existing || existing.ownerId !== user.id) {
        return res.status(404).json({ error: "Business not found" });
      }

      Database.deleteBusiness(id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Fetch Public Profile details (No Auth required for Scanners!)
  app.get("/api/businesses/public/:id", (req, res) => {
    try {
      const { id } = req.params;
      const biz = Database.getBusiness(id);
      if (!biz) {
        return res.status(404).json({ error: "Specified company review stand not found." });
      }

      const templates = Database.getTemplates(id);
      res.json({
        success: true,
        business: {
          id: biz.id,
          name: biz.name,
          category: biz.category,
          logoUrl: biz.logoUrl,
          themeColor: biz.themeColor,
          welcomeMessage: biz.welcomeMessage,
          googleReviewLink: biz.googleReviewLink,
          enableWhatsApp: biz.enableWhatsApp,
          whatsAppPhone: biz.whatsAppPhone
        },
        templates
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ==========================================
  // REVIEW TEMPLATES MANAGEMENT
  // ==========================================

  app.get("/api/templates/:businessId", (req, res) => {
    try {
      const { businessId } = req.params;
      const list = Database.getTemplates(businessId);
      res.json({ success: true, templates: list });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/templates", (req, res) => {
    try {
      const user = getAuthenticatedUser(req);
      if (!user) return res.status(401).json({ error: "Authentication required" });

      const { businessId, text, style, language } = req.body;
      if (!businessId || !text) {
        return res.status(400).json({ error: "Missing businessId or review template text" });
      }

      // Check ownership
      const biz = Database.getBusiness(businessId);
      if (!biz || biz.ownerId !== user.id) {
        return res.status(403).json({ error: "Unauthorized access" });
      }

      const newTemplate = Database.createTemplate({
        businessId,
        text,
        style: style || "short",
        language: language || "en"
      });
      res.json({ success: true, template: newTemplate });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.put("/api/templates/:id", (req, res) => {
    try {
      const user = getAuthenticatedUser(req);
      if (!user) return res.status(401).json({ error: "Authentication required" });

      const { id } = req.params;
      const { text, style, language } = req.body;

      const updated = Database.updateTemplate(id, text, style, language);
      if (!updated) return res.status(404).json({ error: "Template not found" });

      res.json({ success: true, template: updated });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/templates/:id", (req, res) => {
    try {
      const user = getAuthenticatedUser(req);
      if (!user) return res.status(401).json({ error: "Authentication required" });

      const { id } = req.params;
      Database.deleteTemplate(id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ==========================================
  // DYNAMIC QR CODE & CARD GENERATOR
  // ==========================================

  app.get("/api/businesses/:id/qr", async (req, res) => {
    try {
      const { id } = req.params;
      const biz = Database.getBusiness(id);
      if (!biz) return res.status(404).json({ error: "Business not found" });

      // Generate landing page URL using injected APP_URL or current host
      const serverUrl = process.env.APP_URL || `${req.protocol}://${req.get("host")}`;
      const landingPageUrl = `${serverUrl}/?reviewStand=${id}`;

      // Options for high quality printable output
      const svgString = await QRCode.toString(landingPageUrl, {
        type: "svg",
        color: {
          dark: biz.themeColor.primary || "#312e81",
          light: "#ffffff"
        },
        margin: 1
      });

      const pngDataUrl = await QRCode.toDataURL(landingPageUrl, {
        color: {
          dark: biz.themeColor.primary || "#312e81",
          light: "#ffffff"
        },
        margin: 1,
        width: 600
      });

      res.json({
        success: true,
        targetUrl: landingPageUrl,
        svgString,
        pngDataUrl
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ==========================================
  // ANALYTICS & INTERACTION TRACKING
  // ==========================================

  app.post("/api/analytics/scan", (req, res) => {
    try {
      const { businessId, platform } = req.body;
      if (!businessId) return res.status(400).json({ error: "Missing businessId" });

      Database.recordAnalyticsEvent(businessId, "scan", undefined, platform);
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/analytics/click", (req, res) => {
    try {
      const { businessId, templateId, platform } = req.body;
      if (!businessId || !templateId) {
        return res.status(400).json({ error: "Missing businessId or templateId" });
      }

      // Record event and increment click on template
      Database.recordAnalyticsEvent(businessId, "click", templateId, platform);
      Database.recordTemplateClick(templateId);
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/analytics/:businessId", (req, res) => {
    try {
      const user = getAuthenticatedUser(req);
      if (!user) return res.status(401).json({ error: "Authentication required" });

      const { businessId } = req.params;
      const biz = Database.getBusiness(businessId);
      if (!biz || biz.ownerId !== user.id) {
        return res.status(403).json({ error: "Access denied" });
      }

      const events = Database.getAnalytics(businessId);
      res.json({ success: true, events });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ==========================================
  // PRIVATE CUSTOMER FEEDBACK API (Anti-Negative Review System)
  // ==========================================

  app.post("/api/feedback", (req, res) => {
    try {
      const { businessId, customerName, customerContact, rating, comments } = req.body;
      if (!businessId || rating === undefined) {
        return res.status(400).json({ error: "Missing businessId or rating score" });
      }

      const fb = Database.createFeedback({
        businessId,
        customerName: customerName || "Anonymous Patron",
        customerContact: customerContact || "N/A",
        rating: Number(rating),
        comments: comments || ""
      });

      // Record event too
      Database.recordAnalyticsEvent(businessId, "private_feedback");
      res.json({ success: true, feedback: fb });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/feedbacks/business/:businessId", (req, res) => {
    try {
      const user = getAuthenticatedUser(req);
      if (!user) return res.status(401).json({ error: "Authentication required" });

      const { businessId } = req.params;
      const biz = Database.getBusiness(businessId);
      if (!biz || biz.ownerId !== user.id) {
        return res.status(403).json({ error: "Access denied" });
      }

      const list = Database.getFeedbacks(businessId);
      res.json({ success: true, feedbacks: list });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/feedbacks/:id/resolve", (req, res) => {
    try {
      const user = getAuthenticatedUser(req);
      if (!user) return res.status(401).json({ error: "Authentication required" });

      const { id } = req.params;
      const success = Database.resolveFeedback(id);
      res.json({ success });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ==========================================
  // AI REVIEW GENERATOR (GEMINI DRIVER)
  // ==========================================

  app.post("/api/ai/generate", async (req, res) => {
    try {
      const user = getAuthenticatedUser(req);
      if (!user) return res.status(401).json({ error: "Authentication required" });

      const { businessName, category, count } = req.body;
      if (!businessName || !category) {
        return res.status(400).json({ error: "Missing businessName or business category" });
      }

      // Pro limiting
      if (user.plan === "FREE") {
        return res.status(403).json({
          error: "SaaS Plan Limitation",
          message: "AI Generation is an exclusive Pro Feature. Please upgrade your business plan!"
        });
      }

      const reviews = await generateReviewsAI(businessName, category, Number(count) || 3);
      res.json({ success: true, reviews });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ==========================================
  // VITE SETUP & ASSET DELIVERY
  // ==========================================

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`ReviewBoost AI listening on port ${PORT}`);
  });
}

startServer().catch(err => {
  console.error("Critical server bootstrap failure:", err);
});
