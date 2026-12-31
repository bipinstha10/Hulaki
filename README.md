# Hulaki

**One video, delivered everywhere.**

Hulaki (हुलाकी, "postal carrier" in Nepali) is a private web app for one person. Upload a video once, write the captions, and Hulaki sends it to YouTube, TikTok and Instagram through [Buffer](https://buffer.com). Save it as drafts to check and publish in Buffer, or add it to the Buffer queue.

## What it does

- Uploads MP4, MOV, M4V and WebM videos up to 1 GB
- Uses one caption for every channel, or a different one for each
- Sends only to the channels you choose, as drafts or queued posts, and shows each channel's status
- Keeps YouTube out of the queue for now, because Buffer has paused automatic YouTube posts on its Free plan
- Lets one channel fail without stopping the others, and retries only what failed
- Asks you to check Buffer first when a result is unclear, to avoid double posts
- Works on phones and computers

Not built yet: captions drafted by AI and a production setup.

## Built with

- **Server:** Node.js, TypeScript, Fastify, Zod
- **Database:** PostgreSQL with Drizzle
- **Web page:** React and Vite
- **Tests:** Vitest

## Getting started

You need:

- Node.js 22.12 or newer
- Docker with Docker Compose
- A Buffer account with your YouTube, TikTok and Instagram channels connected, an API key that is allowed to upload (`assets:write`), and your organization ID

1. Get the code and install the packages.

   ```bash
   git clone https://github.com/bipinstha10/Hulaki.git
   cd Hulaki
   npm install
   ```

2. Create your settings file and fill it in, using the table below.

   ```bash
   cp .env.example .env
   ```

3. Start the database.

   ```bash
   docker compose up -d --wait
   ```

4. Start the server. It creates the database tables by itself.

   ```bash
   npm run dev
   ```

5. In a second terminal, start the web page.

   ```bash
   npm run dev:web
   ```

6. Open <http://127.0.0.1:5173> and sign in with your `APP_USERNAME` and `APP_PASSWORD`.

> **Send drafts** creates real drafts in your Buffer account, also during development. **Add to queue** creates real posts that Buffer publishes at the next queue time.

## Settings

| Name | What to enter |
| --- | --- |
| `APP_USERNAME` | The name you sign in with |
| `APP_PASSWORD` | The password you sign in with, at least 12 characters |
| `PORT` | `3000`. The development web page expects this port. |
| `POSTGRES_PASSWORD` | A password for the database. Letters and numbers are safest, because it is also part of `DATABASE_URL`. |
| `DATABASE_URL` | `postgresql://hulaki:<POSTGRES_PASSWORD>@127.0.0.1:5432/hulaki` |
| `MEDIA_DIR` | The folder for uploaded videos, for example `./media` |
| `BUFFER_API_KEY` | Your Buffer API key |
| `BUFFER_ORG_ID` | Your Buffer organization ID |
| `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL` | Not used yet. Leave them empty. |

If a setting is missing or wrong, the server stops and names it. Never commit `.env`.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the server and restarts it after changes |
| `npm run dev:web` | Starts the web page |
| `npm run typecheck` | Checks the types of the server and the web page |
| `npm test` | Runs the tests |
| `npm run build:web` | Builds the web page into `dist/web` |

The tests use their own database, so they never touch your videos. Start it first:

```bash
docker compose -f compose.test.yaml up -d --wait
npm test
```

To try the page on your phone, run `npm run dev:web -- --host` and open the network address it prints. The phone must be on the same Wi-Fi. The connection isn't encrypted, so only do this on a network you trust.

## Project structure

```text
src/                Server
  handlers/         Web requests and replies
  services/         Business rules
  repositories/     Database, video files and Buffer
  interfaces/       What the services expect from the repositories
  models/           Shared types
  plugins/          Sign-in and cross-site checks
  constants/        Limits, messages and other fixed values
  db/               Tables and migrations
web/src/            Web page
  landing/          Landing page
  art/              Shared artwork
drizzle/            Generated database migrations
```

The server is built in layers: handlers call services, and services use repositories only through interfaces. That way Buffer or the database can be replaced without touching the business rules.
