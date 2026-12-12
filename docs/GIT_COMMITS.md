# Git and GitHub guide: many small commits

Your instructor wants many small commits with clear messages. Run these commands from the **project folder** (the one that contains `client`, `server`, `database`, `docs`). Run them in order. Each block is one commit.

First time only:
```
git init
git branch -M main
```

```
git add .gitignore
git commit -m "chore: add .gitignore (node_modules, .env, uploads)"

git add docs/ERD.md
git commit -m "docs: add business rules and final ERD"

git add database/schema.sql
git commit -m "feat(db): add MySQL schema and starting data for Brgy. Cotcot"

git add server/package.json server/.env.example server/.gitignore server/src/config server/src/utils
git commit -m "feat(server): set up Express project, database connection, helpers"

git add server/src/services/passwords.js server/src/middleware server/src/routes/auth.js
git commit -m "feat(server): add login, password hashing, permission checks"

git add server/src/services/boundary.js server/src/services/routing.js server/src/routes/barangay.js
git commit -m "feat(server): add barangay boundary and road routing"

git add server/src/services/incidents.js server/src/routes/incidents.js
git commit -m "feat(server): add incident CRUD and status steps"

git add server/src/services/simulation.js server/src/routes/responders.js
git commit -m "feat(server): simulate responders along road routes"

git add server/src/routes/shelters.js server/src/routes/hazardZones.js
git commit -m "feat(server): add evacuation center and hazard zone CRUD"

git add server/src/routes/alerts.js server/src/routes/contacts.js
git commit -m "feat(server): add alerts, broadcasts, and emergency contacts"

git add server/src/routes/users.js server/src/routes/permissions.js
git commit -m "feat(server): add user management and permission table"

git add server/src/app.js server/src/index.js
git commit -m "feat(server): wire routes and start the server"

git add client/package.json client/vite.config.js client/index.html client/.gitignore client/.env.example
git commit -m "chore(client): set up React with Vite"

git add client/src/api client/src/config client/src/hooks client/src/utils
git commit -m "feat(client): add API client, constants, hooks, helpers"

git add client/src/context
git commit -m "feat(client): add shared data contexts"

git add client/src/styles
git commit -m "style(client): add base, feature, and responsive CSS"

git add client/src/components/common client/src/components/layout
git commit -m "feat(client): add shared components and layout"

git add client/src/components/map
git commit -m "feat(client): add barangay map and location picker"

git add client/src/pages/LoginPage.jsx client/src/pages/RegisterPage.jsx client/src/pages/DashboardPage.jsx client/src/components/alerts
git commit -m "feat(client): add login, register, and dashboard"

git add client/src/components/incidents client/src/pages/ReportPage.jsx client/src/pages/EditIncidentPage.jsx client/src/pages/IncidentsPage.jsx
git commit -m "feat(client): add report, edit, search, and delete for incidents"

git add client/src/pages/TrackingPage.jsx
git commit -m "feat(client): add live tracking with road routes"

git add client/src/pages/MapPage.jsx
git commit -m "feat(client): add evacuation map with walking routes"

git add client/src/components/shelters client/src/components/hazardzones client/src/pages/SheltersPage.jsx client/src/pages/HazardZonesPage.jsx
git commit -m "feat(client): add evacuation center and hazard zone management"

git add client/src/components/contacts client/src/pages/AlertsPage.jsx client/src/pages/ContactsPage.jsx
git commit -m "feat(client): add alerts, broadcasts, and contacts pages"

git add client/src/pages/UsersPage.jsx client/src/pages/InstructionsPage.jsx client/src/pages/NotFoundPage.jsx
git commit -m "feat(client): add users, instructions, and not-found pages"

git add client/src/App.jsx client/src/main.jsx
git commit -m "feat(client): add routes and providers"

git add README.md docs/screenshots docs/GIT_COMMITS.md docs/PROPOSAL_ALIGNMENT.md
git commit -m "docs: add README, screenshot guide, and Git guide"
```

Check that nothing private is included:
```
git status
git ls-files | grep -E "node_modules|\.env$"
```
The second command should print nothing.

Put it on GitHub:
1. On github.com click **New repository**, name it `bdrs`, leave it empty (no README), and click **Create**.
2. Copy the two commands GitHub shows under "push an existing repository", similar to:
```
git remote add origin https://github.com/YOUR-USERNAME/bdrs.git
git push -u origin main
```

From now on, make a commit for every small change, for example:
```
git add client/src/pages/MapPage.jsx
git commit -m "fix(client): keep the route line above the zones"
git push
```
After you add the screenshots, commit them too: `git add docs/screenshots` then `git commit -m "docs: add screenshots"`.