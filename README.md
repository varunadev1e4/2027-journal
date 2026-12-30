# My Daybook

Journal, habits, to-dos, money, notes and books, with reports.

## Already using an older version?
Run `supabase/update-2.sql` once in the Supabase SQL Editor (also `books.sql` if you have not).
Then upload the new files to GitHub. Do not run `schema.sql` again.

## 1. Supabase (database)
1. Go to supabase.com and create a free project.
2. Open SQL Editor and run these files one by one: `schema.sql`, `books.sql`, `update-2.sql` (all in `supabase/`).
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
