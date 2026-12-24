# DETOXX

Digital self-control software for adults. They block websites and limit apps with Apple Screen Time on their own iPhone, iPad or Mac, then let DETOXX hold the passcode until a date they choose. Next.js on Vercel, with every rule enforced inside a Supabase Postgres database.

The repository, Supabase project, Vercel project and Stripe lookup keys keep their original name, `timelyscreen`, because renaming them adds risk and changes nothing for customers.

| Document | What it covers |
| --- | --- |
| [PROJECT_STATUS.md](PROJECT_STATUS.md) | Where things stand, and what is needed next. Start here. |
| [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) | What is built, live and tested |
| [FEATURE_PARITY.md](FEATURE_PARITY.md) | Each reference feature, our version of it, and the evidence that it works |
| [PRODUCT_REQUIREMENTS.md](PRODUCT_REQUIREMENTS.md) | Who it is for, what it promises and what it refuses to promise |
| [USER_FLOWS.md](USER_FLOWS.md) | Screens, states and recovery paths |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Trust boundaries, data, and how the passcode is made and kept |
| [TEST_PLAN.md](TEST_PLAN.md) | Automated tests and the checks that need real Apple hardware |
| [OPERATIONS.md](OPERATIONS.md) | Launch setup, support and emergencies |
| [LAUNCH.md](LAUNCH.md) | What is left before customers can join, in order |
| [IPHONE_TEST.md](IPHONE_TEST.md) | The checks only a person with a spare iPhone can do |
| [META_AD_READINESS.md](META_AD_READINESS.md) | Meta's advertising rules, tracking risks, and what to do before paying for ads |
| [SOCIAL_AND_AD_DRAFTS.md](SOCIAL_AND_AD_DRAFTS.md) | Unpublished page texts, posts and ads |
| [RESEARCH.md](RESEARCH.md) | Sources |

## Run it locally

Needs Node 22 or later and Docker.

```bash
npm ci
```
```bash
npx supabase start
```
```bash
npm run test:unit && npm run test:db
```
```bash
npm run test:e2e
```

The browser tests build the app and run it on port 3100 with local settings from `playwright.config.ts`. `npm run dev` uses the production database unless you set the variables in `.env.example`.
