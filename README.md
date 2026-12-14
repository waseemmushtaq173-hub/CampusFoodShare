# CampusFoodShare: A Web Platform to Reduce Food Waste by Connecting Surplus Food Donors with NGOs

**Department of Computer Science and Engineering**  
**Domain:** Web Development (Full-Stack) | Social Impact (SDG 2, 11 and 12)  
**Team Members:**  
- **Waseem Mushtaq Mir** (`1BG25CS184`)  
- **Harsha S** (`11BN26CS401`)  
**Project Guide:** AT Sangeeta, Assistant Professor  

---

## Project structure: frontend, application logic and backend

The project has three layers. The **Backend console** (`/system.html`) shows all three working live, so it can be demonstrated in front of an examiner.

| Layer | What it is | Where |
|---|---|---|
| **1. Frontend** | What people see: the public website (`/`), the platform web app (`/app/`) and the backend console (`/system.html`). Plain HTML, CSS and JavaScript, no build step. | `frontend/` |
| **2. Application logic (backend)** | Node.js + Express REST API. Holds the rules: the **matching engine**, ranking (Haversine distance + min-heap), roles and permissions, PIN handover, validation, spam protection, live updates. | `backend/server.js`, `backend/src/` |
| **3. Data** | A JSON-file database (collections: users, organizations, listings, requests, messages). Created and seeded on first run. | `backend/data/db.json` |

```
CampusFoodShare/
â”œâ”€â”€ frontend/
â”‚   â”œâ”€â”€ index.html, site.css, site.js     Public website: donate with NO account, "where can I donate this?", ashram directory, tracker, FAQ, contact
â”‚   â”œâ”€â”€ system.html                       Backend console: architecture, live database counts, matching tester, API list, live request log
â”‚   â””â”€â”€ app/                              Platform web app: donor / NGO / volunteer / admin dashboards, live map, GPS, claim, PIN, requirements
â”œâ”€â”€ backend/
â”‚   â”œâ”€â”€ server.js                         REST API (about 47 endpoints) and static hosting of the frontend
â”‚   â”œâ”€â”€ src/utils/matcher.js              Matching engine
│   ├── src/tracking/delivery.js          Delivery tracking: receiver, vehicle, distance rules, notifications
│   ├── src/tracking/routes.js            Delivery tracking: live endpoints, live map for everyone, GPS path, map helpers
â”‚   â”œâ”€â”€ src/models, src/storage, src/utils, src/seed
â”‚   â”œâ”€â”€ data/db.json                      Database file
â”‚   â””â”€â”€ test/api.test.js                  31 automated API tests (npm test)
â””â”€â”€ package.json, render.yaml, .env.example
```

### "I have 50 kg of food. Where can I donate it?"
Organisations (ashrams, old-age homes, orphanages, shelters, community kitchens, hostels) keep their **requirements** up to date: how much food they need today, daily capacity, which food they accept (Veg / Non-Veg / Vegan / Bakery), opening hours, whether they can send a volunteer, and where they are. NGO users edit this on the **Our Requirements** page.

When a donor enters an amount and a food type, `GET /api/match` ranks every organisation:

`score = 40% how much of the food it can take + 25% closeness (Haversine) + 20% how much it still needs today + 15% open now`

Organisations that do not accept that food (for example a vegetarian-only ashram for non-veg food) are excluded with the reason shown. If no single place can take everything, the engine suggests a **split** (for example "97 kg to A, 172 kg to B"). A donor can then **direct** the donation to a chosen ashram: it is reserved for that organisation for 30 minutes, after which any NGO can claim it. Capacity is reduced as food is claimed or directed during the day, so the numbers stay honest.

### What a brand-new visitor can do (no account, no prior knowledge)
1. Open the website, read **"What would you like to do?"** (donate / need food / NGO or volunteer) and the FAQ.
2. **Donate food without signing up:** fill the short form. The backend creates a real listing for nearby NGOs and volunteers and returns a private tracking link.
3. **Track the donation:** see when an NGO claims it, who is coming, and the 4-digit handover PIN to give the volunteer. Withdraw it any time before it is claimed.
4. **Need food?** Find free food nearby with directions, or ask for help and call a helpline.
5. **Contact the team:** messages go to the admin's inbox in the platform.

**Admin approval.** New donor, NGO and volunteer sign-ups start as *Waiting for approval*: they can look around but cannot post, claim or deliver. The admin sees them first in Users & Roles and clicks Approve or Reject. Demo accounts are already approved.

