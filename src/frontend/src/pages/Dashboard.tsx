import { useAppContext } from "@/App";
import StatusBadge from "@/components/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  type Worker,
  useAllWorkers,
  useAttendanceByDate,
  useAttendanceSummary,
  useMarkAttendanceMutation,
} from "@/hooks/useQueries";
import {
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  DollarSign,
  Pencil,
  Users,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

const TODAY = new Date().toISOString().split("T")[0];

const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function formatDate(dateStr: string) {
  const d = new Date(`${dateStr}T00:00:00`);
  return `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

const STATUS_OPTIONS = [
  {
    value: "present",
    label: "Present",
    className:
      "bg-status-present-bg text-status-present hover:bg-status-present-bg/80 border-status-present/30",
  },
  {
    value: "late",
    label: "Late",
    className:
      "bg-status-late-bg text-status-late hover:bg-status-late-bg/80 border-status-late/30",
  },
  {
    value: "absent",
    label: "Absent",
    className:
      "bg-status-absent-bg text-status-absent hover:bg-status-absent-bg/80 border-status-absent/30",
  },
];

interface SummaryCardProps {
  label: string;
  value: number | string;
  icon: React.ElementType;
  iconClassName: string;
  bgClassName: string;
  loading?: boolean;
  index: number;
}

function SummaryCard({
  label,
  value,
  icon: Icon,
  iconClassName,
  bgClassName,
  loading,
  index,
}: SummaryCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
    >
      <Card className="shadow-card border-border/60" data-ocid="dashboard.card">
        <CardContent className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                {label}
              </p>
              {loading ? (
                <Skeleton className="h-8 w-12" />
              ) : (
                <p className="text-3xl font-bold text-foreground tabular-nums">
                  {value}
                </p>
              )}
            </div>
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-lg ${bgClassName}`}
            >
              <Icon className={`h-5 w-5 ${iconClassName}`} />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export default function Dashboard() {
  const { isAdmin } = useAppContext();
  const [markWorker, setMarkWorker] = useState<Worker | null>(null);
  const [markDialogOpen, setMarkDialogOpen] = useState(false);

  const { data: workers = [], isLoading: workersLoading } = useAllWorkers();
  const { data: records = [], isLoading: recordsLoading } =
    useAttendanceByDate(TODAY);
  const { data: summary, isLoading: summaryLoading } =
    useAttendanceSummary(TODAY);
  const markMutation = useMarkAttendanceMutation();

  const attendanceMap = useMemo(
    () => new Map(records.map((r) => [r.workerId.toString(), r])),
    [records],
  );

  const todaysEarnings = useMemo(() => {
    if (workersLoading || recordsLoading) return null;
    return workers.reduce((sum, worker) => {
      const record = attendanceMap.get(worker.id.toString());
      const status = record?.status;
      if (status === "present" || status === "late") {
        return sum + worker.dailyRate;
      }
      return sum;
    }, 0);
  }, [workers, attendanceMap, workersLoading, recordsLoading]);

  const handleOpenMarkDialog = (worker: Worker) => {
    setMarkWorker(worker);
    setMarkDialogOpen(true);
  };

  const handleMark = async (status: string) => {
    if (!markWorker) return;
    try {
      await markMutation.mutateAsync({
        workerId: markWorker.id,
        date: TODAY,
        status,
        note: attendanceMap.get(markWorker.id.toString())?.note ?? null,
      });
      toast.success(`Marked ${markWorker.name} as ${status}`);
      setMarkDialogOpen(false);
    } catch {
      toast.error("Failed to mark attendance");
    }
  };

  const handleClearStatus = async () => {
    if (!markWorker) return;
    try {
      await markMutation.mutateAsync({
        workerId: markWorker.id,
        date: TODAY,
        status: null,
        note: null,
      });
      toast.success(`Cleared attendance for ${markWorker.name}`);
      setMarkDialogOpen(false);
    } catch {
      toast.error("Failed to clear attendance");
    }
  };

  const summaryLoaded = !summaryLoading && summary;
  const totalWorkers = workers.length;

  const earningsLoading = workersLoading || recordsLoading;
  const earningsValue =
    todaysEarnings !== null
      ? `Rs.${todaysEarnings.toLocaleString("en-IN", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
      : "\u2014";

  const summaryCards = [
    {
      label: "Total Workers",
      value: workersLoading ? "\u2014" : totalWorkers,
      icon: Users,
      iconClassName: "text-primary",
      bgClassName: "bg-primary/10",
      loading: workersLoading,
    },
    {
      label: "Present",
      value: summaryLoaded ? Number(summary.present) : "\u2014",
      icon: CheckCircle2,
      iconClassName: "text-status-present",
      bgClassName: "bg-status-present-bg",
      loading: summaryLoading,
    },
    {
      label: "Late",
      value: summaryLoaded ? Number(summary.late) : "\u2014",
      icon: Clock,
      iconClassName: "text-status-late",
      bgClassName: "bg-status-late-bg",
      loading: summaryLoading,
    },
    {
      label: "Absent",
      value: summaryLoaded ? Number(summary.absent) : "\u2014",
      icon: XCircle,
      iconClassName: "text-status-absent",
      bgClassName: "bg-status-absent-bg",
      loading: summaryLoading,
    },
    {
      label: "Unmarked",
      value: summaryLoaded ? Number(summary.unmarked) : "\u2014",
      icon: Circle,
      iconClassName: "text-status-unmarked",
      bgClassName: "bg-status-unmarked-bg",
      loading: summaryLoading,
    },
    {
      label: "Today's Earnings",
      value: earningsLoading ? "\u2014" : earningsValue,
      icon: DollarSign,
      iconClassName: "text-emerald-600",
      bgClassName: "bg-emerald-500/10",
      loading: earningsLoading,
    },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto" data-ocid="dashboard.page">
      {/* Date header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 text-muted-foreground mb-1">
          <CalendarDays className="h-4 w-4" />
          <span className="text-sm font-medium">Today</span>
        </div>
        <h1 className="text-2xl font-bold text-foreground tracking-tight">
          {formatDate(TODAY)}
        </h1>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        {summaryCards.map((card, i) => (
          <SummaryCard key={card.label} {...card} index={i} />
        ))}
      </div>

      {/* Worker attendance list */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-foreground">
            Today&apos;s Attendance
          </h2>
          {isAdmin && (
            <Badge variant="outline" className="text-xs text-muted-foreground">
              Click a worker to update status
            </Badge>
          )}
        </div>

        {workersLoading || recordsLoading ? (
          <div className="space-y-2" data-ocid="dashboard.loading_state">
            {["sk1", "sk2", "sk3", "sk4", "sk5"].map((k) => (
              <Skeleton key={k} className="h-14 w-full rounded-lg" />
            ))}
          </div>
        ) : workers.length === 0 ? (
          <Card className="border-dashed" data-ocid="dashboard.empty_state">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <Users className="h-10 w-10 text-muted-foreground/40 mb-3" />
              <p className="text-sm font-medium text-muted-foreground">
                No workers found
              </p>
              <p className="text-xs text-muted-foreground/70 mt-1">
                Add workers to start tracking attendance
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {workers.map((worker, idx) => {
              const record = attendanceMap.get(worker.id.toString());
              const status = record?.status;
              return (
                <motion.div
                  key={worker.id.toString()}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.2, delay: idx * 0.03 }}
                  data-ocid={`dashboard.worker.item.${idx + 1}`}
                >
                  <Card className="shadow-xs border-border/60 hover:shadow-card transition-shadow">
                    <CardContent className="flex items-center justify-between py-3 px-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <span className="text-xs font-bold text-primary">
                            {worker.name.slice(0, 1).toUpperCase()}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">
                            {worker.name}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {worker.department}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-xs text-muted-foreground tabular-nums hidden sm:inline">
                          Rs.{worker.dailyRate.toFixed(2)}/day
                        </span>
                        <StatusBadge status={status} />
                        {isAdmin && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-foreground"
                            onClick={() => handleOpenMarkDialog(worker)}
                            data-ocid={`dashboard.mark.open_modal_button.${idx + 1}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Mark attendance dialog */}
      <Dialog open={markDialogOpen} onOpenChange={setMarkDialogOpen}>
        <DialogContent className="max-w-sm" data-ocid="dashboard.mark.dialog">
          <DialogHeader>
            <DialogTitle>Mark Attendance</DialogTitle>
            <DialogDescription>
              Set attendance status for <strong>{markWorker?.name}</strong>{" "}
              today.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-3 gap-2 mt-2">
            {STATUS_OPTIONS.map((opt) => (
              <Button
                key={opt.value}
                variant="outline"
                className={opt.className}
                onClick={() => handleMark(opt.value)}
                disabled={markMutation.isPending}
                data-ocid={`dashboard.mark.${opt.value}_button`}
              >
                {opt.label}
              </Button>
            ))}
          </div>
          {attendanceMap.get(markWorker?.id.toString() ?? "") && (
            <Button
              variant="ghost"
              className="w-full text-muted-foreground text-sm mt-1"
              onClick={handleClearStatus}
              disabled={markMutation.isPending}
              data-ocid="dashboard.mark.cancel_button"
            >
              Clear Status
            </Button>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
