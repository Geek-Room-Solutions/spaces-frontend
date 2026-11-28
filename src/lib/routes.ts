/** Organizer URLs are id-based: /organizer/{orgId}/events/{hackathonId}/… */
export function orgPath(orgId: string, sub = "") {
  return `/organizer/${orgId}${sub ? `/${sub}` : ""}`;
}

export function consolePath(orgId: string, hackathonId: string, sub = "") {
  return `/organizer/${orgId}/events/${hackathonId}${sub ? `/${sub}` : ""}`;
}
