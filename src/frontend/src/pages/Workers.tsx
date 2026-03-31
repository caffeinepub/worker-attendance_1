import { useAppContext } from "@/App";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
import {
  type Worker,
  useAddWorkerMutation,
  useAllWorkers,
  useRemoveWorkerMutation,
  useUpdateWorkerMutation,
} from "@/hooks/useQueries";
import { Loader2, Pencil, Plus, Search, Trash2, Users } from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

export default function Workers() {
  const { isAdmin } = useAppContext();
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [editWorker, setEditWorker] = useState<Worker | null>(null);
  const [deleteWorker, setDeleteWorker] = useState<Worker | null>(null);
  const [formName, setFormName] = useState("");
  const [formDept, setFormDept] = useState("");
  const [formRate, setFormRate] = useState("");

  const { data: workers = [], isLoading } = useAllWorkers();
  const addMutation = useAddWorkerMutation();
  const updateMutation = useUpdateWorkerMutation();
  const removeMutation = useRemoveWorkerMutation();

  const filteredWorkers = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return workers;
    return workers.filter(
      (w) =>
        w.name.toLowerCase().includes(q) ||
        w.department.toLowerCase().includes(q),
    );
  }, [workers, search]);

  const openAdd = () => {
    setFormName("");
    setFormDept("");
    setFormRate("");
    setAddOpen(true);
  };

  const openEdit = (worker: Worker) => {
    setFormName(worker.name);
    setFormDept(worker.department);
    setFormRate(worker.dailyRate.toString());
    setEditWorker(worker);
  };

  const handleAdd = async () => {
    if (!formName.trim() || !formDept.trim()) return;
    try {
      await addMutation.mutateAsync({
        name: formName.trim(),
        department: formDept.trim(),
        dailyRate: Number.parseFloat(formRate) || 0,
      });
      toast.success(`Worker "${formName}" added successfully`);
      setAddOpen(false);
    } catch {
      toast.error("Failed to add worker");
    }
  };

  const handleUpdate = async () => {
    if (!editWorker || !formName.trim() || !formDept.trim()) return;
    try {
      await updateMutation.mutateAsync({
        workerId: editWorker.id,
        name: formName.trim(),
        department: formDept.trim(),
        dailyRate: Number.parseFloat(formRate) || 0,
      });
      toast.success("Worker updated successfully");
      setEditWorker(null);
    } catch {
      toast.error("Failed to update worker");
    }
  };

  const handleDelete = async () => {
    if (!deleteWorker) return;
    try {
      await removeMutation.mutateAsync(deleteWorker.id);
      toast.success(`Worker "${deleteWorker.name}" removed`);
      setDeleteWorker(null);
    } catch {
      toast.error("Failed to remove worker");
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto" data-ocid="workers.page">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground tracking-tight mb-1">
          Workers
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage your workforce roster
        </p>
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4 mb-5 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            data-ocid="workers.search.input"
          />
        </div>
        <div className="flex flex-col items-end gap-1">
          <Button
            onClick={isAdmin ? openAdd : undefined}
            className="gap-2"
            disabled={!isAdmin}
            title={!isAdmin ? "Log in as admin to add workers" : undefined}
            data-ocid="workers.add.open_modal_button"
          >
            <Plus className="h-4 w-4" />
            Add Worker
          </Button>
          {!isAdmin && (
            <p className="text-xs text-muted-foreground">
              Log in as admin to add workers
            </p>
          )}
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="space-y-2" data-ocid="workers.loading_state">
          {["sk1", "sk2", "sk3", "sk4", "sk5"].map((k) => (
            <Skeleton key={k} className="h-12 w-full rounded" />
          ))}
        </div>
      ) : filteredWorkers.length === 0 ? (
        <Card className="border-dashed" data-ocid="workers.empty_state">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <Users className="h-10 w-10 text-muted-foreground/40 mb-3" />
            <p className="text-sm font-medium text-muted-foreground">
              {search ? "No workers match your search" : "No workers added yet"}
            </p>
            {!search && (
              <div className="flex flex-col items-center gap-1 mt-3">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1"
                  onClick={isAdmin ? openAdd : undefined}
                  disabled={!isAdmin}
                  title={
                    !isAdmin ? "Log in as admin to add workers" : undefined
                  }
                >
                  <Plus className="h-3.5 w-3.5" /> Add first worker
                </Button>
                {!isAdmin && (
                  <p className="text-xs text-muted-foreground">
                    Log in as admin to add workers
                  </p>
                )}
              </div>
            )}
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
            data-ocid="workers.table"
          >
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-12 text-center">#</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead className="text-right">Daily Rate</TableHead>
                  {isAdmin && (
                    <TableHead className="text-right w-24">Actions</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredWorkers.map((worker, idx) => (
                  <TableRow
                    key={worker.id.toString()}
                    className="hover:bg-muted/30"
                    data-ocid={`workers.item.${idx + 1}`}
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
                    <TableCell>
                      <span className="text-sm text-muted-foreground">
                        {worker.department}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <span className="text-sm font-medium tabular-nums text-foreground">
                        Rs.{worker.dailyRate.toFixed(2)}
                      </span>
                    </TableCell>
                    {isAdmin && (
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-foreground"
                            onClick={() => openEdit(worker)}
                            data-ocid={`workers.edit.open_modal_button.${idx + 1}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                            onClick={() => setDeleteWorker(worker)}
                            data-ocid={`workers.delete.open_modal_button.${idx + 1}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </motion.div>
      )}

      {/* Add Worker Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-sm" data-ocid="workers.add.dialog">
          <DialogHeader>
            <DialogTitle>Add Worker</DialogTitle>
            <DialogDescription>
              Add a new worker to the roster.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="add-name">Full Name</Label>
              <Input
                id="add-name"
                placeholder="e.g. Jane Smith"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                data-ocid="workers.add.name.input"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="add-dept">Department</Label>
              <Input
                id="add-dept"
                placeholder="e.g. Engineering"
                value={formDept}
                onChange={(e) => setFormDept(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                data-ocid="workers.add.dept.input"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="add-rate">Daily Rate (Rs.)</Label>
              <Input
                id="add-rate"
                type="number"
                min="0"
                step="0.01"
                placeholder="e.g. 150.00"
                value={formRate}
                onChange={(e) => setFormRate(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                data-ocid="workers.add.rate.input"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setAddOpen(false)}
              data-ocid="workers.add.cancel_button"
            >
              Cancel
            </Button>
            <Button
              onClick={handleAdd}
              disabled={
                !formName.trim() || !formDept.trim() || addMutation.isPending
              }
              data-ocid="workers.add.submit_button"
            >
              {addMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Add Worker
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Worker Dialog */}
      <Dialog
        open={!!editWorker}
        onOpenChange={(o) => !o && setEditWorker(null)}
      >
        <DialogContent className="max-w-sm" data-ocid="workers.edit.dialog">
          <DialogHeader>
            <DialogTitle>Edit Worker</DialogTitle>
            <DialogDescription>Update worker information.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="edit-name">Full Name</Label>
              <Input
                id="edit-name"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleUpdate()}
                data-ocid="workers.edit.name.input"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-dept">Department</Label>
              <Input
                id="edit-dept"
                value={formDept}
                onChange={(e) => setFormDept(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleUpdate()}
                data-ocid="workers.edit.dept.input"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-rate">Daily Rate (Rs.)</Label>
              <Input
                id="edit-rate"
                type="number"
                min="0"
                step="0.01"
                value={formRate}
                onChange={(e) => setFormRate(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleUpdate()}
                data-ocid="workers.edit.rate.input"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditWorker(null)}
              data-ocid="workers.edit.cancel_button"
            >
              Cancel
            </Button>
            <Button
              onClick={handleUpdate}
              disabled={
                !formName.trim() || !formDept.trim() || updateMutation.isPending
              }
              data-ocid="workers.edit.save_button"
            >
              {updateMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deleteWorker}
        onOpenChange={(o) => !o && setDeleteWorker(null)}
      >
        <AlertDialogContent data-ocid="workers.delete.dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Worker</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove{" "}
              <strong>{deleteWorker?.name}</strong>? This will also delete all
              their attendance records and cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-ocid="workers.delete.cancel_button">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-ocid="workers.delete.confirm_button"
            >
              {removeMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Remove Worker
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
