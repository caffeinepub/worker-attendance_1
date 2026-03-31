import { useAppContext } from "@/App";
import StatusBadge from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  useAllWorkers,
  useAttendanceByDate,
  useMarkAttendanceMutation,
} from "@/hooks/useQueries";
import { cn } from "@/lib/utils";
import { CalendarDays, ChevronRight, Loader2, Save } from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

const TODAY = new Date().toISOString().split("T")[0];

const STATUS_STYLES = {
  present:
    "data-[state=on]:bg-status-present-bg data-[state=on]:text-status-present data-[state=on]:border-status-present/30",
  late: "data-[state=on]:bg-status-late-bg data-[state=on]:text-status-late data-[state=on]:border-status-late/30",
  absent:
    "data-[state=on]:bg-status-absent-bg data-[state=on]:text-status-absent data-[state=on]:border-status-absent/30",
};

export default function MarkAttendance() {
  const { isAdmin } = useAppContext();
  const [selectedDate, setSelectedDate] = useState(TODAY);
  const [expandedNotes, setExpandedNotes] = useState<Set<string>>(new Set());
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingNotes, setSavingNotes] = useState<Set<string>>(new Set());

  const { data: workers = [], isLoading: workersLoading } = useAllWorkers();
  const { data: records = [], isLoading: recordsLoading } =
    useAttendanceByDate(selectedDate);
  const markMutation = useMarkAttendanceMutation();

  const attendanceMap = useMemo(
    () => new Map(records.map((r) => [r.workerId.toString(), r])),
    [records],
  );

  const toggleNote = (workerIdStr: string) => {
    setExpandedNotes((prev) => {
      const next = new Set(prev);
      if (next.has(workerIdStr)) {
        next.delete(workerIdStr);
      } else {
        next.add(workerIdStr);
      }
      return next;
    });
  };

  const handleStatusChange = async (workerId: bigint, value: string) => {
    const workerIdStr = workerId.toString();
    const status = value || null;
    const existingRecord = attendanceMap.get(workerIdStr);
    const note = existingRecord?.note ?? null;
    try {
      await markMutation.mutateAsync({
        workerId,
        date: selectedDate,
        status,
        note,
      });
    } catch {
      toast.error("Failed to save attendance");
    }
  };

  const handleSaveNote = async (workerId: bigint) => {
    const workerIdStr = workerId.toString();
    const note = noteDrafts[workerIdStr] ?? "";
    const existingRecord = attendanceMap.get(workerIdStr);
    const status = existingRecord?.status ?? null;
    setSavingNotes((prev) => new Set(prev).add(workerIdStr));
    try {
      await markMutation.mutateAsync({
        workerId,
        date: selectedDate,
        status: status as string | null,
        note: note.trim() || null,
      });
      setNoteDrafts((prev) => {
        const next = { ...prev };
        delete next[workerIdStr];
        return next;
      });
      toast.success("Note saved");
    } catch {
      toast.error("Failed to save note");
    } finally {
      setSavingNotes((prev) => {
        const next = new Set(prev);
        next.delete(workerIdStr);
        return next;
      });
    }
  };

  const isLoading = workersLoading || recordsLoading;

  return (
    <div className="p-6 max-w-4xl mx-auto" data-ocid="attendance.page">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground tracking-tight mb-1">
          Mark Attendance
        </h1>
        <p className="text-sm text-muted-foreground">
          Record daily attendance for all workers
        </p>
      </div>

      {/* Date picker */}
      <Card className="mb-6 shadow-xs border-border/60">
        <CardContent className="pt-5 pb-4">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-muted-foreground" />
              <Label htmlFor="attendance-date" className="text-sm font-medium">
                Date
              </Label>
            </div>
            <Input
              id="attendance-date"
              type="date"
              value={selectedDate}
              max={TODAY}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setExpandedNotes(new Set());
                setNoteDrafts({});
              }}
              className="w-44"
              data-ocid="attendance.date.input"
            />
            {selectedDate === TODAY && (
              <span className="text-xs text-primary font-medium bg-primary/10 px-2 py-0.5 rounded-full">
                Today
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Auth check */}
      {!isAdmin && (
        <Card className="mb-6 border-border/60 bg-muted/30">
          <CardContent className="py-4 text-center">
            <p className="text-sm text-muted-foreground">
              You need admin access to mark attendance.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Worker list */}
      {isLoading ? (
        <div className="space-y-3" data-ocid="attendance.loading_state">
          {["sk1", "sk2", "sk3", "sk4", "sk5"].map((k) => (
            <Skeleton key={k} className="h-20 w-full rounded-lg" />
          ))}
        </div>
      ) : workers.length === 0 ? (
        <Card className="border-dashed" data-ocid="attendance.empty_state">
          <CardContent className="py-12 text-center">
            <p className="text-sm text-muted-foreground">
              No workers found. Add workers first.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {workers.map((worker, idx) => {
            const workerIdStr = worker.id.toString();
            const record = attendanceMap.get(workerIdStr);
            const currentStatus = record?.status ?? "";
            const noteExpanded = expandedNotes.has(workerIdStr);
            const noteDraft = noteDrafts[workerIdStr];
            const noteValue =
              noteDraft !== undefined ? noteDraft : (record?.note ?? "");
            const isSavingNote = savingNotes.has(workerIdStr);

            return (
              <motion.div
                key={workerIdStr}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: idx * 0.03 }}
                data-ocid={`attendance.worker.item.${idx + 1}`}
              >
                <Card className="shadow-xs border-border/60">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4 flex-wrap">
                      {/* Worker info */}
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <span className="text-sm font-bold text-primary">
                            {worker.name.slice(0, 1).toUpperCase()}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-foreground">
                            {worker.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {worker.department}
                          </p>
                        </div>
                      </div>

                      {/* Status toggles */}
                      <div className="flex items-center gap-3 flex-wrap">
                        {currentStatus && (
                          <StatusBadge
                            status={currentStatus}
                            className="text-[11px]"
                          />
                        )}
                        <ToggleGroup
                          type="single"
                          value={currentStatus}
                          onValueChange={(v) =>
                            isAdmin && handleStatusChange(worker.id, v)
                          }
                          disabled={!isAdmin || markMutation.isPending}
                          className="gap-1"
                        >
                          <ToggleGroupItem
                            value="present"
                            className={cn(
                              "h-8 text-xs px-3",
                              STATUS_STYLES.present,
                            )}
                            data-ocid={`attendance.present.toggle.${idx + 1}`}
                          >
                            Present
                          </ToggleGroupItem>
                          <ToggleGroupItem
                            value="late"
                            className={cn(
                              "h-8 text-xs px-3",
                              STATUS_STYLES.late,
                            )}
                            data-ocid={`attendance.late.toggle.${idx + 1}`}
                          >
                            Late
                          </ToggleGroupItem>
                          <ToggleGroupItem
                            value="absent"
                            className={cn(
                              "h-8 text-xs px-3",
                              STATUS_STYLES.absent,
                            )}
                            data-ocid={`attendance.absent.toggle.${idx + 1}`}
                          >
                            Absent
                          </ToggleGroupItem>
                        </ToggleGroup>
                      </div>
                    </div>

                    {/* Note section */}
                    {isAdmin && (
                      <div className="mt-2">
                        <button
                          type="button"
                          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                          onClick={() => toggleNote(workerIdStr)}
                        >
                          <ChevronRight
                            className={cn(
                              "h-3.5 w-3.5 transition-transform duration-150",
                              noteExpanded && "rotate-90",
                            )}
                          />
                          {record?.note ? "Edit note" : "Add note"}
                          {record?.note && !noteExpanded && (
                            <span className="ml-1 text-muted-foreground/60 truncate max-w-[200px]">
                              — {record.note}
                            </span>
                          )}
                        </button>

                        {noteExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.15 }}
                            className="mt-2 flex gap-2"
                          >
                            <Textarea
                              value={noteValue}
                              onChange={(e) =>
                                setNoteDrafts((prev) => ({
                                  ...prev,
                                  [workerIdStr]: e.target.value,
                                }))
                              }
                              placeholder="Add a note..."
                              className="text-sm min-h-[60px] resize-none"
                              data-ocid={`attendance.note.input.${idx + 1}`}
                            />
                            <Button
                              size="sm"
                              variant="outline"
                              className="flex-shrink-0 h-8"
                              onClick={() => handleSaveNote(worker.id)}
                              disabled={isSavingNote}
                              data-ocid={`attendance.note.save_button.${idx + 1}`}
                            >
                              {isSavingNote ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Save className="h-3.5 w-3.5" />
                              )}
                            </Button>
                          </motion.div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
