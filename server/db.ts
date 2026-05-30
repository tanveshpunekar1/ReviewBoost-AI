import fs from "fs";
import path from "path";

// File-based Database Persistence
const DB_FILE = path.join(process.cwd(), "db.json");

// Types and Interfaces
export interface User {
  id: string;
  email: string;
  password?: string;
  name: string;
  plan: "FREE" | "PRO" | "BUSINESS";
  authProvider?: "password" | "google";
  avatarUrl?: string;
  subscriptionId?: string;
  stripeStatus?: string;
}

export interface Business {
  id: string;
  ownerId: string;
  name: string;
  googleReviewLink: string;
  category: "restaurant" | "cafe" | "salon" | "gym" | "hotel" | "hospital" | "mobileshop" | "coaching" | "carwash" | "other";
  logoUrl?: string; // Base64 or standard asset
  themeColor: {
    primary: string; // Tailwind color e.g., 'indigo' or hex
    secondary: string;
    background: string;
  };
  welcomeMessage: string;
  enableNfc: boolean;
  enableWhatsApp: boolean;
  whatsAppPhone?: string;
}

export type TemplateStyle = "short" | "premium" | "genz" | "emotional" | "luxury" | "funny";
export type Language = "en" | "hi" | "mr";

export interface ReviewTemplate {
  id: string;
  businessId: string;
  text: string;
  style: TemplateStyle;
  language: Language;
  clicks: number;
}

export interface AnalyticsEvent {
  id: string;
  businessId: string;
  type: "scan" | "click" | "private_feedback";
  templateId?: string; // if type === 'click'
  platform?: "mobile" | "desktop" | "tablet"; // Simulated context
  createdAt: string; // ISO date
}

export interface PrivateFeedback {
  id: string;
  businessId: string;
  customerName: string;
  customerContact: string;
  rating: number; // 1-3 star (negative) feedback
  comments: string;
  createdAt: string;
  status: "pending" | "resolved";
}

export interface DatabaseSchema {
  users: User[];
  businesses: Business[];
  reviewTemplates: ReviewTemplate[];
  analytics: AnalyticsEvent[];
  feedbacks: PrivateFeedback[];
}

