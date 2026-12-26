# LostLink Deployment Guide

This guide walks through setting up MongoDB Atlas, Cloudinary, Brevo Email API, MetaMask, Sepolia RPC, deploying `LostLinkRegistry`, and hosting the backend & frontend on **Render**.

---

## 1. MongoDB Atlas Setup

1. Create a free cluster at https://www.mongodb.com/atlas.
2. Go to **Database Access** → add a database user with Read/Write access.
3. Go to **Network Access** → click **Add IP Address** → allow `0.0.0.0/0` (required for Render dynamic IPs) or your current IP for local dev.
4. Click **Connect** → **Drivers** → copy your SRV connection string:
   ```
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/lostlink?retryWrites=true&w=majority
   ```
5. Save it as `MONGODB_URI` in `backend/.env` and Render backend env vars.

---

## 2. Cloudinary Setup (Image Uploads)

1. Sign up at https://cloudinary.com (free tier is plenty).
2. From the Dashboard, copy:
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`

---

## 3. Brevo API Setup (Email Verification & Notifications)

1. Sign up or log in at https://www.brevo.com.
2. Go to **Senders, Domains & Dedicated IPs** → **Senders** → add and verify your sender email address (e.g., your Gmail address).
3. Go to **SMTP & API** → **API Keys** → click **Generate a new API key**.
4. Copy the generated key (`xkeysib-...`) and set these variables in `backend/.env`:
   ```
   BREVO_API_KEY=xkeysib-your-brevo-api-key
   BREVO_SENDER_EMAIL=your_verified_sender@gmail.com
   BREVO_SENDER_NAME=LostLink
   ```

---

## 4. MetaMask & Sepolia Testnet Setup

1. Install MetaMask from https://metamask.io.
2. **Create a dedicated testnet wallet** (never use a wallet holding real mainnet funds).
3. Open MetaMask → network selector → enable **Show test networks** → select **Sepolia**.
4. Get free Sepolia test ETH from a faucet (e.g., Alchemy Sepolia Faucet or Google Cloud Web3 Faucet).

---

## 5. Sepolia RPC Provider Setup

1. Create a free account on https://www.alchemy.com or https://www.infura.io.
2. Create an app on **Ethereum Sepolia**.
3. Copy the HTTPS RPC URL:
   ```
   https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY
   ```
4. Use this URL for `SEPOLIA_RPC_URL` in both `contracts/.env` and `backend/.env`.

---

## 6. Deploy `LostLinkRegistry` to Sepolia

```bash
cd contracts
cp .env.example .env
# Fill SEPOLIA_RPC_URL, DEPLOYER_PRIVATE_KEY (testnet wallet only), optional ETHERSCAN_API_KEY
npm install
npx hardhat compile
npx hardhat test
npm run deploy:sepolia
```

The deploy script automatically:
- Saves deployment metadata to `contracts/deployments/sepolia.json`
- Syncs the compiled ABI to `frontend/src/contracts/LostLinkRegistryABI.json` and `backend/src/contracts/LostLinkRegistryABI.json`
- Prints `CONTRACT_ADDRESS` to add to your backend and frontend `.env` files
- Attempts Etherscan verification if `ETHERSCAN_API_KEY` is provided

---

## 7. Deploy Backend to Render (Web Service)

1. Push the project repository to GitHub (verify `.env` files are ignored by `.gitignore`).
2. In Render Dashboard → **New** → **Web Service** → connect your repo.
3. Configure:
   - **Root Directory**: `backend`
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. Add Environment Variables:
   - `NODE_ENV` = `production`
   - `PORT` = `5000`
   - `CLIENT_URL` = `https://<your-frontend>.onrender.com`
   - `MONGODB_URI` = *(MongoDB Atlas URI)*
   - `JWT_SECRET` = *(64+ char random string)*
   - `JWT_EXPIRES_IN` = `7d`
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`
   - `BREVO_API_KEY`
   - `BREVO_SENDER_EMAIL`
   - `BREVO_SENDER_NAME` = `LostLink`
   - `SEPOLIA_RPC_URL`
   - `CONTRACT_ADDRESS` = *(deployed Sepolia contract address)*
   - `CHAIN_ID` = `11155111`
   - `EXPLORER_BASE_URL` = `https://sepolia.etherscan.io`
5. After deploy, verify `https://<your-backend>.onrender.com/api/health`.
6. Run the seed command once via Render Shell (or locally pointing at the Atlas DB):
   ```bash
   npm run seed
   ```

---

## 8. Deploy Frontend to Render (Static Site)

1. In Render Dashboard → **New** → **Static Site** → connect the same repo.
2. Configure:
   - **Root Directory**: `frontend`
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`
3. Add Environment Variables:
   - `VITE_API_URL` = `https://<your-backend>.onrender.com/api`
   - `VITE_CONTRACT_ADDRESS` = *(deployed Sepolia contract address)*
   - `VITE_CHAIN_ID` = `11155111`
   - `VITE_CHAIN_NAME` = `Sepolia`
   - `VITE_EXPLORER_URL` = `https://sepolia.etherscan.io`
4. Confirm SPA Rewrite Rule under **Redirects/Rewrites** (`frontend/public/_redirects` also configures this automatically):
   - Source: `/*`
   - Destination: `/index.html`
   - Action: `Rewrite`
5. Update `CLIENT_URL` on the Render backend to your live frontend URL so CORS and QR recovery links match production.

---

## 9. Post-Deployment Verification Checklist

- [ ] Register a new user and verify email link opens live frontend
- [ ] Log in as seeded admin and change default password immediately
- [ ] Create a Lost item report with an image upload (confirms Cloudinary)
- [ ] Open the generated QR code link `/recover/LL-...` (confirms private fields are hidden)
- [ ] Connect MetaMask on Sepolia and register item on-chain
- [ ] Confirm transaction link opens on Sepolia Etherscan
- [ ] Submit a recovery request from a second account, approve it, message, and confirm recovery
- [ ] Check `/verify` with the item code and verify hash integrity
