export type Partner = { name: string; logo: string; url?: string };

/** Partners that power Geek Room hackathons and meetups (logos from geekroom.co.in). */
export const partners: Partner[] = [
  { name: "GitHub", logo: "/images/partners/github.png", url: "https://github.com" },
  { name: "Vapi", logo: "/images/partners/vapi.png", url: "https://vapi.ai" },
  { name: "Groq", logo: "/images/partners/groq.png", url: "https://groq.com" },
  {
    name: "Mastercard",
    logo: "/images/partners/mastercard.png",
    url: "https://www.mastercard.com",
  },
  { name: "Qdrant", logo: "/images/partners/qdrant.png", url: "https://qdrant.tech" },
  {
    name: "Omnidimension",
    logo: "/images/partners/omnidimension.png",
    url: "https://www.omnidim.io",
  },
  { name: "MLH", logo: "/images/partners/mlh.png", url: "https://mlh.io" },
  { name: "Bolt", logo: "/images/partners/bolt.png" },
  { name: "Pathway", logo: "/images/partners/pathway.png", url: "https://pathway.com" },
  {
    name: "Battery Smart",
    logo: "/images/partners/battery-smart.png",
    url: "https://www.batterysmart.in",
  },
  { name: "NordVPN", logo: "/images/partners/nordvpn.png", url: "https://nordvpn.com" },
];

/** Companies whose offices have hosted Geek Room finales, named in our programs. */
export const hostCompanies = [
  "Microsoft",
  "Mastercard",
  "Paytm",
  "Nagarro",
  "OpsTree",
  "Battery Smart",
  "Zintlr",
  "Google",
  "Meta",
  "Oracle",
  "AWS",
  "Plaksha University",
];
