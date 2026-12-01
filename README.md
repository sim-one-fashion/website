# SIM One Fashion

Website for SIM One Fashion, a men’s clothing and garment production business in Jos, Nigeria.

## Local development

Use Node.js 20.9 or later and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. The App Router lives in `src/app`, and `src/app/globals.css` loads Tailwind CSS.

## Checks

```sh
npm run lint
npm run build
```

The planned routes are `/shop` for the catalogue, `/blog` for news and articles, and `/admin` for staff. The starter home page runs without any environment variables.

## Journal and staff access

Staff sign in at `/admin`. A newly authorised staff member can request an activation link using the email supplied by the owner or project operator. Enable email confirmations in Supabase Auth before queuing any staff activation. Set the Auth site URL to the deployed application and add its `/admin` URL to the redirect allowlist. Test activation and password recovery against that host before handover.

Use **Journal categories** to organise posts. In **Articles**, create a draft, format and preview the body, then publish, schedule or archive it. Scheduling uses West Africa Time (UTC+1). Supabase makes scheduled posts visible at the chosen time. The same visibility rule protects new journal covers.

The public journal is available at `/blog`. Product, academy and business settings use the same staff sign-in.
