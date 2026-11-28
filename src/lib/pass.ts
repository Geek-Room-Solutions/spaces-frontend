/** The short code on a participant's entry pass: first 6 characters of the registration id. */
export function passCode(registrationId: string) {
  return registrationId.replace(/-/g, "").slice(0, 6).toUpperCase();
}
