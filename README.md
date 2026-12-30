# My Journal

Tabs: Journal, History, Reports (week / month / year / all), Habits.

## 1. Supabase (database)
1. Go to supabase.com and create a free project.
2. Open SQL Editor, paste everything from `supabase/schema.sql`, press Run.
3. Copy the Project URL and the anon / publishable key (Project Settings > API).
   Never use the secret / service_role key in this app.

## 2. Run on your laptop
1. Install Node.js (LTS version).
2. Copy `.env.example` to `.env.local` and paste your URL and key.
3. Run `npm install` and then `npm run dev`. Open the link it shows.

## 3. Put it online (to use on phone)
1. Upload this folder to a GitHub repository (private is fine).
2. On vercel.com, choose Add New > Project and import it.
3. Add the two environment variables from `.env.example`. Deploy.
4. In Supabase: Authentication > URL Configuration, set Site URL to your Vercel link.

## 4. First use
1. Open your link, enter email and password, press Create account.
2. Confirm from your email, then Sign in.
3. In Supabase Authentication settings, turn OFF "Allow new users to sign up",
   so that nobody else can make an account.
4. Install on phone:
   - Android (Chrome): open the link and tap "Install app", or menu > Add to Home screen.
   - iPhone (Safari): tap Share > Add to Home Screen.
