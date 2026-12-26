const app = require("./app");
const connectDB = require("./config/db");
const env = require("./config/env");

async function startServer() {
  try {
    await connectDB();
    app.listen(env.port, () => {
      console.log(`LostLink API running on port ${env.port} (${env.nodeEnv})`);
      console.log(`Allowed frontend origin: ${env.clientUrl}`);
    });
  } catch (err) {
    console.error("Failed to start LostLink API:", err.message);
    process.exit(1);
  }
}

startServer();
