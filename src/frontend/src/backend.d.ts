import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export type WorkerId = bigint;
export type TransactionId = bigint;
export type Date_ = string;
export interface AttendanceRecord {
    status?: AttendanceStatus;
    workerId: WorkerId;
    date: Date_;
    note?: string;
}
export interface Worker {
    id: WorkerId;
    dailyRate: number;
    name: string;
    department: string;
}
export interface AdvancePayment {
    id: TransactionId;
    workerId: WorkerId;
    amount: number;
    date: Date_;
    note: string;
}
export interface Loan {
    id: TransactionId;
    workerId: WorkerId;
    amount: number;
    date: Date_;
    note: string;
}
export enum AttendanceStatus {
    present = "present",
    late = "late",
    absent = "absent"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    addWorker(name: string, department: string, dailyRate: number): Promise<WorkerId>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    getAllAttendanceRecords(): Promise<Array<AttendanceRecord>>;
    getAllWorkers(): Promise<Array<Worker>>;
    getAttendanceByDate(date: Date_): Promise<Array<AttendanceRecord>>;
    getAttendanceByWorker(workerId: WorkerId): Promise<Array<AttendanceRecord>>;
    getAttendanceSummary(date: Date_): Promise<{
        present: bigint;
        late: bigint;
        absent: bigint;
        unmarked: bigint;
    }>;
    getCallerUserRole(): Promise<UserRole>;
    getWorker(workerId: WorkerId): Promise<Worker | null>;
    getWorkerAttendanceSummary(workerId: WorkerId): Promise<{
        present: bigint;
        late: bigint;
        absent: bigint;
        unmarked: bigint;
    }>;
    isCallerAdmin(): Promise<boolean>;
    markAttendance(workerId: WorkerId, date: Date_, status: AttendanceStatus | null, note: string | null): Promise<void>;
    removeWorker(workerId: WorkerId): Promise<void>;
    updateWorker(workerId: WorkerId, name: string, department: string, dailyRate: number): Promise<void>;
    addAdvancePayment(workerId: WorkerId, amount: number, date: Date_, note: string): Promise<TransactionId>;
    getWorkerAdvances(workerId: WorkerId): Promise<Array<AdvancePayment>>;
    getAllAdvances(): Promise<Array<AdvancePayment>>;
    addLoan(workerId: WorkerId, amount: number, date: Date_, note: string): Promise<TransactionId>;
    getWorkerLoans(workerId: WorkerId): Promise<Array<Loan>>;
    getAllLoans(): Promise<Array<Loan>>;
}
