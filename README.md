# My Daybook

Journal, habits, to-dos, money, notes, books, movies and food, with reports.

## 1. Supabase (database)
1. Create a free project at supabase.com (skip if you have one).
2. Open SQL Editor, paste everything from `supabase/setup.sql`, press Run.
   This one file is all you need. It is safe to run again.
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

## 4. First use
1. In Supabase: Authentication > Users > Add user > Create new user.
   Enter your email and password, keep "Auto Confirm User" ticked, and create.
2. In Supabase Authentication settings, turn OFF "Allow new users to sign up".
3. Open your link and sign in.
4. Install on phone:
   - Android (Chrome): open the link and tap "Install app", or menu > Add to Home screen.
   - iPhone (Safari): tap Share > Add to Home Screen.
