import { cn } from "@/lib/utils";

type StatusKey = "present" | "late" | "absent" | "unmarked";

const statusConfig: Record<StatusKey, { label: string; className: string }> = {
  present: {
    label: "Present",
    className:
      "bg-status-present-bg text-status-present border border-status-present/20",
  },
  late: {
    label: "Late",
    className:
      "bg-status-late-bg text-status-late border border-status-late/20",
  },
  absent: {
    label: "Absent",
    className:
      "bg-status-absent-bg text-status-absent border border-status-absent/20",
  },
  unmarked: {
    label: "Unmarked",
    className:
      "bg-status-unmarked-bg text-status-unmarked border border-status-unmarked/20",
  },
};

interface StatusBadgeProps {
  status?: string | null;
  className?: string;
}

export default function StatusBadge({ status, className }: StatusBadgeProps) {
  const key = (status as StatusKey) || "unmarked";
  const config = statusConfig[key] ?? statusConfig.unmarked;

  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold",
        config.className,
        className,
      )}
    >
      {config.label}
    </span>
  );
}
