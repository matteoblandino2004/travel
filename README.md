# Wayfarer

A travel diary on a 3D globe, shared with friends. "Wayfarer" is a working name: change it before you publish (see step 1).

- **Globe home:** spin and pinch a globe. Countries you've visited glow orange, planned trips show in teal, and flights and trains are drawn as arcs. Tap a country to open it.
- **Country page:** photos from you and your friends, plus ranked lists of the things you did and the places you ate, scored 1–10.
- **Cities:** went to several cities in one country? "Your cities" on the home screen has a page for each city, with that city's photos (yours and friends') and its top-rated spots. Photos added there are tagged with the city, and the country page can filter its photos by city.
- **Journeys** (Flighty-style): log a flight or train by number and route. You get distance, duration, the arc on the globe, and totals such as kilometers flown and trips around the Earth. Past trips also mark the country as visited.
- **Plan:** future trips with a to-do list for each destination.
- **For You:** a 10-question taste quiz. Its answers and your ratings rank destinations, things to do and places to eat. Each plan gets "Friends loved here" picks and AI-written "Picked for you" suggestions.
- **Year in review:** a story-style slideshow of your year's photos and your friends' photos, with stats.
- **Friends:** add friends by username. Only accepted friends can see your content. You can report photos, block users, and delete your account inside the app.

Without a backend, the app runs in **demo mode**: data stays on the phone and comes with sample trips and two sample friends. Add Supabase keys and it becomes a real multi-user app.

## Try it now

```bash
npm install
npx expo start          # press i for the iOS simulator, or scan the QR code with Expo Go
```

## Launch on the App Store in 72 hours

**Start Apple Developer enrollment first.** Approval is the step you can't speed up.

