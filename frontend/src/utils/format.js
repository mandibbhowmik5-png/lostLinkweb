export function shortenAddress(addr, chars = 4) {
  if (!addr || addr.length < chars * 2 + 2) return addr || "";
  return `${addr.slice(0, chars + 2)}...${addr.slice(-chars)}`;
}

export function shortenHash(hash, chars = 6) {
  if (!hash || hash.length < chars * 2 + 2) return hash || "";
  return `${hash.slice(0, chars + 2)}...${hash.slice(-chars)}`;
}

export function formatDate(dateVal) {
  if (!dateVal) return "—";
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(dateVal) {
  if (!dateVal) return "—";
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getErrorMessage(err) {
  return (
    err?.response?.data?.message ||
    err?.reason ||
    err?.shortMessage ||
    err?.message ||
    "Something went wrong. Please try again."
  );
}

export const STATUS_ENUM_TO_CODE = {
  Registered: 0,
  Lost: 1,
  Found: 2,
  RecoveryPending: 3,
  Recovered: 4,
};

export const ITEM_TYPE_TO_STATUS_CODE = {
  registered: 0,
  lost: 1,
  found: 2,
};

export const CODE_TO_STATUS_LABEL = {
  0: "Registered",
  1: "Lost",
  2: "Found",
  3: "RecoveryPending",
  4: "Recovered",
};
