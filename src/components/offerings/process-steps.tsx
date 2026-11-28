import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { DarkStage } from "@/components/ui/dark-stage";
import { processSteps } from "@/content/offerings";

/**
 * "How it runs" on an always-dark stage (the `dark` class pins the tokens), shared by the
 * offerings index and every offering page.
 */
export function ProcessSteps() {
  return (
    <DarkStage>
      <Container>
        <SectionHeading
          eyebrow="How it runs"
          title="Four steps."
          highlight="Every format."
          description="The same playbook behind every Geek Room program, from a meetup to a national finale."
        />
        <ol className="mt-16 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {processSteps.map((step, i) => (
            <li
              key={step.title}
              className="reveal border-line rounded-[28px] border bg-white/[0.04] p-7"
            >
              <span className="bg-orange grid size-10 place-items-center rounded-full text-sm font-semibold text-white">
                {i + 1}
              </span>
              <h3 className="text-paper mt-8 text-xl font-semibold tracking-[-0.025em]">
                {step.title}
              </h3>
              <p className="text-muted mt-2 text-[15px] leading-relaxed">{step.description}</p>
            </li>
          ))}
        </ol>
      </Container>
    </DarkStage>
  );
}
