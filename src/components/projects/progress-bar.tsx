import { cn } from "@/lib/utils/cn";

export function ProgressBar({
  percent,
  className,
}: {
  percent: number;
  className?: string;
}) {
  const clamped = Math.min(100, Math.max(0, percent));

  return (
    <div className={cn("h-2.5 w-full overflow-hidden rounded-full bg-gray-3/60 p-0.5", className)}>
      <div
        className="h-full rounded-full transition-all duration-500 ease-out shadow-xs"
        style={{
          width: `${clamped}%`,
          background: "linear-gradient(to right, #EE0033 0%, #F59E0B 50%, #10B981 100%)",
          backgroundSize: clamped > 0 ? `${(100 / clamped) * 100}% 100%` : "100% 100%",
          backgroundRepeat: "no-repeat",
        }}
      />
    </div>
  );
}
