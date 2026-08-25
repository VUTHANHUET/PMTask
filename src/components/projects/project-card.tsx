import Link from "next/link";
import { Card } from "@/components/ui";
import { ProgressBar } from "./progress-bar";
import type { ProjectListItem } from "@/lib/data/projects";

export function ProjectCard({ project }: { project: ProjectListItem }) {
  const percent =
    project.totalTasks === 0
      ? 0
      : Math.round((project.completedTasks / project.totalTasks) * 100);

  return (
    <Link href={`/projects/${project.id}`}>
      <Card className="h-full transition-shadow hover:shadow-md">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="font-semibold text-ink">{project.name}</h2>
          {project.code && (
            <span className="shrink-0 text-xs text-gray-2">{project.code}</span>
          )}
        </div>
        {project.partnerName && (
          <p className="mb-3 text-sm text-gray-1">Đối tác: {project.partnerName}</p>
        )}
        <ProgressBar percent={percent} />
        <p className="mt-2 text-xs text-gray-2">
          {project.completedTasks}/{project.totalTasks} task hoàn thành ({percent}%)
        </p>
      </Card>
    </Link>
  );
}
