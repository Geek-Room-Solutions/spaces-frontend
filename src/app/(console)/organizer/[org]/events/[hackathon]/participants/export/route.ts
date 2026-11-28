import { siteConfig } from "@/config/site";
import { countryName } from "@/lib/countries";
import { csvResponse, toCsv } from "@/lib/csv";
import { can, getHackathonAccess } from "@/server/access";
import { exportParticipants, parseParticipantFilters } from "@/server/console/participants";
import { getRegistrationQuestions } from "@/server/registrations";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ org: string; hackathon: string }> },
) {
  const { org, hackathon: id } = await params;
  const access = await getHackathonAccess(id);
  if (!access || access.org.id !== org) return new Response("Not found", { status: 404 });
  // Contact details leave the platform here, so it needs the participants responsibility.
  if (!can(access, "participants")) return new Response("Forbidden", { status: 403 });

  const filters = parseParticipantFilters(new URL(request.url).searchParams);
  const [rows, questions] = await Promise.all([
    exportParticipants(id, filters),
    getRegistrationQuestions(id),
  ]);
  const csv = toCsv(
    [
      "Name",
      "Email",
      "Phone",
      "College / Company",
      "Role",
      "Graduation year",
      "Degree",
      "Job title",
      "Gender",
      "Team",
      "Review",
      "Referral",
      "City",
      "Country",
      "GitHub",
      "LinkedIn",
      "Portfolio",
      "Skills",
      "Resume",
      "Checked in at",
      "Registered at",
      ...questions.map((q) => q.label),
    ],
    rows.map((r) => [
      r.name,
      r.email,
      r.phone,
      r.organisation,
      r.role,
      r.graduationYear,
      r.degree,
      r.jobTitle,
      r.gender,
      r.team,
      r.review,
      r.referral,
      r.city,
      countryName(r.country) ?? "",
      r.githubUrl,
      r.linkedinUrl,
      r.portfolioUrl,
      r.skills.join(", "),
      // Opens for signed-in organizers with the participants permission only.
      r.hasResume ? `${siteConfig.url}/api/resumes/${r.userId}?event=${id}` : "",
      r.checkedInAt?.toISOString(),
      r.registeredAt.toISOString(),
      ...questions.map((q) => r.answers[q.id]),
    ]),
  );
  return csvResponse(`${access.hackathon.slug}-participants.csv`, csv);
}
