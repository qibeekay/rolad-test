import { useState } from "react";
import { useAuthStore } from "../../store/authStore";
import { useDataStore } from "../../store/dataStore";
import Button from "../../components/Button";
import Select from "../../components/Select";
import { toast } from "../../utils/toast";
import {
  Users,
  Briefcase,
  Calendar,
  CheckCircle,
  FileText,
  Star,
  Plus,
  ShieldCheck,
  ChevronDown,
} from "lucide-react";

export default function HR() {
  const { user } = useAuthStore();
  const role = user?.role || "MD / CEO";

  const {
    employees,
    leaveRequests,
    updateEmployeeAppraisal,
    actionLeaveRequest,
    logActivity,
  } = useDataStore();

  const [selectedEmployee, setSelectedEmployee] = useState<string | null>(null);
  const [appraisalRating, setAppraisalRating] = useState(4);
  const [appraisalNotes, setAppraisalNotes] = useState("");

  const handleAppraisalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployee) return;

    updateEmployeeAppraisal(selectedEmployee, appraisalRating, appraisalNotes);

    const empName =
      employees.find((emp) => emp.id === selectedEmployee)?.name || "Employee";
    toast.success(`Appraisal log recorded for ${empName}`);
    logActivity(
      `Logged performance appraisal for ${empName} (Score: ${appraisalRating}/5)`,
      user?.name || role,
    );

    setSelectedEmployee(null);
    setAppraisalNotes("");
  };

  const handleLeaveAction = (
    id: string,
    name: string,
    status: "Approved" | "Rejected",
  ) => {
    actionLeaveRequest(id, status);
    toast.success(`Leave request for ${name} has been ${status}.`);
    logActivity(
      `Leave request for ${name} marked ${status}`,
      user?.name || role,
    );
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12 select-none">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="font-serif text-3xl font-extrabold text-brand-teal tracking-wide">
            HR Command & Staff Registry
          </h1>
          <p className="text-muted-gray text-sm mt-1">
            Centralized register of active personnel, leave schedules, and
            performance evaluations.
          </p>
        </div>
      </div>

      {/* Main Grid split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Side: Staff Directory Registry */}
        <div className="lg:col-span-2 space-y-8">
          {/* Employee Directory grid list */}
          <div className="bg-white border border-border-warm rounded-lg shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-border-warm bg-neutral-50/50 flex justify-between items-center">
              <h2 className="font-serif text-lg font-bold text-brand-teal">
                Internal Employee Registry
              </h2>
              <span className="text-[9px] font-bold text-brand-teal bg-brand-teal/5 px-2.5 py-1 rounded">
                {employees.length} TOTAL STAFF
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border-warm text-[10px] font-bold text-muted-gray uppercase tracking-wider bg-neutral-50/30">
                    <th className="px-6 py-3">Employee</th>
                    <th className="px-6 py-3">Role</th>
                    <th className="px-6 py-3">Joined Date</th>
                    <th className="px-6 py-3">Appraisal Rating</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-warm text-xs text-charcoal">
                  {employees.map((emp) => (
                    <tr
                      key={emp.id}
                      className="hover:bg-neutral-50/30 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <p className="font-bold text-charcoal">{emp.name}</p>
                        <span
                          className={`inline-block text-[8px] font-bold px-1.5 py-0.5 rounded mt-1 ${
                            emp.status === "Active"
                              ? "text-brand-olive bg-brand-olive/10"
                              : emp.status === "On Leave"
                                ? "text-brand-teal bg-brand-teal/10"
                                : "text-status-late bg-status-late/10"
                          }`}
                        >
                          {emp.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-medium text-muted-gray">
                        {emp.role}
                      </td>
                      <td className="px-6 py-4 text-muted-gray">
                        {emp.joinedDate}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-0.5 text-brand-lime">
                          {Array.from({ length: emp.appraisalRating }).map(
                            (_, idx) => (
                              <Star
                                key={idx}
                                className="w-3.5 h-3.5 fill-current"
                              />
                            ),
                          )}
                          {Array.from({ length: 5 - emp.appraisalRating }).map(
                            (_, idx) => (
                              <Star
                                key={idx}
                                className="w-3.5 h-3.5 text-border-warm fill-current"
                              />
                            ),
                          )}
                        </div>
                        <p className="text-[10px] text-muted-gray italic mt-1 max-w-[200px] truncate">
                          "{emp.appraisalNotes}"
                        </p>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => {
                            setSelectedEmployee(emp.id);
                            setAppraisalRating(emp.appraisalRating);
                            setAppraisalNotes(emp.appraisalNotes);
                          }}
                          className="px-2.5 py-1.5 bg-brand-teal hover:bg-brand-teal/95 text-white rounded text-[10px] font-bold cursor-pointer transition-colors"
                        >
                          Update Appraisal
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Appraisal Updater form (if an employee is selected) */}
          {selectedEmployee && (
            <div className="bg-white border border-border-warm rounded-lg p-6 shadow-sm animate-scale-up">
              <div className="flex items-center justify-between pb-3 border-b border-border-warm/60 mb-4">
                <h3 className="font-serif text-base font-bold text-brand-teal">
                  Record Performance Appraisal:{" "}
                  {employees.find((e) => e.id === selectedEmployee)?.name}
                </h3>
                <button
                  onClick={() => setSelectedEmployee(null)}
                  className="text-xs text-muted-gray hover:text-charcoal cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <form
                onSubmit={handleAppraisalSubmit}
                className="space-y-4 text-left"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] uppercase font-bold text-muted-gray tracking-wider block mb-1">
                      Appraisal Rating (1-5 Stars)
                    </label>
                    <Select
                      options={[
                        { value: "1", label: "1 Star - Unsatisfactory" },
                        { value: "2", label: "2 Stars - Improvement Needed" },
                        { value: "3", label: "3 Stars - Satisfactory" },
                        { value: "4", label: "4 Stars - Excellent" },
                        { value: "5", label: "5 Stars - Outstanding" },
                      ]}
                      value={appraisalRating.toString()}
                      onChange={(val) => setAppraisalRating(parseInt(val))}
                      className="w-full"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-muted-gray tracking-wider block mb-1">
                    Evaluator Summary Notes
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={appraisalNotes}
                    onChange={(e) => setAppraisalNotes(e.target.value)}
                    placeholder="e.g. Exhibited key leadership qualities in Q3 layout updates..."
                    className="w-full p-3 border border-border-warm rounded text-xs text-charcoal outline-none focus:border-brand-teal font-medium"
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    variant="primary"
                    type="submit"
                    className="bg-brand-teal hover:bg-brand-teal/95 font-semibold text-xs py-2 px-6 shadow-sm rounded"
                  >
                    Save Appraisal Rating
                  </Button>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Right Side: Leave Request Processing */}
        <div className="space-y-8">
          <div className="bg-white border border-border-warm p-6 rounded-lg shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 pb-2 border-b border-border-warm/60 mb-4">
                <Calendar className="w-5 h-5 text-brand-teal" />
                <h2 className="font-serif text-base font-bold text-brand-teal">
                  Leave Management Logs
                </h2>
              </div>

              <div className="space-y-4">
                {leaveRequests.filter((r) => r.status === "Pending").length ===
                0 ? (
                  <div className="text-center py-10">
                    <CheckCircle className="w-8 h-8 text-brand-olive/40 mx-auto mb-2" />
                    <p className="text-xs text-muted-gray font-medium">
                      No pending leave applications to review.
                    </p>
                  </div>
                ) : (
                  leaveRequests
                    .filter((r) => r.status === "Pending")
                    .map((request) => (
                      <div
                        key={request.id}
                        className="border border-border-warm rounded-lg p-4 bg-neutral-50 space-y-3 text-xs"
                      >
                        <div>
                          <p className="font-bold text-charcoal">
                            {request.employeeName}
                          </p>
                          <p className="text-[10px] text-brand-teal font-semibold mt-0.5">
                            {request.reason}
                          </p>
                        </div>

                        <p className="text-[10px] text-muted-gray font-medium">
                          Period: {request.startDate} to {request.endDate}
                        </p>

                        <div className="flex gap-2 pt-2 border-t border-border-warm/65">
                          <button
                            onClick={() =>
                              handleLeaveAction(
                                request.id,
                                request.employeeName,
                                "Rejected",
                              )
                            }
                            className="flex-1 py-1.5 text-[9px] font-bold text-status-missed bg-status-missed/5 hover:bg-status-missed/10 rounded cursor-pointer transition-colors"
                          >
                            Deny
                          </button>
                          <button
                            onClick={() =>
                              handleLeaveAction(
                                request.id,
                                request.employeeName,
                                "Approved",
                              )
                            }
                            className="flex-1 py-1.5 text-[9px] font-bold text-white bg-brand-teal hover:bg-brand-teal/95 rounded cursor-pointer transition-colors"
                          >
                            Approve Leave
                          </button>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>

            <div className="pt-6 border-t border-border-warm/60 text-right mt-6">
              <span className="text-[9px] font-bold text-brand-olive bg-brand-olive/10 px-2 py-1 rounded">
                HR OFFICE SECURITY PORT
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
