const dotenv = require("dotenv");
dotenv.config();

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 5000,
  clientUrl: (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, ""),
  mongoUri: process.env.MONGODB_URI || "",
  jwtSecret: process.env.JWT_SECRET || "dev_insecure_change_me_in_production_32ch",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
    apiKey: process.env.CLOUDINARY_API_KEY || "",
    apiSecret: process.env.CLOUDINARY_API_SECRET || "",
  },
  brevo: {
    apiKey: process.env.BREVO_API_KEY || "",
    senderEmail: process.env.BREVO_SENDER_EMAIL || "",
    senderName: process.env.BREVO_SENDER_NAME || "LostLink",
  },
  blockchain: {
    rpcUrl: process.env.SEPOLIA_RPC_URL || "",
    contractAddress: process.env.CONTRACT_ADDRESS || "",
    chainId: Number(process.env.CHAIN_ID) || 11155111,
    explorerBaseUrl: (process.env.EXPLORER_BASE_URL || "https://sepolia.etherscan.io").replace(/\/+$/, ""),
  },
  seedAdmin: {
    email: process.env.SEED_ADMIN_EMAIL || "admin@lostlink.app",
    password: process.env.SEED_ADMIN_PASSWORD || "ChangeMe123!",
    name: process.env.SEED_ADMIN_NAME || "LostLink Admin",
  },
};

if (env.nodeEnv === "production") {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be set and at least 32 characters in production.");
  }
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI must be set in production.");
  }
}

module.exports = env;
