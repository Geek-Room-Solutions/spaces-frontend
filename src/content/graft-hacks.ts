/**
 * Graft Hacks: the Graftcode-branded landing for the hackathon Geek Room runs with Graftcode.
 * Event data (dates, tracks, prizes, schedule, FAQs) comes from the API like any program; this
 * file holds only the partner story the page tells around it, taken from graftcode.com.
 */

export const GRAFT_HACKS_SLUG = "graft-hacks";

export const graftcode = {
  name: "Graftcode",
  url: "https://graftcode.com",
  portal: "https://portal.graftcode.com/",
  install: "iwr grft.dev/get | iex",
  gateway: "./gg --modules <your_backend_library>",
  community: [
    { label: "GitHub", href: "https://github.com/grft-dev", note: "Star and contribute" },
    { label: "Discord", href: "https://discord.gg/2tWb3BAE36", note: "Ask the Graftcode team" },
    { label: "X", href: "https://x.com/Graftcode", note: "Follow along" },
    {
      label: "LinkedIn",
      href: "https://www.linkedin.com/company/graftcode/",
      note: "Company updates",
    },
  ],
} as const;

/** Runtimes Graftcode connects in one process; shown in the ticker and around the orbit. */
export const graftLanguages = [
  "Python",
  ".NET",
  "Java",
  "Node.js",
  "Go",
  "Ruby",
  "PHP",
  "C++",
  "TypeScript",
  "Kotlin",
  "Perl",
  "Clojure",
] as const;

export const graftPackageManagers = [
  "npm",
  "PyPI",
  "Maven",
  "NuGet",
  "RubyGems",
  "Packagist",
  "Go Modules",
  "CPAN",
] as const;

export const graftStats = [
  { value: 70, prefix: "", suffix: "%", label: "Faster than a web service at runtime" },
  { value: 8, prefix: "1/", suffix: "", label: "The CPU of gRPC or REST for the same calls" },
  { value: 20, prefix: "", suffix: "", label: "Programming languages supported" },
  { value: 10, prefix: "", suffix: "", label: "Package managers supported" },
] as const;

export const graftFeatures = [
  {
    key: "C",
    title: "One-command connectivity",
    body: "One package manager command gets you an always up-to-date client for any remote service.",
  },
  {
    key: "T",
    title: "Automatic strong typing",
    body: "Strongly typed clients for every service, generated and refreshed for full IDE autocompletion.",
  },
  {
    key: "M",
    title: "MCP hosting, built in",
    body: "Spin up MCP or custom service endpoints instantly, from a laptop to the cloud.",
  },
  {
    key: "X",
    title: "Cross-language execution",
    body: "Run Python, .NET, Java, Node.js, Go or C++ modules side by side, in one process.",
  },
  {
    key: "S",
    title: "Monolith to microservice",
    body: "Switch where a call runs through configuration, not code. A real modular monolith.",
  },
  {
    key: "A",
    title: "Ready for AI",
    body: "Let AI build and refactor services without integration code, and save generation tokens.",
  },
] as const;

/** "How it works", as graftcode.com tells it, with what each step looks like in a terminal. */
export const graftSteps = [
  {
    title: "Run the gateway with your backend",
    body: "A lightweight Graftcode Gateway hosts your backend logic and exposes every public class and method, with the Graftcode Vision portal on top.",
    file: "terminal",
    lines: [
      { kind: "cmd", text: "./gg --modules ./orders-service" },
      { kind: "out", text: "✓ Graftcode Gateway running" },
      { kind: "out", text: "✓ Exposed OrderService · 6 public methods" },
      { kind: "ok", text: "→ Graftcode Vision ready" },
    ],
  },
  {
    title: "Generate your graft",
    body: "Copy one command for your package manager and import the service as a local dependency. No REST, gRPC or SDK client code, and it refreshes when the API evolves.",
    file: "terminal",
    lines: [
      { kind: "cmd", text: "npm install <orders-service-graft>" },
      { kind: "out", text: "✓ Graft generated in 41 ms" },
      { kind: "out", text: "✓ Typed client: OrderService, Order, Cart" },
      { kind: "ok", text: "→ added 1 package" },
    ],
  },
  {
    title: "Call any method, anywhere",
    body: "Import the classes you need and call methods through a strongly typed interface, free from whichever transport carries the call.",
    file: "checkout.ts",
    lines: [
      { kind: "code", text: 'import { OrderService } from "<orders-service-graft>";' },
      { kind: "code", text: "" },
      { kind: "code", text: "const order = await OrderService.place(cart);" },
      { kind: "ok", text: "// Python service, called like a local function" },
    ],
  },
] as const;

/** The "without" side of the code comparison: the plumbing Graftcode removes. */
export const plumbingCode = [
  "// orders.controller.ts",
  'router.post("/orders", validate(OrderDto), async (req, res) => {',
  "  try {",
  "    const order = await orders.place(req.body);",
  "    res.status(201).json(toOrderResponse(order));",
  "  } catch (e) { res.status(mapError(e)).json({ error: e.message }); }",
  "});",
  "",
  "// order.dto.ts · order-response.dto.ts · mappers.ts",
  "export class OrderDto { @IsArray() items!: ItemDto[]; /* … */ }",
  "",
  "// orders.client.ts",
  "export async function placeOrder(cart: Cart): Promise<Order> {",
  "  const res = await fetch(`${BASE_URL}/v2/orders`, {",
  '    method: "POST", headers: authHeaders(),',
  "    body: JSON.stringify(serialize(cart)),",
  "  });",
  "  if (!res.ok) throw await toApiError(res);",
  "  return deserialize(await res.json());",
  "}",
  "",
  "// + retries, versioning, OpenAPI spec, SDK release…",
] as const;

export const graftedCode = [
  'import { OrderService } from "<orders-service-graft>";',
  "",
  "const order = await OrderService.place(cart);",
] as const;

/** Section shortcuts, in the [K]ey style of graftcode.com's navigation. */
export const graftSections = [
  { key: "G", id: "graftcode", label: "Graftcode" },
  { key: "H", id: "how-it-works", label: "How it works" },
  { key: "T", id: "tracks", label: "Tracks" },
  { key: "P", id: "prizes", label: "Prizes" },
  { key: "S", id: "schedule", label: "Schedule" },
  { key: "F", id: "faqs", label: "FAQ" },
] as const;
