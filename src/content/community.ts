import { asset } from "@/lib/asset";
export type TeamMember = {
  name: string;
  photo: string;
  linkedin?: string;
  x?: string;
};

export const team: TeamMember[] = [
  {
    name: "Manas Chopra",
    photo: asset("/images/team/manas.jpg"),
    linkedin: "https://www.linkedin.com/in/themanasai/",
    x: "https://x.com/themanasai",
  },
  {
    name: "Deepti Rawat",
    photo: asset("/images/team/deepti.jpg"),
    linkedin: "https://www.linkedin.com/in/the-deepti/",
  },
  {
    name: "Akshay Kumar Sharma",
    photo: asset("/images/team/akshay.jpg"),
    linkedin: "https://www.linkedin.com/in/akshay-kumar-sharma-devvoyager/",
    x: "https://x.com/cappybaradeploy",
  },
  {
    name: "Jagriti Rai",
    photo: asset("/images/team/jagriti.jpg"),
    linkedin: "https://www.linkedin.com/in/jagriti-rai-379452335/",
    x: "https://x.com/jagritiwth",
  },
  {
    name: "Naman Dadhich",
    photo: asset("/images/team/naman.jpg"),
    linkedin: "https://www.linkedin.com/in/namannn04/",
    x: "https://x.com/namannn04",
  },
  {
    name: "Sanidhya Vats",
    photo: asset("/images/team/sandy.jpg"),
    linkedin: "https://www.linkedin.com/in/sanidhya-vats",
    x: "https://x.com/vats_sanidhya",
  },
  {
    name: "Nevin Bali",
    photo: asset("/images/team/bali.jpg"),
    linkedin: "https://www.linkedin.com/in/nevinbali1012",
    x: "https://x.com/nevvv_devvv",
  },
  {
    name: "Tushar Teotia",
    photo: asset("/images/team/tushar.jpg"),
    linkedin: "https://www.linkedin.com/in/tusharteotia/",
    x: "https://x.com/DegenerateUSER_",
  },
  {
    name: "Arpit Singh",
    photo: asset("/images/team/arpit.jpg"),
    linkedin: "https://www.linkedin.com/in/arpit-singh08/",
    x: "https://x.com/Arpit_singh08",
  },
  {
    name: "Ishaan Vats",
    photo: asset("/images/team/ishaan.jpg"),
    linkedin: "https://www.linkedin.com/in/ishaanvats74/",
    x: "https://x.com/IshaanVats74",
  },
];

export const speakers = [
  {
    name: "Samyam Bhutani",
    role: "Partner Engineer @ Meta",
    photo: asset("/images/speakers/samyam-bhutani.png"),
  },
  {
    name: "Nishchay Dhankar",
    role: "Founding Engineer @ Nace AI",
    photo: asset("/images/speakers/nishchay-dhankar.jpg"),
  },
  {
    name: "Ayon Roy",
    role: "Executive Data Scientist @ NielsenIQ",
    photo: asset("/images/speakers/ayon-roy.jpg"),
  },
  { name: "Manav Gupta", role: "aka TensorBoy", photo: asset("/images/speakers/manav-gupta.jpeg") },
  {
    name: "Sonu Kumar",
    role: "Founder @ AI Anytime",
    photo: asset("/images/speakers/sonu-kumar.png"),
  },
];

