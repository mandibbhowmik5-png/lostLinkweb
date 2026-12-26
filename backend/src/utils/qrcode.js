const QRCode = require("qrcode");
const env = require("../config/env");

function buildRecoveryUrl(itemCode) {
  return `${env.clientUrl}/recover/${encodeURIComponent(itemCode)}`;
}

async function generateItemQrCode(itemCode) {
  const recoveryPageUrl = buildRecoveryUrl(itemCode);
  const qrCodeDataUrl = await QRCode.toDataURL(recoveryPageUrl, {
    width: 420,
    margin: 2,
    color: {
      dark: "#0f172a",
      light: "#ffffff",
    },
    errorCorrectionLevel: "M",
  });
  return { recoveryPageUrl, qrCodeDataUrl };
}

module.exports = {
  buildRecoveryUrl,
  generateItemQrCode,
};