// Initial Data Seed
const initialDatabase: DatabaseSchema = {
  users: [
    {
      id: "us_demo_1",
      email: "owner@boost.ai",
      password: "password123", // Stored simply for review/demo purposes
      name: "Alex Mercer",
      authProvider: "password",
      plan: "PRO",
      subscriptionId: "sub_12345",
      stripeStatus: "active"
    },
    {
      id: "us_demo_free",
      email: "free@boost.ai",
      password: "password123",
      name: "Jane Smith",
      authProvider: "password",
      plan: "FREE",
      subscriptionId: undefined,
      stripeStatus: "none"
    }
  ],
  businesses: [
    {
      id: "biz_demo_1",
      ownerId: "us_demo_1",
      name: "The Velvet Spoon Bistro",
      googleReviewLink: "https://g.page/r/velvet_spoon_bistro/review",
      category: "restaurant",
      welcomeMessage: "Thank you for dining with us! Share your wonderful experience to help others find our cozy spot.",
      themeColor: {
        primary: "#d97706", // amber-600
        secondary: "#1e1b4b", // indigo-950
        background: "#fef3c7" // amber-50
      },
      logoUrl: "",
      enableNfc: true,
      enableWhatsApp: true,
      whatsAppPhone: "+15550199"
    },
    {
      id: "biz_demo_2",
      ownerId: "us_demo_1",
      name: "Peak Fitness Gym & Spa",
      googleReviewLink: "https://g.page/r/peak_fitness/review",
      category: "gym",
      welcomeMessage: "Crushed your workout? Let the community know how our equipment and personal trainers helped you today!",
      themeColor: {
        primary: "#dc2626", // red-600
        secondary: "#0f172a", // slate-900
        background: "#f1f5f9" // slate-100
      },
      logoUrl: "",
      enableNfc: false,
      enableWhatsApp: false
    }
  ],
  reviewTemplates: [
    // Restaurant Templates en
    {
      id: "temp_rs_1",
      businessId: "biz_demo_1",
      style: "premium",
      language: "en",
      text: "The Velvet Spoon Bistro exceeded expectations! The truffle pasta had perfect richness, and the cozy candlelight ambiance was incredible. Top-tier service!",
      clicks: 145
    },
    {
      id: "temp_rs_2",
      businessId: "biz_demo_1",
      style: "funny",
      language: "en",
      text: "Still thinking about that garlic butter bread... Honestly, is it legal for food to taste this good? Staff was super sweet and didn't judge my third helping.",
      clicks: 182
    },
    {
      id: "temp_rs_3",
      businessId: "biz_demo_1",
      style: "genz",
      language: "en",
      text: "Vibe check passed completely ✨ Velvet Spoon served absolute 10/10 flavor. Highly recommend the mocktails, they are actually so aesthetic! 🔥",
      clicks: 98
    },
    // Restaurant Templates hi, mr
    {
      id: "temp_rs_4",
      businessId: "biz_demo_1",
      style: "emotional",
      language: "hi",
      text: "द वेलवेट स्पून में खाना बहुत ही स्वादिष्ट था! यहाँ के स्टाफ का व्यवहार बहुत प्यारा है और खाना घर जैसा स्वाद देता है। अवश्य पधारें! ❤️",
      clicks: 65
    },
    {
      id: "temp_rs_5",
      businessId: "biz_demo_1",
      style: "short",
      language: "mr",
      text: "द वेलवेट स्पूनचे जेवण अत्यंत चविष्ट आणि उत्कृष्ट सेवा! वातावरण खूप सुंदर आहे. ५ स्टार! ⭐⭐⭐⭐⭐",
      clicks: 42
    },
    // Gym Templates
    {
      id: "temp_gym_1",
      businessId: "biz_demo_2",
      style: "luxury",
      language: "en",
      text: "World-class fitness facility! The premium spa amenities and spotless strength zones make Peak Fitness a daily luxury. Highly skilled wellness coaching.",
      clicks: 82
    },
    {
      id: "temp_gym_2",
      businessId: "biz_demo_2",
      style: "short",
      language: "en",
      text: "Amazing gym space! High-tech equipment, spotless showers, and incredibly supportive coaches. Best gym in town!",
      clicks: 120
    }
  ],
  analytics: [
    // Seeding dynamic range over the last 14 days
    ...Array.from({ length: 90 }).map((_, idx) => {
      const daysAgo = Math.floor(idx / 6);
      const hour = Math.floor(Math.random() * 12) + 9;
      const date = new Date();
      date.setDate(date.getDate() - daysAgo);
      date.setHours(hour, Math.floor(Math.random() * 60));
      return {
        id: `an_scan_${idx}`,
        businessId: "biz_demo_1",
        type: "scan" as const,
        platform: ["mobile", "mobile", "tablet", "desktop"][Math.floor(Math.random() * 4)] as any,
        createdAt: date.toISOString()
      };
    }),
    ...Array.from({ length: 65 }).map((_, idx) => {
      const daysAgo = Math.floor(idx / 4);
      const date = new Date();
      date.setDate(date.getDate() - daysAgo);
      const temps = ["temp_rs_1", "temp_rs_2", "temp_rs_3", "temp_rs_4"];
      return {
        id: `an_click_${idx}`,
        businessId: "biz_demo_1",
        type: "click" as const,
        templateId: temps[Math.floor(Math.random() * temps.length)],
        platform: ["mobile", "mobile", "tablet", "desktop"][Math.floor(Math.random() * 4)] as any,
        createdAt: date.toISOString()
      };
    }),
    ...Array.from({ length: 25 }).map((_, idx) => {
      const daysAgo = Math.floor(idx / 2);
      const date = new Date();
      date.setDate(date.getDate() - daysAgo);
      return {
        id: `an_gym_scan_${idx}`,
        businessId: "biz_demo_2",
        type: "scan" as const,
        platform: ["mobile", "mobile"][Math.floor(Math.random() * 2)] as any,
        createdAt: date.toISOString()
      };
    })
  ],
  feedbacks: [
    {
      id: "fb_1",
      businessId: "biz_demo_1",
      customerName: "Rohan Sharma",
      customerContact: "+91 98765 43210",
      rating: 2,
      comments: "The food was delicious, but table service took more than 30 minutes. Hope you guys fix the speed!",
      createdAt: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
      status: "pending"
    },
    {
      id: "fb_2",
      businessId: "biz_demo_1",
      customerName: "Sneha Patil",
      customerContact: "sneha.p@gmail.com",
      rating: 1,
      comments: "The air conditioning in the back corner was completely broken. It was too hot to enjoy our meal.",
      createdAt: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString(),
      status: "resolved"
    }
  ]
};

