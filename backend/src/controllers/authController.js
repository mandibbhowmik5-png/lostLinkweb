const User = require("../models/User");
const env = require("../config/env");
const { sendMail } = require("../config/mailer");
const { signJwt, generateRandomToken, hashToken } = require("../utils/tokens");
const { verificationEmail, passwordResetEmail } = require("../utils/emailTemplates");
const asyncHandler = require("../utils/asyncHandler");

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, walletAddress } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(409).json({
      success: false,
      message: "An account with this email already exists.",
    });
  }

  if (walletAddress) {
    const existingWallet = await User.findOne({
      walletAddress: walletAddress.toLowerCase(),
    });
    if (existingWallet) {
      return res.status(409).json({
        success: false,
        message: "This wallet address is already linked to another account.",
      });
    }
  }

  const { rawToken, hashedToken } = generateRandomToken();

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    password,
    walletAddress: walletAddress ? walletAddress.toLowerCase() : undefined,
    emailVerificationToken: hashedToken,
    emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  const verifyUrl = `${env.clientUrl}/verify-email/${rawToken}`;
  const emailPayload = verificationEmail({ name: user.name, verifyUrl });
  sendMail({ to: user.email, ...emailPayload }).catch((err) =>
    console.warn("Verification email failed:", err.message)
  );

  const token = signJwt(user);

  res.status(201).json({
    success: true,
    message: "Account created successfully. Please check your email to verify your address.",
    token,
    user: user.toSafeJSON(),
    ...(env.nodeEnv !== "production" ? { devVerifyToken: rawToken } : {}),
  });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select("+password");
  if (!user) {
    return res.status(401).json({
      success: false,
      message: "Invalid email or password.",
    });
  }

  if (!user.isActive) {
    return res.status(403).json({
      success: false,
      message: "Your account has been deactivated. Contact an administrator.",
    });
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return res.status(401).json({
      success: false,
      message: "Invalid email or password.",
    });
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const token = signJwt(user);

  res.json({
    success: true,
    message: "Logged in successfully.",
    token,
    user: user.toSafeJSON(),
  });
});

exports.logout = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    message: "Logged out successfully. Please clear your client token.",
  });
});

exports.me = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user.toSafeJSON(),
  });
});

exports.verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.params;
  if (!token) {
    return res.status(400).json({
      success: false,
      message: "Verification token is required.",
    });
  }

  const hashed = hashToken(token);
  const user = await User.findOne({
    emailVerificationToken: hashed,
  }).select("+emailVerificationToken +emailVerificationExpires");

  if (!user) {
    return res.status(400).json({
      success: false,
      message: "Invalid or expired email verification link. Please request a new one.",
    });
  }

  if (user.isEmailVerified) {
    return res.json({
      success: true,
      message: "Your email address is already verified!",
      user: user.toSafeJSON(),
    });
  }

  if (user.emailVerificationExpires && user.emailVerificationExpires < new Date()) {
    return res.status(400).json({
      success: false,
      message: "This verification link has expired. Please request a new verification email.",
    });
  }

  user.isEmailVerified = true;
  // Keep hashed token until expiration so email scanners or double-clicks still succeed cleanly
  await user.save({ validateBeforeSave: false });

  res.json({
    success: true,
    message: "Email verified successfully!",
    user: user.toSafeJSON(),
  });
});

exports.resendVerification = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (user.isEmailVerified) {
    return res.status(400).json({
      success: false,
      message: "Your email is already verified.",
    });
  }

  const { rawToken, hashedToken } = generateRandomToken();
  user.emailVerificationToken = hashedToken;
  user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const verifyUrl = `${env.clientUrl}/verify-email/${rawToken}`;
  const emailPayload = verificationEmail({ name: user.name, verifyUrl });
  await sendMail({ to: user.email, ...emailPayload });

  res.json({
    success: true,
    message: "Verification email sent. Please check your inbox.",
    ...(env.nodeEnv !== "production" ? { devVerifyToken: rawToken } : {}),
  });
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() });

  // Always return neutral response to prevent account enumeration
  if (!user) {
    return res.json({
      success: true,
      message: "If an account exists with that email, a password reset link has been sent.",
    });
  }

  const { rawToken, hashedToken } = generateRandomToken();
  user.passwordResetToken = hashedToken;
  user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${env.clientUrl}/reset-password/${rawToken}`;
  const emailPayload = passwordResetEmail({ name: user.name, resetUrl });
  sendMail({ to: user.email, ...emailPayload }).catch((err) =>
    console.warn("Password reset email failed:", err.message)
  );

  res.json({
    success: true,
    message: "If an account exists with that email, a password reset link has been sent.",
    ...(env.nodeEnv !== "production" ? { devResetToken: rawToken } : {}),
  });
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const hashed = hashToken(token);

  const user = await User.findOne({
    passwordResetToken: hashed,
    passwordResetExpires: { $gt: new Date() },
  }).select("+passwordResetToken +passwordResetExpires");

  if (!user) {
    return res.status(400).json({
      success: false,
      message: "Invalid or expired password reset token.",
    });
  }

  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  res.json({
    success: true,
    message: "Password reset successfully. You can now log in with your new password.",
  });
});
