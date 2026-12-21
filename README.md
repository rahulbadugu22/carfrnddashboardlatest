# CarFrnd Command Center — RBAC Dashboard & PostgreSQL API (`carfrndwebsite-dashboard`)

Complete Phase 1 platform **PostgreSQL + Express** backend and Role-Based Dashboard for **Super Admin**, **Apartment Manager**, and **Security Personnel**.

## PostgreSQL Database

- Uses **PostgreSQL** (`pg`) exclusively (no SQLite).
- Database configured in `.env`: `DB_NAME=carfrndwebsite_db` on `localhost:5432` (automatically created & seeded on startup).

## Quick Start

```powershell
# Start API Server (http://localhost:5100) + Dashboard (http://localhost:5174)
npm start
```

Or run the Customer Website (`C:\Users\PC\Desktop\carfrndwebsite`) on `http://localhost:5175`:

```powershell
cd C:\Users\PC\Desktop\carfrndwebsite
npm run dev
```

## Seeded Accounts

| Role | Username | Password | Scope |
| --- | --- | --- | --- |
| Super Admin | `superadmin` | `Admin@123` | Global (All Apartments + RBAC + QR Control) |
| Apartment Manager | `manager_prestige` | `Manager@123` | Prestige Shantiniketan |
| Apartment Manager | `manager_brigade` | `Manager@123` | Brigade Metropolis |
| Security Personnel | `sec_prestige` | `Security@123` | Prestige Shantiniketan (Phone: `9800000021`) |
| Security Personnel | `sec_brigade` | `Security@123` | Brigade Metropolis (Phone: `9800000022`) |

## Seeded QR Stickers

- `#1244` (`active`) — Arjun Mehta (`9123456789`) — `KA05ME2097` (Prestige Shantiniketan)
- `#1243` (`active`) — Arjun Mehta (`9123456789`) — `KA01BD7177` (Prestige Shantiniketan)
- `#2001` (`active`) — Priya Nair (`9988776655`) — `KA03AB4512` (Brigade Metropolis)
- `#1245`, `#1246` (`pending_registration`) — Ready for customer QR scan + OTP registration
- `#1247` (`deactivated`) — Deactivated sticker blocking all customer info access

## Tests & Build

```powershell
npm test
npm run build
```