**Signed-in donors can post from the website too.** If a donor is signed in to the platform, the website's donate form shows "Posting as <name>", posts under that account (so it also appears in their dashboard), and shows it in the public "Available food nearby" list instantly. "Post as a guest instead" keeps the no-account flow.

### Main API endpoints
| Area | Endpoints |
|---|---|
| Public (no login) | `GET /api/match`, `GET /api/organizations`, `GET /api/system/status`, `GET /api/system/logs`, `GET /api/listings`, `GET /api/impact`, `GET /api/directory`, `POST /api/public/donations`, `GET /api/public/donations/:id?token=`, `POST /api/public/donations/:id/withdraw`, `POST /api/public/contact`, `POST /api/requests`, `GET /api/requests/:id` |
| Auth | `POST /api/auth/signup`, `signin`, `signout`, `forgot`, `reset`, `password`, `GET /api/auth/me` |
| Donor / NGO / Volunteer | `GET/PUT /api/organization` (NGO requirements), `POST /api/listings`, `/:id/claim`, `/:id/release`, `/:id/collect`, `/:id/feedback`, `GET /api/dashboard`, `/api/locations`, `POST /api/location` |
| Admin | `GET /api/admin/users`, `PATCH /api/admin/users/:id`, `GET/PATCH /api/admin/messages`, `POST /api/admin/start-fresh`, `POST /api/reset-demo` |
| Live | `GET /api/stream` (server-sent events) |

---

## 1. Project Overview & Problem Statement
Colleges, hostels, canteens, and campus events often throw away good cooked food while people nearby go hungry. There is no quick, simple way to notify NGOs and volunteers that surplus food is available and must be collected within a few hours before it spoils.

**CampusFoodShare** connects campus food donors with nearby NGOs and volunteers in real time, ranking available surplus food using the **Haversine distance formula** and a **Binary Min-Heap Priority Queue** for soonest-expiring listings, tracking claims until collection, enforcing a donor food-safety checklist, and visualizing social/environmental impact aligned with **UN SDGs 2, 11, and 12**.

---

## 2. Key Features Mapped to Synopsis Objectives
1. **Donor Surplus Posting (Objective 1):** Donors post surplus food with dietary type (`Veg`, `Non-Veg`, `Vegan`, `Bakery`), meal quantity, GPS pickup coordinates, and a "use before" expiry window.
2. **Nearest & Soonest-Expiring Ranking (Objective 2):** Combines the **Haversine Formula** (`src/utils/haversine.js`) and a **Min-Heap Priority Queue** (`src/utils/priorityQueue.js`) to rank listings for NGOs and volunteers.
3. **NGO Claim & Pickup Lifecycle Tracking (Objective 3):** Full state machine (`posted` â†’ `claimed` â†’ `collected` â†’ `expired`) with volunteer attribution and timestamps.
4. **Automatic Expiry Cleanup & Food-Safety Checklist (Objective 4):** Expired listings are automatically swept on every query, and donors must verify a 4-point food-safety checklist before publishing.
5. **SDG 2, 11 & 12 Impact Dashboard (Objective 5):** Real-time dashboard tracking total meals saved, kilograms of food rescued, and COâ‚‚e emissions prevented.

### Extensions beyond the five objectives (working today)
- **Role-based accounts and dashboards** (donor, NGO, volunteer, admin) with server-enforced permissions, scrypt-hashed passwords, token sessions and sign-in lockout.
- **Live map, live GPS and real-time updates** (server-sent events), including a volunteer-tracking marker on claimed pickups.
- **Handover PIN** verification at collection, and quality ratings afterwards.
- **Find food and ask for help:** people can find free food nearby without signing in, or ask for food and follow the request until a named helper accepts it. NGOs and volunteers see the queue and accept or complete requests.
- **Tap-only donating**, English / Hindi / Kannada, read-aloud, helpline directory.
- **Insights, leaderboards, admin console and audit log.**

### On hold (visible in the app, clearly marked "Soon")
Recurring surplus schedules, route planner, SMS / WhatsApp alerts, reports and certificates, photo-based freshness analysis, email delivery of reset codes, multi-campus network.

### Access
## Security: who can do what

- New donor, NGO and volunteer accounts cannot post, claim or see anyone's phone number until the admin approves them.
- Food donated without an account is hidden until the admin approves it (admin Overview, "Waiting for your approval"). `REVIEW_GUEST_DONATIONS=off` turns this off.
- Set `ADMIN_PASSWORD` in the server's settings (Render: Environment) and in your local `.env`. The sample admin password then stops working.
- Reset codes are never shown on screen (`SHOW_RESET_CODE=1` is for tests only).
- The other demo accounts have public passwords. Change them before real use.

