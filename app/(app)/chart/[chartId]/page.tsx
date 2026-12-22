import { notFound } from "next/navigation";
import { FamilyCanvas } from "@/components/chart/family-canvas";
import { requireUserId } from "@/lib/auth";
import { toFlowEdges, toFlowNodes } from "@/lib/flow-mappers";
import { getPrisma } from "@/lib/prisma";
import "@xyflow/react/dist/style.css";

export default async function ChartPage({
  params,
}: PageProps<"/chart/[chartId]">) {
  const userId = await requireUserId();
  const { chartId } = await params;
  const chart = await getPrisma().chart.findFirst({
    where: { id: chartId, userId },
    include: {
      people: { include: { lifeEvents: true, facts: true } },
      relationships: true,
    },
  });
  if (!chart) notFound();

  return (
    <main className="flex h-dvh flex-col overflow-hidden">
      <FamilyCanvas
        chartId={chart.id}
        chartName={chart.name}
        nodes={toFlowNodes(chart.people)}
        edges={toFlowEdges(chart.relationships)}
        members={chart.people.map((person) => ({
          id: person.id,
          name: person.name,
          photoData: person.photoData,
          birthDate: person.birthDate?.toISOString().slice(0, 10) ?? "",
          isLiving: person.isLiving,
          deathDate: person.deathDate?.toISOString().slice(0, 10) ?? "",
          biography: person.biography ?? "",
          events: person.lifeEvents.map((event) => ({
            id: event.id,
            title: event.title,
            date: event.date?.toISOString().slice(0, 10) ?? "",
            description: event.description ?? "",
          })),
          facts: person.facts.map((fact) => ({ id: fact.id, text: fact.text })),
        }))}
      />
    </main>
  );
}
