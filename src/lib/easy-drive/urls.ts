/** Public Easy Drive web origin (where customers scan QR / book). */
export function easyDrivePublicUrl() {
  return (
    process.env.EASY_DRIVE_PUBLIC_URL ||
    process.env.NEXT_PUBLIC_EASY_DRIVE_URL ||
    "http://localhost:3001"
  ).replace(/\/$/, "");
}

/** Starts the voice Easy Drive for an approved customer profile. */
export function easyDriveStartUrl(customerId: string) {
  return `${easyDrivePublicUrl()}/chat?customerId=${encodeURIComponent(customerId)}`;
}

/** Walk-up signup / profile creation. */
export function easyDriveSignupUrl() {
  return `${easyDrivePublicUrl()}/`;
}