| When | What |
|---|---|
| Hour 0 | Enroll at [developer.apple.com/programs](https://developer.apple.com/programs/) ($99/year). Individual accounts are often approved within 48 hours. Organizations need a D-U-N-S number and usually take longer. |
| Hours 0–6 | Steps 1–5 below: rename, backend, keys, legal pages, reviewer account |
| Once Apple approves | Step 6: build and send to TestFlight, then test on your phone |
| Same day | Steps 7–8: App Store listing, then submit for review |
| Then | App Review. Often 1–2 days, but not guaranteed. |

All of this works without a Mac: EAS builds and signs the app in the cloud.

### 1. Name and IDs

In `app.json`, set `name`, `slug` and `scheme`. Set `ios.bundleIdentifier` (and `android.package`) to something you own, such as `com.yourname.yourapp`. Then search the code for "Wayfarer" and replace it: the sign-in screen, the photo permission text in `app.json`, `supabase/templates/recovery.html` and `docs/`. App names must be unique on the App Store, so check that yours is free in App Store Connect early.

To redraw the icon with a new look, replace `assets/images/icon.png` (1024×1024, no transparency) and `splash-icon.png`.

### 2. Backend (Supabase)

The **Travel** Supabase project (`weqrcblytxvmddyrjqrq`) is already set up: tables, row-level security, private photo storage and the three edge functions are deployed. What's left is in the dashboard:

1. **Edge Functions → Secrets:** add `ANTHROPIC_API_KEY` (from [console.anthropic.com](https://console.anthropic.com)). Without it, "Picked for you" shows the built-in picks instead of AI suggestions.
2. **Password-reset email.** "Confirm email" is already off and the minimum password length is 8. What's left:
   - **Authentication → Emails → SMTP Settings:** turn on custom SMTP with your email provider's details (Resend with your own domain, or a dedicated Gmail address with an app password). Supabase's built-in sender only delivers 2 emails an hour, to your own team, so without this reset codes won't reach users.
   - **Then Emails → Templates → Reset Password:** paste the contents of `supabase/templates/recovery.html`. Free projects can only edit templates once custom SMTP is on. The app resets passwords with the code in that email (`{{ .Token }}`, 8 digits on this project).
   - **Authentication → Rate Limits:** custom SMTP starts at 30 emails an hour. Raise it if you expect more.

To change the backend later from your computer:

```bash
npx supabase login
npx supabase link --project-ref weqrcblytxvmddyrjqrq   # asks for the database password
npx supabase db push                                   # applies new files in supabase/migrations
npx supabase functions deploy recommend flight-lookup delete-account
```

Optional secrets:

| Secret | What it does |
|---|---|
| `RECS_DAILY_LIMIT` | Maximum AI recommendation requests per user per 24 hours. Default 20. |
| `AERODATABOX_KEY` | Optional. A RapidAPI key for AeroDataBox, which adds that day's departure and arrival times to a flight lookup. Without it, lookups still fill in the airline and route from adsbdb.com's free route database. |

### 3. Point the app at the backend

The Travel project's URL and publishable key are already in `eas.json` (for cloud builds) and `.env.example`. To run the app against the real backend on your computer instead of demo mode, run `cp .env.example .env.local`.

The privacy policy and terms URLs from step 4 still need saving in EAS. Run these once (repeat with `--environment preview` if you use preview builds):

```bash
npx eas-cli@latest login
npx eas-cli@latest init                       # creates the EAS project and adds its ID to app.json
npx eas-cli@latest env:create --environment production --visibility plaintext --name EXPO_PUBLIC_PRIVACY_URL --value https://.../privacy
npx eas-cli@latest env:create --environment production --visibility plaintext --name EXPO_PUBLIC_TERMS_URL --value https://.../terms
```

The publishable key is meant to ship inside the app. Row-level security protects the data. **Never** put the service role key, the database password or the Anthropic key in the app, in `EXPO_PUBLIC_*` variables, or in this repository.

### 4. Privacy policy and terms

Fill in the `[BRACKETS]` in `docs/privacy.md` and `docs/terms.md`, then publish them anywhere public: GitHub Pages, Notion, or your website. Use those URLs in step 3 and in App Store Connect. These are templates, not legal advice.

### 5. App Review demo account

App Review needs an account that already has content and a friend. Run this on your computer, with the `service_role` key from Supabase → Project Settings → API Keys (keep that key private):

```bash
SUPABASE_URL=https://weqrcblytxvmddyrjqrq.supabase.co SUPABASE_SERVICE_ROLE_KEY=... \
  node scripts/seed-reviewer.mjs review@yourdomain.com 'a-strong-password'
```

This creates the account with sample trips, ratings, flights, a plan and photos, plus a friend `ana.demo` whose photos and ratings it can see. You can re-run it safely.

### 6. Build and send to TestFlight

```bash
npx eas-cli@latest build -p ios --profile production   # EAS creates the certificates and profiles; sign in with your Apple ID when asked
npx eas-cli@latest submit -p ios --latest              # uploads to App Store Connect (creates the app record if needed)
```

When the build finishes processing (about 10–30 minutes), install it from TestFlight on your iPhone. Test it with a fresh account and with the reviewer account.

### 7. App Store Connect listing

- **Screenshots:** 6.9-inch iPhone (1320 × 2868). Good screens: the globe, a country with photos, journeys, For You, the recap.
- **Category:** Travel. Add a **Privacy Policy URL** and a **Support URL**.
- **Age rating:** answer "yes" to user-generated content.
- **App Privacy:** declare Contact Info → Email Address, User Content → Photos and Other User Content, and Identifiers → User ID. All are linked to the user and used for App Functionality, with no tracking.
- **App Review information:** the demo account from step 5. In the notes, explain:
  - Friends are added by username in the Me tab, and the demo account already has one.
  - Photos can be reported, and users blocked, from the photo viewer (tap a photo, then "Report or block").
  - Accounts are deleted in Me → Delete my account.
  - Recommendations come from an AI model.

### 8. Submit for review

Common rejection reasons this app already handles:

- **1.2 (user-generated content):** users accept the terms at sign-up, and photos can be reported and users blocked.
- **5.1.1(v):** accounts can be deleted inside the app.
- **2.1:** the demo account has content.

If review finds a problem, fix it, run `build` and `submit` again, and reply in App Store Connect.

## Costs

| Item | Cost |
|---|---|
| Apple Developer Program | $99/year |
| Supabase | The free tier covers launch, but free projects pause after a week without activity. Pro ($25/month) avoids that and adds backups. |
| Claude | Only used when someone taps "✨ Picked for you". Each request costs a few cents (Claude Opus 5.5 at low effort, about 12 suggestions). The daily cap per user limits your worst case. |

## How recommendations are scored

Your taste comes from the quiz plus your ratings. For each category (hiking, street food, museums…):

```
preference = (3 · quiz score + Σ (rating − 1) / 9) / (3 + number of ratings)
match %    = 100 · (0.70 · preference + 0.15 · budget fit + 0.15 · friend score)
```

The quiz counts as 3 ratings' worth, so your real ratings take over as you add them.

- **Budget fit** is 1 at your budget and drops by a third for each price level away from it.
- **Friend score** is your friends' best rating for that place, or neutral if no friend rated it.
- **Destinations** are ranked by the average of their top three category matches.

Code: `src/lib/taste.ts`.

"Picked for you" sends your taste profile and top-rated places, but not your email, username or photos, to the `recommend` function, which asks Claude for real places at the destination. If the service fails or the daily limit is reached, the app shows built-in picks instead. Refusals fall back to another model on the server (`fallbacks: "default"`).

## Project layout

```
src/app/            screens (Expo Router): tabs, country/[code], journey/[id], plan/[id], quiz, recap, sign-in…
src/components/     Globe (d3-geo + react-native-svg), PhotoGrid, Recommendations, UI kit
src/lib/            data layer (repo.ts: Supabase or on-device demo), taste formula, geo helpers
src/data/           bundled world shapes, countries, cities, airports (generated)
supabase/           database migrations, edge functions (recommend, flight-lookup, delete-account), email template
scripts/            build-data.mjs (regenerates src/data), seed-reviewer.mjs
docs/               privacy policy and terms templates
```

## Development

```bash
npx tsc --noEmit                    # typecheck
npx expo lint                       # lint
npx supabase start                  # local backend in Docker; put its URL and anon key in .env.local
npx supabase functions serve        # run the edge functions locally
```

Bundled data sources: map shapes from Natural Earth (via world-atlas), cities from GeoNames (CC BY 4.0, credited in the app), airports from OurAirports (public domain), and country names from countries-list.
