export type Stat = { value: string; label: string; trend?: "up" | "down" };

/** "Delivered impact" band on the home page. */
export const impactStats: Stat[] = [
  { value: "150K+", label: "Builders in the community across India and beyond", trend: "up" },
  { value: "70+", label: "Hackathons, meetups and hiring challenges run", trend: "up" },
  { value: "500+", label: "Companies whose professionals build at our hackathons", trend: "up" },
  { value: "4.5★", label: "Average event rating from participants" },
];

/** Bar chart on the About page: values shown on a log scale. */
export const growthNumbers = [
  { value: 150000, label: "Builders in the community" },
  { value: 25000, label: "Code Cubicle registrations across the first five editions" },
  { value: 14500, label: "Applications for Code Kshetra 2.0" },
  { value: 3700, label: "Builders registered for Code Cubicle 6.0" },
  { value: 500, label: "Companies represented by builders at our hackathons" },
];
