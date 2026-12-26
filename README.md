# LostLink

**Find it. Verify it. Return it.**

LostLink is a complete, production-style Web3 Lost & Found platform built with React, Node.js, Express, MongoDB Atlas, Solidity, Hardhat, Ethereum Sepolia, MetaMask, and Ethers.js.

It deliberately avoids AI/ML and instead relies on **cryptographic ownership registration**, **privacy-preserving QR recovery pages**, **verified user recovery requests**, and **tamper-resistant smart contract state**.

## Architecture

- **`contracts/`** — Solidity `0.8.24` (`LostLinkRegistry.sol`), Hardhat config, Sepolia deploy script, and Mocha/Chai test suite.
- **`backend/`** — Express REST API, MongoDB Atlas (Mongoose), JWT + bcryptjs auth, Cloudinary image uploads, Brevo transactional email API, `qrcode` generation, read-only Ethers.js verification.
- **`frontend/`** — React + Vite + Tailwind CSS (dark/light mode, glassmorphism navy/cyan UI), React Router DOM, Ethers.js + MetaMask, `html5-qrcode` camera scanner.

## Core Features

1. **Authentication & Security**: Register, login, logout, bcrypt password hashing, JWT auth, email verification, forgot/reset password, rate limiting, helmet, input validation, role-based access control.
2. **Lost, Found & Registered Items**: Multi-image Cloudinary upload, unique item code (`LL-XXXXXXXX`), search and category/location/on-chain filters.
3. **Blockchain Ownership Verification**: Register canonical non-PII `keccak256` item hash on Ethereum Sepolia, prevent duplicate hashes/IDs, verify ownership via wallet address, update recovery status on-chain, display tx hashes and Etherscan links.
4. **Privacy-First QR Recovery**: Automatic QR code generation for every item pointing to `/recover/:itemCode`, camera scanner (`/scan`) + manual ID lookup, strict hiding of serial numbers, hints, email, and phone on public pages.
5. **Recovery Workflow & Messaging**: Finder submits report/claim, owner verifies & approves, private in-app messaging coordinates handover, owner confirms recovery (optionally synced on-chain), full recovery history timeline.
6. **User Dashboard**: Overview, notifications, My Lost/Found/Registered Items, Recovery Requests, Private Messages, Blockchain Transactions, Profile & Wallet Settings.
7. **Admin Dashboard**: Total users/lost/found/recovered/pending metrics, user management (role & suspend), report moderation (approve/flag/delete fraudulent listings), category CRUD.

## Quick Start (Local Development)

### 1. Install Dependencies

```bash
npm --prefix contracts install
npm --prefix backend install
npm --prefix frontend install
```

### 2. Compile & Test Smart Contract

```bash
npm run contracts:compile
npm run contracts:test
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` in each folder and fill in your credentials:

- `contracts/.env`
- `backend/.env`
- `frontend/.env`

### 4. Seed Admin & Default Categories

```bash
npm --prefix backend run seed
```

### 5. Run Backend & Frontend

In separate terminals:

```bash
npm run backend:dev
npm run frontend:dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:5000/api/health

For full MongoDB Atlas, MetaMask, Sepolia RPC, Contract Deployment, Cloudinary, Brevo API, and Render deployment steps, see [DEPLOYMENT.md](./DEPLOYMENT.md).

## REST API Reference

### Auth
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET /api/auth/verify-email/:token`
- `POST /api/auth/resend-verification`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`

### Items
- `POST /api/items/lost`
- `POST /api/items/found`
- `POST /api/items/register`
- `GET /api/items`
- `GET /api/items/categories`
- `GET /api/items/public/:itemId`
- `GET /api/items/:id`
- `GET /api/items/:id/qrcode`
- `PUT /api/items/:id`
- `DELETE /api/items/:id`
- `POST /api/items/:id/blockchain`

### Recovery, Messages & Notifications
- `POST /api/recovery/request`
- `GET /api/recovery/requests`
- `PUT /api/recovery/:id/approve`
- `PUT /api/recovery/:id/reject`
- `PUT /api/recovery/:id/complete`
- `GET /api/messages/conversations`
- `GET /api/messages/:itemId/:otherUserId`
- `POST /api/messages`
- `GET /api/notifications`
- `PUT /api/notifications/:id/read`
- `PUT /api/notifications/read-all`

### Users, Blockchain & Admin
- `GET /api/users/profile`
- `PUT /api/users/profile`
- `GET /api/users/transactions`
- `GET /api/blockchain/status`
- `GET /api/blockchain/verify/:itemId`
- `GET /api/admin/dashboard`
- `GET /api/admin/users`
- `PUT /api/admin/users/:id/role`
- `PUT /api/admin/users/:id/status`
- `GET /api/admin/items`
- `PUT /api/admin/items/:id/moderate`
- `DELETE /api/admin/items/:id`
- `GET /api/admin/categories`
- `POST /api/admin/categories`
- `PUT /api/admin/categories/:id`
- `DELETE /api/admin/categories/:id`

## Security Notes

- Never commit `.env` files or real private keys.
- Never place `DEPLOYER_PRIVATE_KEY` in `backend/` or `frontend/`.
- The backend only uses a **read-only** RPC provider to verify transaction receipts.
- No personally identifiable information (email, phone, serial number) is stored on-chain.
