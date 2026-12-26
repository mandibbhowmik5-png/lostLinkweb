const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const env = require("../config/env");

function signJwt(user) {
  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
      email: user.email,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function generateRandomToken() {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const hashedToken = crypto
    .createHash("sha256")
    .update(rawToken)
    .digest("hex");
  return { rawToken, hashedToken };
}

function hashToken(rawToken) {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

function generateItemCode() {
  const random = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `LL-${random}`;
}

module.exports = {
  signJwt,
  generateRandomToken,
  hashToken,
  generateItemCode,
};
