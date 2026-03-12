# Local Setup Guide (Windows)

This guide walks you through running the QR Code Generator locally on Windows **without** any Lovable or shared cloud dependencies.

---

## Prerequisites

- **Node.js** (v18+) — [Download](https://nodejs.org/)
- **Git** — [Download](https://git-scm.com/download/win)
- **Supabase CLI** (optional, for local DB) — [Install Guide](https://supabase.com/docs/guides/cli/getting-started)

---

## 1. Clone the Repository

```powershell
git clone <YOUR_GIT_URL>
cd <YOUR_PROJECT_NAME>
```

## 2. Install Dependencies

```powershell
npm install
```

## 3. Set Up Your Own Supabase Project

Since the app uses Supabase for live tracking, QR storage, and authentication, you need your own project:

### Option A: Supabase Cloud (Free Tier)

1. Go to [supabase.com](https://supabase.com) and create a new project.
2. In the SQL Editor, run the following to create required tables:

```sql
-- Profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- User Roles
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL DEFAULT 'user',
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- Security definer function for role checks
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', ''));
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Payments table (for future Razorpay integration)
CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  razorpay_order_id TEXT NOT NULL,
  razorpay_payment_id TEXT,
  amount INTEGER NOT NULL DEFAULT 2500,
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'created',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own payments" ON public.payments FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own payments" ON public.payments FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own payments" ON public.payments FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- QR Codes table
CREATE TABLE public.qr_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  google_maps_link TEXT NOT NULL,
  filename TEXT NOT NULL,
  storage_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.qr_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can insert QR codes" ON public.qr_codes FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can view QR codes" ON public.qr_codes FOR SELECT USING (true);

-- Tracking Sessions table
CREATE TABLE public.tracking_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_name TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.tracking_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can create tracking sessions" ON public.tracking_sessions FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update tracking sessions" ON public.tracking_sessions FOR UPDATE USING (true);
CREATE POLICY "Anyone can view tracking sessions" ON public.tracking_sessions FOR SELECT USING (true);

-- Storage bucket for QR images
INSERT INTO storage.buckets (id, name, public) VALUES ('qr-images', 'qr-images', true);
CREATE POLICY "Allow all on qr-images" ON storage.objects FOR ALL USING (bucket_id = 'qr-images') WITH CHECK (bucket_id = 'qr-images');
```

3. Copy your **Project URL** and **anon key** from Settings → API.

### Option B: Local Supabase (Docker)

```powershell
# Requires Docker Desktop for Windows
npx supabase init
npx supabase start
```

This will output a local URL and anon key.

## 4. Configure Environment Variables

Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL="https://YOUR_PROJECT_ID.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="your-anon-key-here"
VITE_SUPABASE_PROJECT_ID="YOUR_PROJECT_ID"
```

Replace the values with your own Supabase project credentials.

## 5. Configure Authentication

### Email/Password Auth
Email/password authentication works out of the box. Auto-confirm is enabled so users can sign in immediately after signup.

### Google OAuth Setup
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project → Enable **Google Identity** APIs
3. Create **OAuth 2.0 Client ID** (Web application)
4. Add `http://localhost:5173` to Authorized JavaScript origins
5. Add your Supabase callback URL to Authorized redirect URIs: `https://YOUR_PROJECT_ID.supabase.co/auth/v1/callback`
6. In Supabase Dashboard → Authentication → Providers → Google, enter your Client ID and Secret

### Setting Up Admin User
1. Start the app and sign up with `Sridhar@admin.com` / `Admin123`
2. In Supabase SQL Editor, run:
```sql
UPDATE public.user_roles
SET role = 'admin'
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'Sridhar@admin.com');
```
3. The admin user can generate QR codes for free (no payment required)

## 6. Start the Development Server

```powershell
npm run dev
```

The app will be available at `http://localhost:5173`.

---

## Features

### Authentication
- **Email/Password**: Standard signup and login
- **Google OAuth**: One-click sign in with Google
- **Admin Role**: Admin users (like Sridhar@admin.com) get free QR generation
- **Regular Users**: Will need to pay ₹25 per QR code (Razorpay integration - coming soon)

### QR Code Generation
- Static QR codes with GPS coordinates
- Batch generation from spreadsheets
- Live tracking QR codes
- Custom colors, dot styles, and frame styles
- Logo overlay support

### Sharing
- Download QR codes as PNG
- Share via WhatsApp, Facebook, Instagram
- Native device sharing (Web Share API)

### Storage
| Mode | Description |
|------|-------------|
| **Cloud** | Saves QR codes to your Supabase storage bucket |
| **Google Drive** | Saves QR codes to your personal Google Drive (requires OAuth Client ID) |

### Razorpay Payment Integration (Coming Soon)
- Non-admin users pay ₹25 per QR code generation
- Supports all Razorpay payment methods (UPI, cards, net banking)
- After successful payment, users are redirected to view/download their QR code

---

## Build for Production

```powershell
npm run build
```

Output will be in the `dist/` folder. Deploy to any static hosting (Netlify, Vercel, GitHub Pages, etc.).

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `VITE_SUPABASE_URL` errors | Ensure `.env` file exists with correct values |
| Geolocation denied | Allow location access in browser settings |
| QR not saving | Check Supabase storage bucket policies |
| Google Drive upload fails | Verify OAuth Client ID and allowed origins |
| Google Sign-in not working | Check Google OAuth credentials and callback URLs |
| Admin badge not showing | Run the SQL to update user role to 'admin' |
| Payment page not loading | Razorpay integration pending - admin users can generate for free |
