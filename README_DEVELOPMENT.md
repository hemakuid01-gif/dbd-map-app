# 🚀 DBD Jepara Surveillance System - Development Guide

## Quick Start (5 Menit)

### Prerequisites
- Node.js LTS (https://nodejs.org/)
- MySQL Community Server (https://dev.mysql.com/downloads/mysql/)
- Visual Studio Code (https://code.visualstudio.com/)

### Setup Steps

```bash
# 1. Install dependencies
npm install

# 2. Create .env.local file (copy from .env.example)
# Edit DATABASE_URL dengan MySQL credentials Anda

# 3. Setup database
npm run db:push

# 4. Start dev server
npm run dev

# 5. Open browser
# http://localhost:3000
```

---

## Project Structure

```
dbd-map-app/
├── client/                 # React frontend
│   ├── src/pages/         # Pages (Home, MapView, AdminDashboard)
│   ├── src/components/    # Reusable UI components
│   ├── src/hooks/         # Custom React hooks
│   └── src/index.css      # Global styles
│
├── server/                # Express + tRPC backend
│   ├── routers.ts         # API endpoints
│   ├── db.ts              # Database queries
│   └── _core/             # Framework setup
│
├── drizzle/               # Database
│   ├── schema.ts          # Table definitions
│   └── migrations/        # SQL migrations
│
├── scripts/               # Utility scripts
│   └── seed-jepara.mjs   # Seed sample data
│
├── package.json           # Dependencies
└── .env.local             # Environment variables (create this)
```

---

## Common Commands

```bash
# Development
npm run dev              # Start dev server

# Database
npm run db:push         # Generate & apply migrations
npm run db:studio       # Open Drizzle Studio GUI

# Testing
npm run test            # Run vitest tests
npm run test:watch      # Watch mode

# Building
npm run build           # Build for production
npm start               # Start production server

# Code Quality
npm run check           # TypeScript check
npm run format          # Format code with Prettier
```

---

## Environment Variables (.env.local)

```env
# Required
DATABASE_URL=mysql://root:password@localhost:3306/dbd_jepara
JWT_SECRET=your-secret-key

# OAuth (use dummy values for development)
VITE_APP_ID=dev-app-id
OAUTH_SERVER_URL=http://localhost:3000
VITE_OAUTH_PORTAL_URL=http://localhost:3000

# Owner
OWNER_NAME=Admin
OWNER_OPEN_ID=admin-dev-id

# APIs (use dummy values for development)
BUILT_IN_FORGE_API_URL=http://localhost:3000
BUILT_IN_FORGE_API_KEY=dev-key
VITE_FRONTEND_FORGE_API_URL=http://localhost:3000
VITE_FRONTEND_FORGE_API_KEY=dev-key
```

---

## Development Workflow

### 1. Making Changes

**Frontend (UI):**
- Edit files in `client/src/pages/` or `client/src/components/`
- Changes auto-reload in browser (Hot Module Replacement)

**Backend (API):**
- Edit `server/routers.ts` for endpoints
- Edit `server/db.ts` for database queries
- Server auto-restarts on save

**Database:**
- Edit `drizzle/schema.ts` for table definitions
- Run `npm run db:push` to apply changes

### 2. Testing Changes

```bash
# Run tests
npm run test

# Run specific test file
npm run test server/cases.test.ts

# Watch mode (re-run on file changes)
npm run test:watch
```

### 3. Debugging

**Browser DevTools:**
- Press `F12` in Chrome
- Console tab: see JavaScript errors
- Network tab: see API calls
- Elements tab: inspect HTML/CSS

**VS Code Debugging:**
- Set breakpoints by clicking line number
- Use Debug Console to inspect variables

---

## Features Overview

### 🗺️ Map View (`/map`)
- Interactive Google Maps centered on Jepara
- Heatmap showing case density
- Filter by kecamatan and severity
- Real-time statistics
- Alert notifications

### 👨‍💼 Admin Dashboard (`/admin`)
- **Overview**: Key metrics and statistics
- **Data Management**: Add/edit/delete DBD cases
- **Trends**: Weekly case trend charts
- **Prediction**: Apriori & K-Means analysis

### 📊 Key Features
- Real-time data sync (5-minute polling)
- Alert system for threshold breaches
- Patient name and custom coordinates
- CSV data export
- K-Means clustering for risk zones
- Apriori analysis for case patterns

---

## Database Schema

### Tables
- `users` - User accounts and roles
- `provinces` - Indonesian provinces (Jepara only)
- `regencies` - Districts/Kecamatan (13 in Jepara)
- `dbd_cases` - DBD case records
- `alerts` - Alert thresholds and rules
- `notifications` - Alert notifications
- `risk_assessments` - K-Means clustering results

### Key Fields in dbd_cases
- `patientName` - Patient name (optional)
- `casesCount` - Number of cases
- `deathsCount` - Number of deaths
- `severity` - low | medium | high | critical
- `latitude`, `longitude` - Custom coordinates
- `description` - Additional details
- `reportDate` - Date of report

---

## Troubleshooting

### "Port 3000 already in use"
```bash
# Kill process on port 3000
# Windows: taskkill /PID <PID> /F
# Mac/Linux: lsof -ti:3000 | xargs kill -9
```

### "Database connection failed"
1. Check MySQL is running
2. Verify DATABASE_URL in .env.local
3. Ensure database `dbd_jepara` exists
4. Check username/password are correct

### "npm: command not found"
- Node.js not installed or not in PATH
- Restart computer after installing Node.js

### TypeScript errors
```bash
npm run check    # See all TypeScript errors
npm run format   # Auto-fix formatting issues
```

---

## Performance Tips

1. **Use Chrome DevTools** to check performance
2. **Lazy load components** for faster initial load
3. **Optimize images** before uploading
4. **Use React DevTools** extension for debugging
5. **Monitor bundle size** with `npm run build`

---

## Git Workflow (Optional)

```bash
# Initialize git (if not already done)
git init

# Add all files
git add .

# Commit changes
git commit -m "Your message here"

# View status
git status

# View changes
git diff
```

---

## Deployment (Production)

### Build for Production
```bash
npm run build
```

### Deploy Options
1. **Vercel** - Easiest for Next.js-like apps
2. **Railway** - Full-stack hosting
3. **Render** - Good for Express apps
4. **Docker** - Containerized deployment

---

## Resources

- **React Docs**: https://react.dev
- **TypeScript Docs**: https://www.typescriptlang.org/docs/
- **tRPC Docs**: https://trpc.io/docs
- **Drizzle ORM**: https://orm.drizzle.team
- **Tailwind CSS**: https://tailwindcss.com/docs
- **Google Maps API**: https://developers.google.com/maps

---

## Support

For detailed setup instructions, see `SETUP_WINDOWS.md`

For issues:
1. Check error message in terminal
2. Review `.env.local` configuration
3. Verify MySQL connection
4. Check browser console (F12)

Happy coding! 🚀
