import { AttendanceStatus } from "@/backend";
import type { AttendanceRecord, Worker } from "@/backend";
import { useActor } from "@/hooks/useActor";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export type { Worker, AttendanceRecord };
export { AttendanceStatus };

// Local type definitions for advance payments & loans
// (backend.ts is auto-generated and may not yet include these types)
export interface AdvancePayment {
  id: bigint;
  workerId: bigint;
  amount: number;
  date: string;
  note: string;
}

export interface Loan {
  id: bigint;
  workerId: bigint;
  amount: number;
  date: string;
  note: string;
}

// ─── Queries ────────────────────────────────────────────────────────────────

export function useAllWorkers() {
  const { actor, isFetching } = useActor();
  return useQuery<Worker[]>({
    queryKey: ["workers"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllWorkers();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAttendanceByDate(date: string) {
  const { actor, isFetching } = useActor();
  return useQuery<AttendanceRecord[]>({
    queryKey: ["attendance", "date", date],
    queryFn: async () => {
      if (!actor || !date) return [];
      return actor.getAttendanceByDate(date);
    },
    enabled: !!actor && !isFetching && !!date,
  });
}

export function useAttendanceSummary(date: string) {
  const { actor, isFetching } = useActor();
  return useQuery<{
    present: bigint;
    late: bigint;
    absent: bigint;
    unmarked: bigint;
  }>({
    queryKey: ["attendance", "summary", date],
    queryFn: async () => {
      if (!actor || !date)
        return { present: 0n, late: 0n, absent: 0n, unmarked: 0n };
      return actor.getAttendanceSummary(date);
    },
    enabled: !!actor && !isFetching && !!date,
  });
}

export function useAllAttendanceRecords() {
  const { actor, isFetching } = useActor();
  return useQuery<AttendanceRecord[]>({
    queryKey: ["attendance", "all"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllAttendanceRecords();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAttendanceByWorker(workerId: bigint | null) {
  const { actor, isFetching } = useActor();
  return useQuery<AttendanceRecord[]>({
    queryKey: ["attendance", "worker", workerId?.toString()],
    queryFn: async () => {
      if (!actor || workerId === null) return [];
      return actor.getAttendanceByWorker(workerId);
    },
    enabled: !!actor && !isFetching && workerId !== null,
  });
}

export function useAllAdvances() {
  const { actor, isFetching } = useActor();
  return useQuery<AdvancePayment[]>({
    queryKey: ["advances"],
    queryFn: async () => {
      if (!actor) return [];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (actor as any).getAllAdvances() as Promise<AdvancePayment[]>;
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAllLoans() {
  const { actor, isFetching } = useActor();
  return useQuery<Loan[]>({
    queryKey: ["loans"],
    queryFn: async () => {
      if (!actor) return [];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (actor as any).getAllLoans() as Promise<Loan[]>;
    },
    enabled: !!actor && !isFetching,
  });
}

export function useWorkerAdvances(workerId: bigint | null) {
  const { actor, isFetching } = useActor();
  return useQuery<AdvancePayment[]>({
    queryKey: ["advances", "worker", workerId?.toString()],
    queryFn: async () => {
      if (!actor || workerId === null) return [];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (actor as any).getWorkerAdvances(workerId) as Promise<
        AdvancePayment[]
      >;
    },
    enabled: !!actor && !isFetching && workerId !== null,
  });
}

export function useWorkerLoans(workerId: bigint | null) {
  const { actor, isFetching } = useActor();
  return useQuery<Loan[]>({
    queryKey: ["loans", "worker", workerId?.toString()],
    queryFn: async () => {
      if (!actor || workerId === null) return [];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (actor as any).getWorkerLoans(workerId) as Promise<Loan[]>;
    },
    enabled: !!actor && !isFetching && workerId !== null,
  });
}

// ─── Mutations ────────────────────────────────────────────────────────────────

export function useMarkAttendanceMutation() {
  const { actor } = useActor();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      workerId: bigint;
      date: string;
      status: string | null;
      note: string | null;
    }) => {
      if (!actor) throw new Error("Not connected");
      await actor.markAttendance(
        params.workerId,
        params.date,
        params.status as AttendanceStatus | null,
        params.note,
      );
    },
    onSuccess: (_data, params) => {
      qc.invalidateQueries({ queryKey: ["attendance", "date", params.date] });
      qc.invalidateQueries({
        queryKey: ["attendance", "summary", params.date],
      });
      qc.invalidateQueries({ queryKey: ["attendance", "all"] });
    },
  });
}

export function useAddWorkerMutation() {
  const { actor } = useActor();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      name: string;
      department: string;
      dailyRate: number;
    }) => {
      if (!actor) throw new Error("Not connected");
      return actor.addWorker(params.name, params.department, params.dailyRate);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["workers"] });
      qc.invalidateQueries({ queryKey: ["attendance", "summary"] });
    },
  });
}

export function useUpdateWorkerMutation() {
  const { actor } = useActor();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      workerId: bigint;
      name: string;
      department: string;
      dailyRate: number;
    }) => {
      if (!actor) throw new Error("Not connected");
      await actor.updateWorker(
        params.workerId,
        params.name,
        params.department,
        params.dailyRate,
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["workers"] });
    },
  });
}

export function useRemoveWorkerMutation() {
  const { actor } = useActor();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (workerId: bigint) => {
      if (!actor) throw new Error("Not connected");
      await actor.removeWorker(workerId);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["workers"] });
      qc.invalidateQueries({ queryKey: ["attendance"] });
    },
  });
}

export function useAddAdvanceMutation() {
  const { actor } = useActor();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      workerId: bigint;
      amount: number;
      date: string;
      note: string;
    }) => {
      if (!actor) throw new Error("Not connected");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (actor as any).addAdvancePayment(
        params.workerId,
        params.amount,
        params.date,
        params.note,
      ) as Promise<bigint>;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["advances"] });
    },
  });
}

export function useAddLoanMutation() {
  const { actor } = useActor();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      workerId: bigint;
      amount: number;
      date: string;
      note: string;
    }) => {
      if (!actor) throw new Error("Not connected");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (actor as any).addLoan(
        params.workerId,
        params.amount,
        params.date,
        params.note,
      ) as Promise<bigint>;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["loans"] });
    },
  });
}