Sign-in sessions are stored hashed in the database (30 days), so people stay signed in across restarts. Forgotten passwords are recovered with a one-time 6-digit code (shown on screen only with `SHOW_RESET_CODE=1`, written to the server log otherwise; email delivery is on hold). Signed-in users can change their password in Settings. Requests nobody answers expire after 3 hours.

### Demo data
Sample data is labelled in the app, and admins can click **Start empty** to clear it. Set `DEMO_MODE=off` to stop the app from regenerating demo listings when they expire.

The app seeds a believable dataset: five Bengaluru areas, a week of history, 5 donors, 3 NGOs, 3 volunteers, open food requests and demo helplines (numbers are placeholders). Primary demo accounts: `admin@campusfoodshare.org` (password from `ADMIN_PASSWORD`), `donor@campusfoodshare.org / donor123`, `ngo@campusfoodshare.org / ngo123`, `volunteer@campusfoodshare.org / vol123`. Other seeded users follow the same pattern (`<role>123`). Choose your role when signing in; the server rejects a role that does not match the account.

**Tests:** `npm test` boots the real server on a throwaway database and checks auth, RBAC, the PIN lifecycle, tracking privacy, admin controls, the help-request lifecycle and the live event stream.

---

## 3. Quick Start Instructions (VS Code / Local)

```bash
# 1. Unzip the project and open the folder in VS Code
cd CampusFoodShare

# 2. Install dependencies
npm install

# 3. (Optional) Re-seed dummy campus data
npm run seed

# 4. Start the Express + Frontend server
npm start
```

Open **`http://localhost:3000`** for the public website and **`http://localhost:3000/app/`** for the platform.

---

## 4. Deploying on Render
1. Push this repository to GitHub.
2. In Render, click **New + â†’ Blueprint** (or **Web Service**).
3. Connect the repository; Render automatically reads `render.yaml` (`Build Command: npm install`, `Start Command: npm start`).

**Send food to a specific ashram.** On the website or the platform's Detailed Form a donor can pick a listed ashram or enter the details of one that is not listed (name, phone, address). The ashram is notified in the app automatically (an unlisted one is passed to the admin to phone). The donor also says how it will reach them: a volunteer, self-delivery, or an arranged vehicle with number and driver. Open /demo.html to see the website and the backend console side by side.

## Deploy: backend and frontend as two links (Render)
`render.yaml` creates two services:
- **campusfoodshare-api** (Node web service): the API, live-update stream and database.
- **campusfoodshare-web** (static site): the plain HTML/CSS/JS in `frontend/`. Its build writes `frontend/config.js` so the pages call the API address in the `API_URL` setting (default `https://campusfoodshare-api.onrender.com`; change it if Render gives your API a different address).

Locally nothing changes: `npm start` serves everything from one port. All screens share one palette in `frontend/theme.css`. On the free plan the API sleeps when idle (the website shows a "connecting" notice) and its JSON database resets on restart; add a Persistent Disk and set `DB_FILE_PATH` to keep data.

## Delivery tracking (like a food-order app)
When a donor sends food to a specific ashram with their own vehicle (or brings it), the backend measures the distance (listed ashrams use their stored location; an ashram typed in by hand is found on the map by its address). `/track.html` shows the pickup, the ashram, the real road route (OSRM), the distance and time left, and a moving vehicle: either the driver's live phone location or an estimate along the route. Big buttons: **Vehicle has left**, **Food delivered**, **We received the food** (ashram), plus one-tap call buttons. Guests open it with their private tracking link; donors, the receiving ashram and admins open it signed in. Endpoints: `GET /api/delivery/:id`, `POST /api/delivery/:id/stage`, `POST /api/delivery/:id/location`.

### Testing on a real phone
Browsers only allow GPS on **https** pages (or `localhost`). Opening `http://<your-pc-ip>:3000` on a phone will load the pages but the phone will refuse location access. Use the Render links (https) instead, or an https tunnel. Address search and road routes go through the backend (`/api/geo/search`, `/api/geo/route`), which caches answers; if the free map services are unreachable the form lets the donor tap the ashram on the map, and routes fall back to a straight-line estimate.

