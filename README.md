# Remix: ReviewBoost AI 🚀

Increase your local business Google reviews instantly with smart dynamic QR codes, interactive landing pages, and AI-powered multi-lingual templates.

---

## 🎨 Visual Preview & Design Philosophy
ReviewBoost AI is a modern SaaS designed with extreme polish. It features a minimal, high-contrast aesthetics theme with micro-interactions, responsive charts, and glassmorphic card elements built for offline local businesses (restaurants, boutique cafes, spas, gyms, medical clinics, carwashes).

---

## 🏗️ Technical Architecture
ReviewBoost AI is a **full-stack (Server + Client) Node.js and React** application. Key aspects of the implementation include:

1. **Frontend**: React 18+ with Vite, styling via Tailwind Utility Classes, and responsive SVG/PNG QR card builders.
2. **Backend**: Express.js server providing secure REST endpoints.
3. **Database Layer**: Clean file-persistent JSON seeder mimicking a robust relational Postgres structure.
4. **AI Generation Core**: Server-side Gemini AI models (`gemini-3.5-flash`) powered by the `@google/genai` TypeScript SDK.
5. **Secure Keys**: The Gemini API key remains 100% hidden server-side, securing client operations.

---

## 🗄️ Database Schemas (Model Structures)

### 1. `Users`
Tracks business merchant account roles, login credentials, and premium Stripe memberships.
```typescript
interface User {
  id: string; // Primkey
  email: string;
  password?: string;
  name: string;
  plan: "FREE" | "PRO" | "BUSINESS";
  subscriptionId?: string;
  stripeStatus?: string;
}
```

### 2. `Businesses`
Primary shop details, visual color codes, customized welcome instructions, and WhatsApp support configurations.
```typescript
interface Business {
  id: string; 
  ownerId: string; // Foreign key
  name: string;
  googleReviewLink: string;
  category: "restaurant" | "cafe" | "salon" | "gym" | "hotel" | "hospital" | "mobileshop" | "coaching" | "carwash" | "other";
  logoUrl?: string;
  themeColor: { primary: string; secondary: string; background: string };
  welcomeMessage: string;
  enableNfc: boolean;
  enableWhatsApp: boolean;
  whatsAppPhone?: string;
}
```

### 3. `ReviewTemplates`
A list of pre-written reviews grouped by styling profiles and locale languages.
```typescript
interface ReviewTemplate {
  id: string;
  businessId: string; // Foreign key
  text: string;
  style: "short" | "premium" | "genz" | "emotional" | "luxury" | "funny";
  language: "en" | "hi" | "mr";
  clicks: number;
}
```

### 4. `Analytics`
Logs active scanner counts, copied review templates, and device configurations.
```typescript
interface AnalyticsEvent {
  id: string;
  businessId: string;
  type: "scan" | "click" | "private_feedback";
  templateId?: string;
  platform?: "mobile" | "desktop" | "tablet";
  createdAt: string; // ISO String
}
```

### 5. `PrivateFeedbacks` (Complaint Trap)
Secures customer inputs when rating selected as 1, 2, or 3 stars, shielding companies from negative public Google reviews.
```typescript
interface PrivateFeedback {
  id: string;
  businessId: string;
  customerName: string;
  customerContact: string;
  rating: number; // 1-3 star
  comments: string;
  createdAt: string;
  status: "pending" | "resolved";
}
```

---

## 📡 Complete REST APIs Documentation

| HTTP Method | Route | Description | Authentication |
|---|---|---|---|
| **POST** | `/api/auth/register` | Sign up new merchants | Public |
| **POST** | `/api/auth/login` | Secure sign-in matching credentials | Public |
| **GET** | `/api/auth/session` | Validate session state via headers | Merchant Owner |
| **POST** | `/api/stripe/subscribe` | Mock payment plan transitions | Merchant Owner |
| **GET** | `/api/businesses` | Fetch list of storefront profiles | Merchant Owner |
| **POST** | `/api/businesses` | Create new shop (FREE tier limits to 1) | Merchant Owner |
| **PUT** | `/api/businesses/:id` | Update logo, theme, or links | Merchant Owner |
| **DELETE** | `/api/businesses/:id` | Cascades deletion of all sub-profiles | Merchant Owner |
| **GET** | `/api/businesses/public/:id` | Fetch public stand info for QR scanning | Public |
| **POST** | `/api/templates` | Add review templates manually | Merchant Owner |
| **DELETE** | `/api/templates/:id` | Remove reviews from dynamic carousel | Merchant Owner |
| **GET** | `/api/businesses/:id/qr` | Generate vector SVG + Base64 PNG printable codes | Public / Owner |
| **POST** | `/api/analytics/scan` | Logs QR stand scans (captures platform) | Public |
| **POST** | `/api/analytics/click` | Logs copied templates (increments clicks) | Public |
| **GET** | `/api/analytics/:businessId` | Fetch list of events mapped to graphs | Merchant Owner |
| **POST** | `/api/feedback` | Saves private negative feedbacks | Public |
| **GET** | `/api/feedbacks/business/:id`| Lists negative customer complaints | Merchant Owner |
| **POST** | `/api/feedbacks/:id/resolve` | Mark complaints as resolved | Merchant Owner |
| **POST** | `/api/ai/generate` | Calls Gemini AI to craft positive copies | Merchant Owner |

---

## 🚀 Step-by-Step Local Setup

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Configure Environment Variables**:
   Create a `.env` file referencing `.env.example`:
   ```bash
   GEMINI_API_KEY="YOUR_ACTUAL_GEMINI_API_KEY"
   APP_URL="http://localhost:3000"
   ```

3. **Launch in Dev Mode**:
   ```bash
   npm run dev
   ```
   Open your browser to `http://localhost:3000` to preview.

4. **Simulate Scanning QR Codes**:
   Check how the customer sees your stand:
   `http://localhost:3000/?reviewStand=biz_demo_1`
   - Select 4-5 stars to preview **confetti copies**!
   - Select 1-3 stars to preview **private complaints loop**.
