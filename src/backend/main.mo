import Map "mo:core/Map";
import Array "mo:core/Array";
import Text "mo:core/Text";
import Iter "mo:core/Iter";
import Nat "mo:core/Nat";
import Order "mo:core/Order";
import Runtime "mo:core/Runtime";
import Principal "mo:core/Principal";
import Float "mo:core/Float";


import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";


actor {
  // ***** Custom Types *****
  type WorkerId = Nat;
  type Date = Text;
  type TransactionId = Nat;

  type Worker = {
    id : WorkerId;
    name : Text;
    department : Text;
    dailyRate : Float;
  };

  type AttendanceStatus = {
    #present;
    #absent;
    #late;
  };

  type AttendanceRecord = {
    workerId : WorkerId;
    date : Date;
    status : ?AttendanceStatus;
    note : ?Text;
  };

  type AdvancePayment = {
    id : TransactionId;
    workerId : WorkerId;
    amount : Float;
    date : Date;
    note : Text;
  };

  type Loan = {
    id : TransactionId;
    workerId : WorkerId;
    amount : Float;
    date : Date;
    note : Text;
  };

  // ***** Comparison and Utility Modules *****
  module Worker {
    public func compare(w1 : Worker, w2 : Worker) : Order.Order {
      Nat.compare(w1.id, w2.id);
    };
  };

  module AttendanceRecord {
    public func compare(a1 : AttendanceRecord, a2 : AttendanceRecord) : Order.Order {
      switch (Text.compare(a1.date, a2.date)) {
        case (#equal) { Nat.compare(a1.workerId, a2.workerId) };
        case (other) { other };
      };
    };

    public func compareByWorkerId(a1 : AttendanceRecord, a2 : AttendanceRecord) : Order.Order {
      Nat.compare(a1.workerId, a2.workerId);
    };
  };

  module AdvancePayment {
    public func compare(a1 : AdvancePayment, a2 : AdvancePayment) : Order.Order {
      Nat.compare(a1.id, a2.id);
    };
  };

  module Loan {
    public func compare(l1 : Loan, l2 : Loan) : Order.Order {
      Nat.compare(l1.id, l2.id);
    };
  };

  // ***** State Variables *****
  var nextWorkerId : WorkerId = 1;
  var nextTransactionId : TransactionId = 1;
  let workers = Map.empty<WorkerId, Worker>();
  let attendance = Map.empty<Date, Map.Map<WorkerId, AttendanceRecord>>();
  let advances = Map.empty<WorkerId, Map.Map<TransactionId, AdvancePayment>>();
  let loans = Map.empty<WorkerId, Map.Map<TransactionId, Loan>>();

  // ***** Authorization *****
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  // ***** Worker Management *****
  public shared ({ caller }) func addWorker(name : Text, department : Text, dailyRate : Float) : async WorkerId {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can add workers");
    };
    let workerId = nextWorkerId;
    let worker : Worker = {
      id = workerId;
      name;
      department;
      dailyRate;
    };
    workers.add(workerId, worker);
    nextWorkerId += 1;
    workerId;
  };

  public shared ({ caller }) func updateWorker(workerId : WorkerId, name : Text, department : Text, dailyRate : Float) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can update workers");
    };
    if (not workers.containsKey(workerId)) { Runtime.trap("Worker not found") };
    let worker : Worker = {
      id = workerId;
      name;
      department;
      dailyRate;
    };
    workers.add(workerId, worker);
  };

  public shared ({ caller }) func removeWorker(workerId : WorkerId) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can remove workers");
    };
    workers.remove(workerId);
  };

  public query ({ caller }) func getWorker(workerId : WorkerId) : async ?Worker {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view worker data");
    };
    workers.get(workerId);
  };

  public query ({ caller }) func getAllWorkers() : async [Worker] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view worker data");
    };
    workers.values().toArray().sort();
  };

  // ***** Attendance Tracking *****
  public shared ({ caller }) func markAttendance(workerId : WorkerId, date : Date, status : ?AttendanceStatus, note : ?Text) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can mark attendance");
    };
    if (not workers.containsKey(workerId)) { Runtime.trap("Worker not found") };

    let record : AttendanceRecord = {
      workerId;
      date;
      status;
      note;
    };

    let dayAttendance = switch (attendance.get(date)) {
      case (null) { Map.empty<WorkerId, AttendanceRecord>() };
      case (?existing) { existing };
    };

    dayAttendance.add(workerId, record);
    attendance.add(date, dayAttendance);
  };

  public query ({ caller }) func getAttendanceByDate(date : Date) : async [AttendanceRecord] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view attendance data");
    };
    switch (attendance.get(date)) {
      case (null) { [] };
      case (?dayAttendance) {
        dayAttendance.values().toArray().sort(AttendanceRecord.compareByWorkerId);
      };
    };
  };

  public query ({ caller }) func getAttendanceByWorker(workerId : WorkerId) : async [AttendanceRecord] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view attendance data");
    };
    attendance.entries().flatMap<(Date, Map.Map<WorkerId, AttendanceRecord>), AttendanceRecord>(
      func((date, dayAttendance)) {
        switch (dayAttendance.get(workerId)) {
          case (null) { Iter.empty<AttendanceRecord>() };
          case (?record) { Iter.singleton<AttendanceRecord>(record) };
        };
      }
    ).toArray().sort();
  };

  public query ({ caller }) func getWorkerAttendanceSummary(workerId : WorkerId) : async {
    present : Nat;
    absent : Nat;
    late : Nat;
    unmarked : Nat;
  } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view attendance data");
    };
    var present = 0;
    var absent = 0;
    var late = 0;
    var unmarked = 0;

    for ((date, dayAttendance) in attendance.entries()) {
      switch (dayAttendance.get(workerId)) {
        case (null) { unmarked += 1 };
        case (?record) {
          switch (record.status) {
            case (null) { unmarked += 1 };
            case (?status) {
              switch (status) {
                case (#present) { present += 1 };
                case (#absent) { absent += 1 };
                case (#late) { late += 1 };
              };
            };
          };
        };
      };
    };

    {
      present;
      absent;
      late;
      unmarked;
    };
  };

  // ***** Attendance Summary *****
  public query ({ caller }) func getAttendanceSummary(date : Date) : async {
    present : Nat;
    absent : Nat;
    late : Nat;
    unmarked : Nat;
  } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view attendance data");
    };
    var present = 0;
    var absent = 0;
    var late = 0;
    var unmarked = 0;

    switch (attendance.get(date)) {
      case (null) {
        unmarked := workers.size();
      };
      case (?dayAttendance) {
        for (worker in workers.values()) {
          switch (dayAttendance.get(worker.id)) {
            case (null) { unmarked += 1 };
            case (?record) {
              switch (record.status) {
                case (null) { unmarked += 1 };
                case (?status) {
                  switch (status) {
                    case (#present) { present += 1 };
                    case (#absent) { absent += 1 };
                    case (#late) { late += 1 };
                  };
                };
              };
            };
          };
        };
      };
    };

    {
      present;
      absent;
      late;
      unmarked;
    };
  };

  // ***** Helper Functions *****
  public query ({ caller }) func getAllAttendanceRecords() : async [AttendanceRecord] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view attendance data");
    };
    attendance.entries().flatMap<(Date, Map.Map<WorkerId, AttendanceRecord>), AttendanceRecord>(
      func((date, dayAttendance)) {
        dayAttendance.values();
      }
    ).toArray().sort();
  };

  // ***** Advance Payment Management *****
  public shared ({ caller }) func addAdvancePayment(workerId : WorkerId, amount : Float, date : Date, note : Text) : async TransactionId {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can add advance payments");
    };
    if (not workers.containsKey(workerId)) { Runtime.trap("Worker not found") };
    let txId = nextTransactionId;
    let advance : AdvancePayment = {
      id = txId;
      workerId;
      amount;
      date;
      note;
    };
    let workerAdvances = switch (advances.get(workerId)) {
      case (null) { Map.empty<TransactionId, AdvancePayment>() };
      case (?existing) { existing };
    };
    workerAdvances.add(txId, advance);
    advances.add(workerId, workerAdvances);
    nextTransactionId += 1;
    txId;
  };

  public query ({ caller }) func getWorkerAdvances(workerId : WorkerId) : async [AdvancePayment] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view advance data");
    };
    switch (advances.get(workerId)) {
      case (null) { [] };
      case (?workerAdvances) {
        workerAdvances.values().toArray().sort(AdvancePayment.compare);
      };
    };
  };

  public query ({ caller }) func getAllAdvances() : async [AdvancePayment] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view advance data");
    };
    advances.entries().flatMap<(WorkerId, Map.Map<TransactionId, AdvancePayment>), AdvancePayment>(
      func((wid, workerAdvances)) {
        workerAdvances.values();
      }
    ).toArray().sort(AdvancePayment.compare);
  };

  // ***** Loan Management *****
  public shared ({ caller }) func addLoan(workerId : WorkerId, amount : Float, date : Date, note : Text) : async TransactionId {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can add loans");
    };
    if (not workers.containsKey(workerId)) { Runtime.trap("Worker not found") };
    let txId = nextTransactionId;
    let loan : Loan = {
      id = txId;
      workerId;
      amount;
      date;
      note;
    };
    let workerLoans = switch (loans.get(workerId)) {
      case (null) { Map.empty<TransactionId, Loan>() };
      case (?existing) { existing };
    };
    workerLoans.add(txId, loan);
    loans.add(workerId, workerLoans);
    nextTransactionId += 1;
    txId;
  };

  public query ({ caller }) func getWorkerLoans(workerId : WorkerId) : async [Loan] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view loan data");
    };
    switch (loans.get(workerId)) {
      case (null) { [] };
      case (?workerLoans) {
        workerLoans.values().toArray().sort(Loan.compare);
      };
    };
  };

  public query ({ caller }) func getAllLoans() : async [Loan] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view loan data");
    };
    loans.entries().flatMap<(WorkerId, Map.Map<TransactionId, Loan>), Loan>(
      func((wid, workerLoans)) {
        workerLoans.values();
      }
    ).toArray().sort(Loan.compare);
  };
};