### Live view for everyone waiting
Once a courier taps **Vehicle has left**, the delivery appears in **Food on the way right now** on the website, and anyone can open a read-only live map (`/api/live`, `/api/live/:id`: position, route and progress only, no phone numbers or driver details). The donor can send the courier a link (**Send tracking link to the driver**); the courier's phone then shares the live GPS position.

### Seeing delivery data in VS Code
- `backend/data/deliveries.json` is rewritten by the backend every time a delivery changes (donor, receiver, coordinates, vehicle, status and the recorded path). It only reflects the machine the backend runs on.
- `npm run sample:delivery` (with `npm start` running in another terminal) creates one complete sample delivery locally so the file fills up.
- `npm run pull:deliveries` copies the live Render deliveries (full records, via the admin account) into `backend/data/deliveries.json`.

### Records: who donated, who signed up, who delivered
- The backend keeps a permanent register with record numbers (DON-0001, USR-0001, REQ-0001) in `backend/data/records.json`. Withdrawn donations stay listed, and demo refreshes or resets do not erase it.
- The admin sees it in the platform under **Records & Certificates** (search, download for Excel, print a donor certificate). It holds personal details, so only the admin account can read it and it is never committed to git.
- Code: `backend/src/records/`. `npm run pull:deliveries` also copies the live site's records to `backend/data/records-live.json`.
- On Render's free plan the server's files are reset on every restart or deploy; keeping records there permanently needs a paid persistent disk (set `DB_FILE_PATH` to it).

### Before a demo
Run `npm run demo:prepare` a few minutes before showing the project. It wakes the live site and adds clearly labelled sample activity (a claimed donation and a delivery on the way), then prints the links. Use `BASE_URL=http://localhost:3000` for your own computer.

### Seeing the live site's data in VS Code
The live site on Render stores its data on Render's server, which is a different computer from yours, so those files are not in your VS Code folder. Two ways to bring them over:
- `npm run start:mirror` starts the project on your PC **and** copies the live data into `backend/data/records.json` and `deliveries.json` every 15 seconds. Donations made on the website appear in VS Code within seconds.
- `npm run pull:deliveries` copies it once.

### Why donations disappear on Render's free plan, and the fix
Render's free server sleeps after about 15 minutes without visitors, and its files are wiped each time it wakes up, restarts or redeploys. Two protections are built in:
1. **Stays awake in the daytime.** On Render the backend pings itself every 10 minutes between 08:00 and 22:00 India time (`KEEP_AWAKE_HOURS`, or `KEEP_AWAKE=off`). That uses about 420 of the free 750 instance hours a month for this service.
2. **Saves to an outside database.** Create a free Redis database at upstash.com, copy its *REST URL* and *REST token*, and add them in Render under *Environment* as `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`, then redeploy. From then on every save is copied there and loaded again at start-up, so donations, sign-ups and records survive sleeps, restarts and deploys. Code: `backend/src/storage/remote.js`, `backend/boot.js`.

### Checking everything at once
`npm run check:live` tests the live site: pages, API, all four sign-ins, map helpers, record privacy and whether data is protected. `npm run check:live -- --write` also pushes one donation through donate, claim, stored record and clean-up. The backend console (`/system.html`) shows a green "Data is protected" box once the outside database is connected.

**Update:** on your own computer a plain `npm start` now does this too. While it runs, every donation made on the live website appears in `backend/data/records.json` within about 5 seconds, and the terminal prints a line for each new one. `MIRROR=off` turns it off.

## Requesting a particular food

A person in need taps **Request this food** on any listing (no account needed) and gives a name, phone number and address. The donor sees an alert at the bottom of the screen (signed in, or on the same phone or laptop they donated from), chooses how to send it (on foot, bike, auto, car or van), and both can follow the delivery on the map. The person's name, phone and address are never shown publicly. Code: `backend/src/requests/foodRequests.js`, `frontend/foodrequest.js`.

## Watching live data in VS Code

Open the project folder in VS Code and allow automatic tasks when it asks (or run `npm run watch:data`). Every 5 seconds `backend/data/live-data.md` (readable tables; press Ctrl+Shift+V) and `backend/data/records.json` are updated from the live website. These files are never uploaded to GitHub.

**Which file is which (on your own PC):** `records.json`, `deliveries.json` and `live-data.md` in `backend/data/` are copies of the live website. `db.json`, `local-records.json` and `local-deliveries.json` hold only what was entered on this computer's own server.

**Requests Dashboard** (`/requests.html`): one page for donors (accept or decline and follow the delivery), people who need food (ask and follow), NGOs and volunteers (answer requests and calls for help). Each person only sees what they are allowed to.
