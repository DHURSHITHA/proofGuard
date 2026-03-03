## Proof Guard (MERN)

Trade fraud anomaly detection dashboard with secure authentication, role-based access control, analyst feedback loop, and reporting.

### Tech

- **Backend**: Node.js, Express, MongoDB (Mongoose), JWT auth, Helmet, Rate limiting, audit logging
- **Frontend**: React (CRA-style via `react-scripts`), React Router, Axios, custom CSS (no Tailwind/Vite)

### Folder structure

- `server/`: Express API (MVC)
- `client/`: React app

### Environment

Create `server/.env` from `server/.env.example` and set:

- `MONGO_URI`
- `JWT_SECRET`
- `CLIENT_ORIGIN` (usually `http://localhost:3000`)

### Seed dummy data

From `server/`:

```bash
npm install
npm run seed
```

Seeded users:

- **bank_analyst / 123** (role: Investigator, mode: Banking)
- **customs_officer / 456** (role: Investigator, mode: Customs)
- **corporate_manager / 789** (role: ComplianceOfficer, mode: Corporate)
- **admin / admin123!** (role: Admin)

### Run backend

From `server/`:

```bash
npm run dev
```

Backend health: `GET /health` (default `http://localhost:5000/health`)

### Run frontend

From `client/`:

```bash
npm install
npm start
```

Frontend: `http://localhost:3000`

### API surface (current)

- **Auth**: `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/mode`
- **Dashboard**: `GET /api/dashboard/overview`
- **Transactions**: `GET /api/transactions/:id`, `POST /api/transactions`, `POST /api/transactions/:id/rescore`
- **Countries**: `GET /api/countries/:code`
- **Feedback**: `GET /api/feedback`, `POST /api/feedback`
- **Reports**: `GET /api/reports`, `POST /api/reports`
- **Chat**: `POST /api/chat`

