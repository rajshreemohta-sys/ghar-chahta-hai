# ghar chahta hai

Helps Riya, Meera and Kavita find a flat in Pune that works for all three of them.
Each friend shares her preferences privately. The app then flags conflicts, sets aside
flats that break anyone's must-haves, and shows the tradeoffs for the rest. It never
picks the flat for them.

Live: https://ghar-chahta-hai.vercel.app

## Stack
Next.js (App Router) · TypeScript · Tailwind CSS v4 · Vercel. Supabase is coming next.

## Run locally
```bash
npm install
npm run dev
```

## Tests
```bash
npm test
```

## Where things live
- `src/config/people.ts`: the three friends (name, colour, avatar). Single source of truth.
- `src/config/theme.ts`: signature colour → Tailwind classes.
- `src/app/globals.css`: design tokens (colours, fonts, radii, shadows).
- `src/components/ui/`: reusable `Card`, `Button`, `Avatar`.
- `src/components/home/`: home screen sections.
- `src/config/geo.ts`: rough area locations and travel-time estimates (swap for real map data later).
- `src/lib/conflicts/analyze.ts`: the conflict check (pure function, tested in `analyze.test.ts`).

## Database
- `npm run db:migrate`: applies `supabase/migrations/*.sql` (needs `.env.local`, from `vercel env pull .env.local`).
- `npm run db:reset-pin -- <riya|meera|kavita> <4-digit PIN>`: sets a new PIN if someone forgets hers, and clears any wrong-try pause.