export const milestones = [
  {
    date: "2023",
    text: "Manas, Arnav and Pratham start Geek Room as a WhatsApp group for students at MSIT.",
  },
  {
    date: "Feb 2024",
    text: "Hosted Code Kshetra 1 at JIMS and set up the Geek Room JIMS Chapter.",
  },
  {
    date: "May 2024",
    text: "Organised Code Cubicle 1, our first solo hackathon, while crossing 30,000 members across channels.",
  },
  { date: "Aug 2024", text: "Hosted Code Cubicle 2.0 at the Microsoft office." },
  { date: "Sept 2024", text: "Landed our first exclusive hackathon with Mastercard." },
  {
    date: "Nov 2024",
    text: "Ran our first hiring hackathon with InvoLead and launched Geek Suite, our community for professionals.",
  },
  {
    date: "Feb 2025",
    text: "Organised Code Kshetra 2.0 with Groq: 14,500+ applications for 150 spots, making it one of North India's biggest hackathons.",
  },
  {
    date: "Mar 2025",
    text: "Ran our first global hackathon with Pears Technology: online, free to enter and open to builders worldwide, with a $5,000 prize pool.",
  },
  {
    date: "May 2025",
    text: "Launched Vibe-a-thon, an online vibe-coding jam for builders anywhere, followed by a ten-hour second edition with Omnidimension in June.",
  },
  {
    date: "Sept 2025",
    text: "Code Cubicle 5.0 drew 3,741 registrations to a finale at Microsoft Bengaluru, taking the series past 25,000 registrations over five editions.",
  },
  {
    date: "Apr 2026",
    text: "HackBLR put 1,500+ people in one room in Bengaluru, from 100+ companies and 50+ colleges.",
  },
  {
    date: "Aug 2026",
    text: "AI Race Month brought 500+ teams from 175+ colleges to a GrandPrix finale at Paytm Noida.",
  },
  {
    date: "Oct 2026",
    text: "Code Cubicle 6.0 closed registrations at 3,700+ builders and 1,631 teams, the biggest edition yet, with the finale at Paytm Noida.",
  },
];

export const chapters = [
  { name: "MSIT", city: "Delhi", note: "Where Geek Room started, in 2023" },
  { name: "JIMS Rohini", city: "Delhi", note: "Home of Code Kshetra and Vortex 2.0" },
  { name: "GTBIT", city: "Delhi", note: "The Datathon at Ignite 2026" },
  { name: "ADGIPS", city: "Delhi", note: "The official coding society of ADGIPS" },
  { name: "BVIMR", city: "Delhi", note: "Recurring Developer Spotlight sessions" },
  { name: "Plaksha University", city: "Mohali", note: "Hack Summit: 73 teams, 6 winners" },
  {
    name: "KR Mangalam University",
    city: "Gurugram",
    note: "Built the Aarambh induction platform",
  },
  { name: "KIET", city: "Ghaziabad", note: "HeLa Crossroads Web3 workshop" },
  { name: "SRMIST Delhi-NCR", city: "Ghaziabad", note: "Geek n Jam 2026 and TECHSTASY" },
  { name: "JIMS-EMTC", city: "Greater Noida", note: "Geek Veek 2.0, Engi Prix and BlockGen" },
  { name: "Geek Room Odisha", city: "Odisha", note: "AI/ML tech talk series" },
];

export const faqs = [
  {
    question: "What does Geek Room do?",
    answer:
      "Geek Room helps companies reach and engage a global community of 150,000+ developers, founders and engineers through hackathons, meetups, roadshows, campaigns, speaker sessions and dedicated promotions. We also run skills-based hiring challenges so teams can evaluate talent by what they can build.",
  },
  {
    question: "How do I join Geek Room?",
    answer:
      "Join through our community links: WhatsApp, Discord and socials are all on our Linktree. Then sign up on this platform to register for programs with your team.",
  },
  {
    question: "Can I join from outside India?",
    answer:
      "Yes. Our global hackathons and vibe-a-thons are fully online and open to builders in every country. In-person finales happen at partner offices in India.",
  },
  {
    question: "How much does it cost to participate?",
    answer:
      "Participating in Geek Room programs is free for builders. Companies partnering on a hackathon or campaign get a custom proposal based on scope.",
  },
  {
    question: "I'm an organiser or a brand. How do we partner with Geek Room?",
    answer:
      "Write to team@geekroom.co.in or use the contact form with a few lines about what you want to run: a hackathon, a hiring challenge, a speaker session or a campaign. We'll get back with a plan.",
  },
];
