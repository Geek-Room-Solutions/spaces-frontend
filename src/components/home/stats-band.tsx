import { Container } from "@/components/ui/container";

const STATS = [
  { value: "150K+", label: "Builders in the community" },
  { value: "80+", label: "Events run since 2021" },
  { value: "500+", label: "Companies in our hackathons" },
  { value: "1000+", label: "College reach globally" },
];

/** Big numbers, quiet labels. */
export function StatsBand() {
  return (
    <section aria-label="Geek Room in numbers" className="pt-24 sm:pt-32">
      <Container>
        <dl className="reveal grid grid-cols-2 gap-y-10 lg:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="text-center">
              <dd className="text-paper text-5xl font-semibold tracking-[-0.05em] sm:text-6xl">
                {s.value}
              </dd>
              <dt className="text-subtle mt-2 text-sm">{s.label}</dt>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}
