import StatusBadge from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAllAttendanceRecords, useAllWorkers } from "@/hooks/useQueries";
import { cn } from "@/lib/utils";
import {
  ArrowUpDown,
  CalendarDays,
  FileText,
  History as HistoryIcon,
} from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";

type SortKey = "date" | "worker" | "status";
type SortDir = "asc" | "desc";

export default function History() {
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [filterWorkerId, setFilterWorkerId] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const { data: workers = [], isLoading: workersLoading } = useAllWorkers();
  const { data: records = [], isLoading: recordsLoading } =
    useAllAttendanceRecords();

  const workerMap = useMemo(
    () => new Map(workers.map((w) => [w.id.toString(), w])),
    [workers],
  );

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "date" ? "desc" : "asc");
    }
  };

  const filteredRecords = useMemo(() => {
    let list = [...records];

    if (filterDateFrom) list = list.filter((r) => r.date >= filterDateFrom);
    if (filterDateTo) list = list.filter((r) => r.date <= filterDateTo);
    if (filterWorkerId !== "all") {
      list = list.filter((r) => r.workerId.toString() === filterWorkerId);
    }

    list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "date") {
        cmp = a.date.localeCompare(b.date);
      } else if (sortKey === "worker") {
        const nameA = workerMap.get(a.workerId.toString())?.name ?? "";
        const nameB = workerMap.get(b.workerId.toString())?.name ?? "";
        cmp = nameA.localeCompare(nameB);
      } else if (sortKey === "status") {
        cmp = (a.status ?? "unmarked").localeCompare(b.status ?? "unmarked");
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    return list;
  }, [
    records,
    filterDateFrom,
    filterDateTo,
    filterWorkerId,
    sortKey,
    sortDir,
    workerMap,
  ]);

  const isLoading = workersLoading || recordsLoading;

  function SortButton({ label, col }: { label: string; col: SortKey }) {
    return (
      <button
        type="button"
        className={cn(
          "flex items-center gap-1 hover:text-foreground transition-colors",
          sortKey === col
            ? "text-foreground font-semibold"
            : "text-muted-foreground",
        )}
        onClick={() => handleSort(col)}
      >
        {label}
        <ArrowUpDown
          className={cn(
            "h-3.5 w-3.5",
            sortKey === col ? "text-primary" : "text-muted-foreground/50",
          )}
        />
      </button>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto" data-ocid="history.page">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground tracking-tight mb-1">
          History
        </h1>
        <p className="text-sm text-muted-foreground">
          Browse all attendance records
        </p>
      </div>

      {/* Filters */}
      <Card className="mb-5 shadow-xs border-border/60">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-2">
            <CalendarDays className="h-4 w-4" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">From Date</Label>
              <Input
                type="date"
                value={filterDateFrom}
                onChange={(e) => setFilterDateFrom(e.target.value)}
                data-ocid="history.filter.date.input"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">To Date</Label>
              <Input
                type="date"
                value={filterDateTo}
                onChange={(e) => setFilterDateTo(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Worker</Label>
              <Select value={filterWorkerId} onValueChange={setFilterWorkerId}>
                <SelectTrigger data-ocid="history.filter.worker.select">
                  <SelectValue placeholder="All workers" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Workers</SelectItem>
                  {workers.map((w) => (
                    <SelectItem key={w.id.toString()} value={w.id.toString()}>
                      {w.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => {
                  setFilterDateFrom("");
                  setFilterDateTo("");
                  setFilterWorkerId("all");
                }}
                data-ocid="history.filter.cancel_button"
              >
                Clear Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results info */}
      {!isLoading && (
        <div className="flex items-center gap-2 mb-3">
          <FileText className="h-3.5 w-3.5 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            {filteredRecords.length} record
            {filteredRecords.length !== 1 ? "s" : ""}
            {records.length !== filteredRecords.length &&
              ` (filtered from ${records.length})`}
          </p>
        </div>
      )}

      {/* Table */}
      {isLoading ? (
        <div className="space-y-2" data-ocid="history.loading_state">
          {["sk1", "sk2", "sk3", "sk4", "sk5", "sk6", "sk7", "sk8"].map((k) => (
            <Skeleton key={k} className="h-12 w-full rounded" />
          ))}
        </div>
      ) : filteredRecords.length === 0 ? (
        <Card className="border-dashed" data-ocid="history.empty_state">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <HistoryIcon className="h-10 w-10 text-muted-foreground/40 mb-3" />
            <p className="text-sm font-medium text-muted-foreground">
              {records.length === 0
                ? "No attendance records yet"
                : "No records match your filters"}
            </p>
            <p className="text-xs text-muted-foreground/70 mt-1">
              {records.length === 0
                ? "Start marking attendance to see records here"
                : "Try adjusting your date range or worker filter"}
            </p>
          </CardContent>
        </Card>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
        >
          <Card
            className="shadow-card border-border/60"
            data-ocid="history.table"
          >
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-10 text-center text-xs">#</TableHead>
                  <TableHead>
                    <SortButton label="Worker" col="worker" />
                  </TableHead>
                  <TableHead className="hidden sm:table-cell">
                    Department
                  </TableHead>
                  <TableHead>
                    <SortButton label="Date" col="date" />
                  </TableHead>
                  <TableHead>
                    <SortButton label="Status" col="status" />
                  </TableHead>
                  <TableHead className="hidden md:table-cell text-right">
                    Earnings
                  </TableHead>
                  <TableHead className="hidden md:table-cell">Note</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRecords.map((record, idx) => {
                  const worker = workerMap.get(record.workerId.toString());
                  const isPaid =
                    record.status === "present" || record.status === "late";
                  const earnings =
                    isPaid && worker
                      ? `Rs.${worker.dailyRate.toFixed(2)}`
                      : "\u2014";
                  return (
                    <TableRow
                      key={`${record.workerId}-${record.date}`}
                      className="hover:bg-muted/30"
                      data-ocid={`history.item.${idx + 1}`}
                    >
                      <TableCell className="text-center text-muted-foreground text-xs">
                        {idx + 1}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                            <span className="text-[10px] font-bold text-primary">
                              {(worker?.name ?? "?").slice(0, 1).toUpperCase()}
                            </span>
                          </div>
                          <span className="text-sm font-medium">
                            {worker?.name ?? (
                              <span className="text-muted-foreground italic">
                                Unknown
                              </span>
                            )}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <span className="text-sm text-muted-foreground">
                          {worker?.department ?? "\u2014"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm tabular-nums">
                          {record.date}
                        </span>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={record.status} />
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-right">
                        <span
                          className={cn(
                            "text-sm tabular-nums font-medium",
                            isPaid
                              ? "text-emerald-600"
                              : "text-muted-foreground/40",
                          )}
                        >
                          {earnings}
                        </span>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {record.note ? (
                          <span className="text-xs text-muted-foreground line-clamp-1 max-w-[200px]">
                            {record.note}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground/40">
                            \u2014
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
