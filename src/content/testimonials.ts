import { asset } from "@/lib/asset";
export type Testimonial = {
  quote: string;
  /** Phrase inside the quote rendered in the accent colour. */
  highlight?: string;
  name: string;
  role: string;
  company: string;
  avatar?: string;
};

export const partnerTestimonials: Testimonial[] = [
  {
    quote:
      "The execution was top-notch. The Geek Room team maintains a genuinely high standard of quality across every part of the event.",
    highlight: "top-notch",
    name: "Ankur Arora",
    role: "Vice President",
    company: "Mastercard AI Garage",
    avatar: asset("/images/testimonials/ankur-arora.jpg"),
  },
  {
    quote:
      "The innovation is what makes Geek Room different from other organisers. The sense of belonging among participants and the connections they build are unmatched.",
    highlight: "sense of belonging",
    name: "Siddharth Chugh",
    role: "Azure Engineer",
    company: "Microsoft",
    avatar: asset("/images/testimonials/siddharth-chugh.jpg"),
  },
  {
    quote:
      "They manage hackathons really well. I've been part of several hackathons, but Geek Room's organisation is commendable.",
    highlight: "commendable",
    name: "Abhijit Kar",
    role: "Professor",
    company: "PhysicsWallah",
    avatar: asset("/images/testimonials/abhijit-kar.jpg"),
  },
];

export const hackerTestimonials: { quote: string; event: string }[] = [
  {
    quote:
      "Great mentoring, great food and awesome management. The Geek Room team's hard work really shows. One of the few genuinely high-quality hackathons out there.",
    event: "Code Cubicle 3.0",
  },
  {
    quote:
      "Everything at Code Kshetra was awesome: the food, the competition, the organisers and the mentors.",
    event: "Code Kshetra 2.0",
  },
  {
    quote:
      "The perfect mix of learning and networking. I'm walking away with fresh ideas and valuable connections.",
    event: "HackBLR",
  },
];
