export interface User {
  id: string;
  email: string;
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
  logoUrl?: string;
  themeColor: {
    primary: string;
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
  templateId?: string;
  platform?: "mobile" | "desktop" | "tablet";
  createdAt: string;
}

export interface PrivateFeedback {
  id: string;
  businessId: string;
  customerName: string;
  customerContact: string;
  rating: number; // 1 to 3
  comments: string;
  createdAt: string;
  status: "pending" | "resolved";
}