// Database class helper to access/sync
export class Database {
  private static data: DatabaseSchema | null = null;

  static load(): DatabaseSchema {
    if (this.data) return this.data;

    try {
      if (fs.existsSync(DB_FILE)) {
        const fileContent = fs.readFileSync(DB_FILE, "utf-8");
        this.data = JSON.parse(fileContent);
      } else {
        this.data = initialDatabase;
        this.save();
      }
    } catch (e) {
      console.error("Failed to load local DB, falling back to static", e);
      this.data = initialDatabase;
    }

    return this.data!;
  }

  static save(): void {
    if (!this.data) return;
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), "utf-8");
    } catch (e) {
      console.error("Failed to save database state to file", e);
    }
  }

  // Auth Operations
  static findUserByEmail(email: string): User | undefined {
    const db = this.load();
    return db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  static createUser(user: Omit<User, "id" | "plan">): User {
    const db = this.load();
    const newUser: User = {
      ...user,
      id: `us_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      authProvider: user.authProvider || "password",
      plan: "FREE"
    };
    db.users.push(newUser);
    this.save();
    return newUser;
  }

  static findOrCreateSupabaseUser(profile: { email: string; name: string; avatarUrl?: string }): User {
    const db = this.load();
    const existing = db.users.find(u => u.email.toLowerCase() === profile.email.toLowerCase());
    if (existing) {
      existing.name = profile.name || existing.name;
      existing.authProvider = "google";
      existing.avatarUrl = profile.avatarUrl || existing.avatarUrl;
      this.save();
      return existing;
    }

    const newUser: User = {
      id: `us_supabase_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      email: profile.email,
      name: profile.name,
      authProvider: "google",
      avatarUrl: profile.avatarUrl,
      plan: "FREE",
      stripeStatus: "none"
    };
    db.users.push(newUser);
    this.save();
    return newUser;
  }

  static getSummary() {
    const db = this.load();
    return {
      counts: {
        users: db.users.length,
        businesses: db.businesses.length,
        reviewTemplates: db.reviewTemplates.length,
        analytics: db.analytics.length,
        feedbacks: db.feedbacks.length
      },
      users: db.users.map(({ password, ...user }) => user),
      businesses: db.businesses,
      recentAnalytics: [...db.analytics].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 12),
      recentFeedbacks: [...db.feedbacks].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8)
    };
  }

  static updateUserPlan(userId: string, plan: "FREE" | "PRO" | "BUSINESS", subscriptionId?: string, status?: string): User | null {
    const db = this.load();
    const userIndex = db.users.findIndex(u => u.id === userId);
    if (userIndex === -1) return null;
    db.users[userIndex].plan = plan;
    db.users[userIndex].subscriptionId = subscriptionId;
    db.users[userIndex].stripeStatus = status;
    this.save();
    return db.users[userIndex];
  }

  // Business Operations
  static getBusinesses(ownerId: string): Business[] {
    const db = this.load();
    return db.businesses.filter(b => b.ownerId === ownerId);
  }

  static getBusiness(id: string): Business | undefined {
    const db = this.load();
    return db.businesses.find(b => b.id === id);
  }

  static createBusiness(business: Omit<Business, "id" | "enableNfc">): Business {
    const db = this.load();
    const newBiz: Business = {
      ...business,
      id: `biz_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      enableNfc: true
    };
    db.businesses.push(newBiz);
    this.save();
    return newBiz;
  }

  static updateBusiness(id: string, updates: Partial<Omit<Business, "id" | "ownerId">>): Business | null {
    const db = this.load();
    const index = db.businesses.findIndex(b => b.id === id);
    if (index === -1) return null;
    db.businesses[index] = { ...db.businesses[index], ...updates };
    this.save();
    return db.businesses[index];
  }

  static deleteBusiness(id: string): boolean {
    const db = this.load();
    const initialLen = db.businesses.length;
    db.businesses = db.businesses.filter(b => b.id !== id);
    // clean cascades
    db.reviewTemplates = db.reviewTemplates.filter(t => t.businessId !== id);
    db.feedbacks = db.feedbacks.filter(f => f.businessId !== id);
    db.analytics = db.analytics.filter(a => a.businessId !== id);
    this.save();
    return db.businesses.length < initialLen;
  }

  // Template Operations
  static getTemplates(businessId: string): ReviewTemplate[] {
    const db = this.load();
    return db.reviewTemplates.filter(t => t.businessId === businessId);
  }

  static createTemplate(template: Omit<ReviewTemplate, "id" | "clicks">): ReviewTemplate {
    const db = this.load();
    const newTemplate: ReviewTemplate = {
      ...template,
      id: `temp_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      clicks: 0
    };
    db.reviewTemplates.push(newTemplate);
    this.save();
    return newTemplate;
  }

  static updateTemplate(id: string, text: string, style?: TemplateStyle, language?: Language): ReviewTemplate | null {
    const db = this.load();
    const index = db.reviewTemplates.findIndex(t => t.id === id);
    if (index === -1) return null;
    db.reviewTemplates[index].text = text;
    if (style) db.reviewTemplates[index].style = style;
    if (language) db.reviewTemplates[index].language = language;
    this.save();
    return db.reviewTemplates[index];
  }

  static recordTemplateClick(id: string): void {
    const db = this.load();
    const template = db.reviewTemplates.find(t => t.id === id);
    if (template) {
      template.clicks += 1;
      this.save();
    }
  }

  static deleteTemplate(id: string): boolean {
    const db = this.load();
    const initialLen = db.reviewTemplates.length;
    db.reviewTemplates = db.reviewTemplates.filter(t => t.id !== id);
    this.save();
    return db.reviewTemplates.length < initialLen;
  }

  // Analytics Operations
  static recordAnalyticsEvent(businessId: string, type: "scan" | "click" | "private_feedback", templateId?: string, platform?: "mobile" | "desktop" | "tablet"): void {
    const db = this.load();
    const newEvent: AnalyticsEvent = {
      id: `ev_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      businessId,
      type,
      templateId,
      platform: platform || "mobile",
      createdAt: new Date().toISOString()
    };
    db.analytics.push(newEvent);
    this.save();
  }

  static getAnalytics(businessId: string): AnalyticsEvent[] {
    const db = this.load();
    return db.analytics.filter(a => a.businessId === businessId);
  }

  // Private Feedbacks Operations
  static getFeedbacks(businessId: string): PrivateFeedback[] {
    const db = this.load();
    return db.feedbacks.filter(f => f.businessId === businessId);
  }

  static createFeedback(feedback: Omit<PrivateFeedback, "id" | "createdAt" | "status">): PrivateFeedback {
    const db = this.load();
    const newFb: PrivateFeedback = {
      ...feedback,
      id: `fb_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      createdAt: new Date().toISOString(),
      status: "pending"
    };
    db.feedbacks.push(newFb);
    this.save();
    return newFb;
  }

  static resolveFeedback(id: string): boolean {
    const db = this.load();
    const fb = db.feedbacks.find(f => f.id === id);
    if (fb) {
      fb.status = "resolved";
      this.save();
      return true;
    }
    return false;
  }
}
