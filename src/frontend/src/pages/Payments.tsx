import { useAppContext } from "@/App";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  type AdvancePayment,
  type Loan,
  useAddAdvanceMutation,
  useAddLoanMutation,
  useAllAdvances,
  useAllLoans,
  useAllWorkers,
} from "@/hooks/useQueries";
import { cn } from "@/lib/utils";
import { Banknote, Loader2, TrendingUp, Wallet } from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

const TODAY = new Date().toISOString().split("T")[0];

type TransactionItem =
  | (AdvancePayment & { type: "advance" })
  | (Loan & { type: "loan" });

function formatINR(amount: number) {
  return `Rs.${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function Payments() {
  const { isAdmin } = useAppContext();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogType, setDialogType] = useState<"advance" | "loan">("advance");
  const [selectedWorkerId, setSelectedWorkerId] = useState<bigint | null>(null);
  const [formAmount, setFormAmount] = useState("");
  const [formDate, setFormDate] = useState(TODAY);
  const [formNote, setFormNote] = useState("");

  const { data: workers = [], isLoading: workersLoading } = useAllWorkers();
  const { data: advances = [], isLoading: advancesLoading } = useAllAdvances();
  const { data: loans = [], isLoading: loansLoading } = useAllLoans();

  const addAdvanceMutation = useAddAdvanceMutation();
  const addLoanMutation = useAddLoanMutation();

  const isLoading = workersLoading || advancesLoading || loansLoading;
  const isPending = addAdvanceMutation.isPending || addLoanMutation.isPending;

  const workerMap = useMemo(
    () => new Map(workers.map((w) => [w.id.toString(), w])),
    [workers],
  );

  const advancesByWorker = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of advances) {
      const key = a.workerId.toString();
      map.set(key, (map.get(key) ?? 0) + a.amount);
    }
    return map;
  }, [advances]);

  const loansByWorker = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of loans) {
      const key = l.workerId.toString();
      map.set(key, (map.get(key) ?? 0) + l.amount);
    }
    return map;
  }, [loans]);

  const totalAdvances = useMemo(
    () => advances.reduce((s, a) => s + a.amount, 0),
    [advances],
  );

  const totalLoans = useMemo(
    () => loans.reduce((s, l) => s + l.amount, 0),
    [loans],
  );

  const recentTransactions = useMemo((): TransactionItem[] => {
    const combined: TransactionItem[] = [
      ...advances.map((a) => ({ ...a, type: "advance" as const })),
      ...loans.map((l) => ({ ...l, type: "loan" as const })),
    ];
    combined.sort((a, b) => b.date.localeCompare(a.date));
    return combined.slice(0, 30);
  }, [advances, loans]);

  const selectedWorker = selectedWorkerId
    ? workerMap.get(selectedWorkerId.toString())
    : null;

  const handleOpenDialog = (type: "advance" | "loan", workerId: bigint) => {
    setDialogType(type);
    setSelectedWorkerId(workerId);
    setFormAmount("");
    setFormDate(TODAY);
    setFormNote("");
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!selectedWorkerId || !formAmount) return;
    const amount = Number.parseFloat(formAmount);
    if (Number.isNaN(amount) || amount <= 0) return;
    try {
      if (dialogType === "advance") {
        await addAdvanceMutation.mutateAsync({
          workerId: selectedWorkerId,
          amount,
          date: formDate,
          note: formNote.trim(),
        });
        toast.success("Advance payment recorded");
      } else {
        await addLoanMutation.mutateAsync({
          workerId: selectedWorkerId,
          amount,
          date: formDate,
          note: formNote.trim(),
        });
        toast.success("Loan recorded");
      }
      setDialogOpen(false);
    } catch {
      toast.error("Failed to save payment");
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto" data-ocid="payments.page">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground tracking-tight mb-1">
          Payments
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage advance payments &amp; loans
        </p>
      </div>

      {/* Summary stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0 }}
        >
          <Card
            className="shadow-card border-border/60"
            data-ocid="payments.total_advances.card"
          >
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                    Total Advances Given
                  </p>
                  {isLoading ? (
                    <Skeleton className="h-8 w-28" />
                  ) : (
                    <p className="text-2xl font-bold text-foreground tabular-nums">
                      {formatINR(totalAdvances)}
                    </p>
                  )}
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <Banknote className="h-5 w-5 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.05 }}
        >
          <Card
            className="shadow-card border-border/60"
            data-ocid="payments.total_loans.card"
          >
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                    Total Loans Given
                  </p>
                  {isLoading ? (
                    <Skeleton className="h-8 w-28" />
                  ) : (
                    <p className="text-2xl font-bold text-foreground tabular-nums">
                      {formatINR(totalLoans)}
                    </p>
                  )}
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10">
                  <TrendingUp className="h-5 w-5 text-amber-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Worker overview table */}
      <div className="mb-8">
        <h2 className="text-base font-semibold text-foreground mb-3">
          Worker Overview
        </h2>

        {isLoading ? (
          <div className="space-y-2" data-ocid="payments.loading_state">
            {["sk1", "sk2", "sk3", "sk4", "sk5"].map((k) => (
              <Skeleton key={k} className="h-12 w-full rounded" />
            ))}
          </div>
        ) : workers.length === 0 ? (
          <Card className="border-dashed" data-ocid="payments.empty_state">
            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
              <Wallet className="h-10 w-10 text-muted-foreground/40 mb-3" />
              <p className="text-sm font-medium text-muted-foreground">
                No workers found
              </p>
              <p className="text-xs text-muted-foreground/70 mt-1">
                Add workers to manage their payments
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
              data-ocid="payments.table"
            >
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-12 text-center">#</TableHead>
                    <TableHead>Worker</TableHead>
                    <TableHead className="hidden sm:table-cell">
                      Department
                    </TableHead>
                    <TableHead className="text-right">Advances (Rs.)</TableHead>
                    <TableHead className="text-right">Loans (Rs.)</TableHead>
                    {isAdmin && (
                      <TableHead className="text-right w-44">Actions</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {workers.map((worker, idx) => {
                    const workerKey = worker.id.toString();
                    const totalAdvW = advancesByWorker.get(workerKey) ?? 0;
                    const totalLoanW = loansByWorker.get(workerKey) ?? 0;
                    return (
                      <TableRow
                        key={workerKey}
                        className="hover:bg-muted/30"
                        data-ocid={`payments.item.${idx + 1}`}
                      >
                        <TableCell className="text-center text-muted-foreground text-sm">
                          {idx + 1}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                              <span className="text-xs font-bold text-primary">
                                {worker.name.slice(0, 1).toUpperCase()}
                              </span>
                            </div>
                            <span className="font-medium text-sm">
                              {worker.name}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          <span className="text-sm text-muted-foreground">
                            {worker.department}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <span className="text-sm tabular-nums font-medium text-primary">
                            {formatINR(totalAdvW)}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <span className="text-sm tabular-nums font-medium text-amber-600">
                            {formatINR(totalLoanW)}
                          </span>
                        </TableCell>
                        {isAdmin && (
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-xs gap-1 border-primary/30 text-primary hover:bg-primary/10 hover:text-primary"
                                onClick={() =>
                                  handleOpenDialog("advance", worker.id)
                                }
                                data-ocid={`payments.advance.open_modal_button.${idx + 1}`}
                              >
                                <Banknote className="h-3 w-3" />
                                Advance
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-xs gap-1 border-amber-500/30 text-amber-600 hover:bg-amber-500/10 hover:text-amber-600"
                                onClick={() =>
                                  handleOpenDialog("loan", worker.id)
                                }
                                data-ocid={`payments.loan.open_modal_button.${idx + 1}`}
                              >
                                <TrendingUp className="h-3 w-3" />
                                Loan
                              </Button>
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </Card>
          </motion.div>
        )}
      </div>

      {/* Recent Transactions */}
      {recentTransactions.length > 0 && (
        <div>
          <h2 className="text-base font-semibold text-foreground mb-3">
            Recent Transactions
          </h2>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2, delay: 0.1 }}
          >
            <Card
              className="shadow-card border-border/60"
              data-ocid="payments.transactions.table"
            >
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-10 text-center text-xs">
                      #
                    </TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Worker</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="hidden md:table-cell">Note</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentTransactions.map((txn, idx) => {
                    const worker = workerMap.get(txn.workerId.toString());
                    return (
                      <TableRow
                        key={`${txn.type}-${txn.id.toString()}`}
                        className="hover:bg-muted/30"
                        data-ocid={`payments.transactions.item.${idx + 1}`}
                      >
                        <TableCell className="text-center text-muted-foreground text-xs">
                          {idx + 1}
                        </TableCell>
                        <TableCell>
                          <span className="text-sm tabular-nums">
                            {txn.date}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm font-medium">
                            {worker?.name ?? (
                              <span className="text-muted-foreground italic">
                                Unknown
                              </span>
                            )}
                          </span>
                        </TableCell>
                        <TableCell>
                          {txn.type === "advance" ? (
                            <Badge className="bg-primary/10 text-primary border-0 hover:bg-primary/10 text-xs">
                              Advance
                            </Badge>
                          ) : (
                            <Badge className="bg-amber-500/10 text-amber-600 border-0 hover:bg-amber-500/10 text-xs">
                              Loan
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <span
                            className={cn(
                              "text-sm tabular-nums font-medium",
                              txn.type === "advance"
                                ? "text-primary"
                                : "text-amber-600",
                            )}
                          >
                            {formatINR(txn.amount)}
                          </span>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          {txn.note ? (
                            <span className="text-xs text-muted-foreground line-clamp-1 max-w-[200px]">
                              {txn.note}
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
        </div>
      )}

      {/* Add Payment Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-sm" data-ocid="payments.add.dialog">
          <DialogHeader>
            <DialogTitle>
              {dialogType === "advance" ? "Add Advance Payment" : "Add Loan"}
            </DialogTitle>
            <DialogDescription>
              For <strong>{selectedWorker?.name ?? "worker"}</strong>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="payment-amount">Amount (Rs.)</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-medium pointer-events-none">
                  Rs.
                </span>
                <Input
                  id="payment-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={formAmount}
                  onChange={(e) => setFormAmount(e.target.value)}
                  className="pl-7"
                  data-ocid="payments.add.amount.input"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="payment-date">Date</Label>
              <Input
                id="payment-date"
                type="date"
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                data-ocid="payments.add.date.input"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="payment-note">
                Note{" "}
                <span className="text-muted-foreground font-normal text-xs">
                  (optional)
                </span>
              </Label>
              <Textarea
                id="payment-note"
                placeholder="Add a note..."
                value={formNote}
                onChange={(e) => setFormNote(e.target.value)}
                rows={2}
                data-ocid="payments.add.note.input"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
              data-ocid="payments.add.cancel_button"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={
                !formAmount || Number.parseFloat(formAmount) <= 0 || isPending
              }
              data-ocid="payments.add.submit_button"
            >
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {dialogType === "advance" ? "Record Advance" : "Record Loan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
