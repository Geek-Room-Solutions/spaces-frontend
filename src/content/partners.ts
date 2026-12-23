import { asset } from "@/lib/asset";
export type Partner = { name: string; logo: string; url?: string };

/** Partners that power Geek Room hackathons and meetups (logos from geekroom.co.in). */
export const partners: Partner[] = [
  { name: "GitHub", logo: asset("/images/partners/github.png"), url: "https://github.com" },
  { name: "Vapi", logo: asset("/images/partners/vapi.png"), url: "https://vapi.ai" },
  { name: "Groq", logo: asset("/images/partners/groq.png"), url: "https://groq.com" },
  {
    name: "Mastercard",
    logo: asset("/images/partners/mastercard.png"),
    url: "https://www.mastercard.com",
  },
  { name: "Qdrant", logo: asset("/images/partners/qdrant.png"), url: "https://qdrant.tech" },
  {
    name: "Omnidimension",
    logo: asset("/images/partners/omnidimension.png"),
    url: "https://www.omnidim.io",
  },
  { name: "MLH", logo: asset("/images/partners/mlh.png"), url: "https://mlh.io" },
  { name: "Bolt", logo: asset("/images/partners/bolt.png") },
  { name: "Pathway", logo: asset("/images/partners/pathway.png"), url: "https://pathway.com" },
  {
    name: "Battery Smart",
    logo: asset("/images/partners/battery-smart.png"),
    url: "https://www.batterysmart.in",
  },
  { name: "NordVPN", logo: asset("/images/partners/nordvpn.png"), url: "https://nordvpn.com" },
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
