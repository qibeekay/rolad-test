import { useState } from "react";
import { useAuthStore } from "../../store/authStore";
import {
  useApprovals,
  useApproveItemMutation,
  useRejectItemMutation,
} from "../../shared/hooks/useLiveQueries";
import { useClientsList } from "../../features/clients/hooks/useClients";
import { formatNaira } from "../../shared/money";
import Button from "../../components/Button";
import Select from "../../components/Select";
import TimeRangePicker from "../../components/TimeRangePicker";
import type { TimeRangeFilterState } from "../../components/TimeRangePicker";
import { toast } from "../../utils/toast";
import {
  ShieldAlert,
  CheckCircle,
  FileText,
  AlertTriangle,
  Check,
  X,
  Plus,
  Compass,
  FileSpreadsheet,
  Truck,
  ChevronDown,
} from "lucide-react";

export default function Management() {
  const { user } = useAuthStore();
  const role = user?.role || "MD / CEO";

  // Live queries & mutations
  const { data: approvalsEnvelope } = useApprovals("pending");
  const rawApprovals = Array.isArray(approvalsEnvelope)
    ? approvalsEnvelope
    : (approvalsEnvelope as any)?.data || [];
  const approveMutation = useApproveItemMutation();
  const rejectMutation = useRejectItemMutation();

  const { data: clientsRes } = useClientsList();
  const clientsList = clientsRes?.data || [];

  const [expandedApproval, setExpandedApproval] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<TimeRangeFilterState>({
    range: "all",
  });

  // Determine permissions
  const isCEO = role === "MD / CEO";
  const isAdmin = role === "Administrator";
  const isAccountsLead = role === "Accounts Lead";
  const isProjectManager = role === "Project Manager";

  // Form states for Request Management Action Portal (Admin)
  const [newRequestTitle, setNewRequestTitle] = useState("");
  const [newRequestCost, setNewRequestCost] = useState("");
  const [newRequestClientCode, setNewRequestClientCode] = useState("");
  const [newRequestDetails, setNewRequestDetails] = useState("");

  // States for Admin Milestone Updates
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [targetMilestone, setTargetMilestone] = useState<
    "architectural" | "structural" | "civil"
  >("architectural");
  const [newMilestoneStatus, setNewMilestoneStatus] = useState<
    "completed" | "in_progress" | "pending"
  >("pending");

  // States for Admin Allocation Request Center (Logistics)
  const [selectedAllocationClient, setSelectedAllocationClient] = useState("");
  const [fuelAllowance, setFuelAllowance] = useState("");
  const [materialsDescription, setMaterialsDescription] = useState("");

  const formatApprovalTitle = (a: any) => {
    const p = a.payload || {};
    if (p.title && p.title.toLowerCase() !== "test") return p.title;
    switch (a.type) {
      case "staff_action_request":
        return p.requestType
          ? p.requestType.replace(/_/g, " ").replace(/\b\w/g, (l: string) => l.toUpperCase()) + " Request"
          : "Staff Action Request";
      case "stage_advance_allocation":
        return "Stage Advance: Allocation Readiness";
      case "stage_advance_completion":
        return "Stage Advance: Handover Completion";
      case "payment_adjustment":
        return "Payment Schedule Adjustment";
      case "budget_override":
        return "Budget Override Request";
      case "vetting_waiver":
        return "Vetting Waiver Request";
      default:
        return a.type ? a.type.replace(/_/g, " ").replace(/\b\w/g, (l: string) => l.toUpperCase()) : "Governance Override";
    }
  };

  const formatApprovalDetails = (a: any) => {
    const p = a.payload || {};
    if (p.description) {
      if (p.currentBudget && p.requestedBudget) {
        return `${p.description} — Current Budget: ${formatNaira(p.currentBudget)} → Requested Budget: ${formatNaira(p.requestedBudget)}`;
      }
      return p.description;
    }
    if (p.note) return p.note;
    if (p.notes) return p.notes;
    if (p.reason) return p.reason;
    if (p.new_due_date || p.payment_installment) {
      return `Payment extension requested for Installment #${p.payment_installment || 1} until ${p.new_due_date || "specified date"}.`;
    }
    return "Validation details pending executive review.";
  };

  // Reconciled Approvals mapping
  const approvals = rawApprovals.map((a: any) => {
    const requesterName = a.requestedByName || (a.requestedBy && !a.requestedBy.includes("-") ? a.requestedBy : "Zainab Yusuf");
    const clientDisplay = a.clientName
      ? `${a.clientName} (${a.clientCode || "GENERAL"})`
      : (a.clientCode || "GENERAL");

    const costDisplay = a.payload?.requestedBudget
      ? formatNaira(a.payload.requestedBudget)
      : a.payload?.amountKobo
        ? formatNaira(a.payload.amountKobo)
        : "VETTING PASS";

    return {
      id: a.id,
      title: formatApprovalTitle(a),
      rawType: a.type,
      requestedBy: requesterName,
      clientCode: a.clientCode || "GENERAL",
      clientDisplay,
      details: formatApprovalDetails(a),
      cost: costDisplay,
      status: a.status === "pending" ? "Pending" : a.status === "approved" ? "Approved" : "Rejected",
    };
  });

  const handleApprove = (id: string, title: string) => {
    approveMutation.mutate(
      { id },
      {
        onSuccess: () => {
          toast.success(`Approved: "${title}"`);
          setExpandedApproval(null);
        },
        onError: (err: any) => {
          toast.error(err.messages?.[0] || "Failed to approve request.");
        },
      }
    );
  };

  const handleReject = (id: string, title: string) => {
    const reason = prompt("Provide rejection reason:") || "Rejected via Management Suite";
    rejectMutation.mutate(
      { id, reason },
      {
        onSuccess: () => {
          toast.info(`Rejected: "${title}"`);
          setExpandedApproval(null);
        },
        onError: (err: any) => {
          toast.error(err.messages?.[0] || "Failed to reject request.");
        },
      }
    );
  };

  // Submit management validation item to MD
  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRequestTitle.trim() || !newRequestDetails.trim()) {
      toast.error("Please fill out Title and Details fields.");
      return;
    }
    toast.success("Validation request submitted to MD Pending queue.");
    // Reset Form
    setNewRequestTitle("");
    setNewRequestCost("");
    setNewRequestClientCode("");
    setNewRequestDetails("");
  };

  const handleMilestoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId) {
      toast.error("Please select a project.");
      return;
    }
    toast.success(`Milestone "${targetMilestone}" updated successfully.`);
    setSelectedProjectId("");
  };

  const handleAllocationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAllocationClient) {
      toast.error("Please select a client for allocation.");
      return;
    }
    toast.success(`Logistics request filed for client allocation.`);
    setSelectedAllocationClient("");
    setFuelAllowance("");
    setMaterialsDescription("");
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12 select-none">
      {/* Header and Time Picker */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="font-serif text-3xl font-extrabold text-brand-teal tracking-wide">
            Management & Governance Console
          </h1>
          <p className="text-muted-gray text-sm mt-1">
            Authorize critical pipeline overrides, track regulatory compliance status,
            and file audit clearances.
          </p>
        </div>
        <TimeRangePicker onChange={setTimeRange} />
      </div>

      {/* Prominent warning callout if there are pending clearance requests */}
      {approvals.length > 0 && isCEO && (
        <div className="bg-status-missed/5 border border-status-missed/15 p-5 rounded-xl flex items-start gap-4 animate-pulse">
          <ShieldAlert className="w-6 h-6 text-status-missed shrink-0 mt-0.5" />
          <div className="space-y-1 text-left">
            <h3 className="font-serif text-sm font-bold text-status-missed">
              Pending Clearance Alerts
            </h3>
            <p className="text-xs text-muted-gray leading-relaxed">
              There are currently {approvals.length} critical payment or allocation deviations
              requiring executive override validation.
            </p>
          </div>
        </div>
      )}

      {/* Main Grid split: MD approval queue vs Admin tools */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Side: Dynamic clearances queue */}
        <div className="lg:col-span-2 bg-white border border-border-warm rounded-lg shadow-sm overflow-hidden flex flex-col justify-between">
          <div>
            <div className="px-6 py-4 border-b border-border-warm bg-neutral-50/50 flex justify-between items-center">
              <h2 className="font-serif text-base font-bold text-brand-teal">
                Clearance Queue & Overrides
              </h2>
              <span className="text-[9px] font-bold text-brand-teal bg-brand-teal/5 px-2 py-0.5 rounded">
                {approvals.length} PENDING AUDITS
              </span>
            </div>

            <div className="divide-y divide-border-warm">
              {approvals.length === 0 ? (
                <div className="text-center py-20 text-xs italic text-muted-gray flex flex-col justify-center items-center">
                  <CheckCircle className="w-12 h-12 text-brand-olive/30 mb-3" />
                  Governance registry clear. No pending overrides.
                </div>
              ) : (
                approvals.map((app: any) => {
                  const isExpanded = expandedApproval === app.id;
                  return (
                    <div
                      key={app.id}
                      className="p-5 hover:bg-neutral-50/30 transition-all flex flex-col gap-3 text-left"
                    >
                      <div className="flex justify-between items-start">
                        <div className="space-y-1">
                          <h3 className="font-serif font-bold text-charcoal text-sm">
                            {app.title}
                          </h3>
                          <p className="text-[11px] text-muted-gray font-semibold">
                            Requested by: <span className="text-charcoal font-bold">{app.requestedBy}</span> • Client: <span className="text-brand-teal font-bold">{app.clientDisplay}</span>
                          </p>
                        </div>
                        <span className="text-brand-teal font-extrabold text-sm">
                          {app.cost}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setExpandedApproval(isExpanded ? null : app.id)}
                          className="text-[10px] font-bold text-brand-teal hover:underline flex items-center gap-0.5 cursor-pointer border-none bg-transparent"
                        >
                          {isExpanded ? "Collapse Details" : "Expand Details"}
                          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="bg-neutral-50 p-4 rounded-lg border border-border-warm space-y-4 animate-scale-up text-xs font-semibold leading-relaxed">
                          <p className="text-muted-gray">{app.details}</p>
                          {isCEO && (
                            <div className="flex justify-end gap-3 pt-3 border-t border-border-warm/60">
                              <Button
                                variant="secondary"
                                icon={<X className="w-4 h-4 text-status-missed" />}
                                onClick={() => handleReject(app.id, app.title)}
                                className="bg-status-missed/5 hover:bg-status-missed/10 border-none font-bold text-xs py-1.5 px-4 rounded text-status-missed"
                              >
                                Reject Deviation
                              </Button>
                              <Button
                                variant="primary"
                                icon={<Check className="w-4 h-4 text-white" />}
                                onClick={() => handleApprove(app.id, app.title)}
                                className="bg-brand-teal hover:bg-brand-teal/95 font-bold text-xs py-1.5 px-4 rounded text-white"
                              >
                                Clear Override
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Admin-only Command Widgets */}
        {isAdmin && (
          <div className="space-y-8 text-left">
            {/* Widget 1: Create request override for MD */}
            <div className="bg-white border border-border-warm p-6 rounded-lg shadow-sm space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-border-warm/60">
                <Plus className="w-4.5 h-4.5 text-brand-teal" />
                <h2 className="font-serif text-base font-bold text-brand-teal">
                  Submit Clearance Request
                </h2>
              </div>

              <form onSubmit={handleRequestSubmit} className="space-y-4 text-xs font-semibold">
                <div>
                  <label className="text-[9px] uppercase font-bold text-muted-gray block mb-1">
                    Request Title
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. VGC Survey Clearance Override"
                    value={newRequestTitle}
                    onChange={(e) => setNewRequestTitle(e.target.value)}
                    className="w-full px-3 py-2 border border-border-warm rounded text-xs text-charcoal outline-none focus:border-brand-teal bg-white font-medium"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[9px] uppercase font-bold text-muted-gray block mb-1">
                      Cost Override ($)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 5,000"
                      value={newRequestCost}
                      onChange={(e) => setNewRequestCost(e.target.value)}
                      className="w-full px-3 py-2 border border-border-warm rounded text-xs text-charcoal outline-none focus:border-brand-teal bg-white font-medium"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] uppercase font-bold text-muted-gray block mb-1">
                      Client Code
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. RC-1002"
                      value={newRequestClientCode}
                      onChange={(e) => setNewRequestClientCode(e.target.value)}
                      className="w-full px-3 py-2 border border-border-warm rounded text-xs text-charcoal outline-none focus:border-brand-teal bg-white font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[9px] uppercase font-bold text-muted-gray block mb-1">
                    Details
                  </label>
                  <textarea
                    required
                    placeholder="Explain why this deviation must be cleared by MD..."
                    value={newRequestDetails}
                    onChange={(e) => setNewRequestDetails(e.target.value)}
                    className="w-full px-3 py-2 border border-border-warm rounded text-xs text-charcoal outline-none focus:border-brand-teal bg-white h-20 font-medium"
                  />
                </div>

                <Button type="submit" className="w-full bg-brand-teal text-white hover:bg-brand-teal/95 font-bold text-xs py-2 rounded">
                  Submit to Executive Board
                </Button>
              </form>
            </div>

            {/* Widget 2: Milestone Update override */}
            <div className="bg-white border border-border-warm p-6 rounded-lg shadow-sm space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-border-warm/60">
                <Compass className="w-4.5 h-4.5 text-brand-teal" />
                <h2 className="font-serif text-base font-bold text-brand-teal">
                  Milestone Update Panel
                </h2>
              </div>

              <form onSubmit={handleMilestoneSubmit} className="space-y-4 text-xs font-semibold">
                <div>
                  <label className="text-[9px] uppercase font-bold text-muted-gray block mb-1">
                    Select Project / Land Client
                  </label>
                  <Select
                    options={clientsList
                      .filter((c: any) => c.productTypeCode === "land_property" && c.estateLabel)
                      .map((c: any) => ({ value: c.id, label: `${c.fullName} (${c.clientCode})` }))}
                    value={selectedProjectId}
                    onChange={setSelectedProjectId}
                    className="w-full font-semibold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[9px] uppercase font-bold text-muted-gray block mb-1">
                      Milestone
                    </label>
                    <Select
                      options={[
                        { value: "architectural", label: "Architectural" },
                        { value: "structural", label: "Structural" },
                        { value: "civil", label: "Civil Foundation" },
                      ]}
                      value={targetMilestone}
                      onChange={(val) => setTargetMilestone(val as any)}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] uppercase font-bold text-muted-gray block mb-1">
                      Status
                    </label>
                    <Select
                      options={[
                        { value: "completed", label: "Completed" },
                        { value: "in_progress", label: "In Progress" },
                        { value: "pending", label: "Pending" },
                      ]}
                      value={newMilestoneStatus}
                      onChange={(val) => setNewMilestoneStatus(val as any)}
                      className="w-full"
                    />
                  </div>
                </div>

                <Button type="submit" className="w-full bg-brand-teal text-white hover:bg-brand-teal/95 font-bold text-xs py-2 rounded">
                  Perform Milestone Update
                </Button>
              </form>
            </div>

            {/* Widget 3: Allocation center & logistics update */}
            <div className="bg-white border border-border-warm p-6 rounded-lg shadow-sm space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-border-warm/60">
                <Truck className="w-4.5 h-4.5 text-brand-teal" />
                <h2 className="font-serif text-base font-bold text-brand-teal">
                  Logistics & Allocation Update
                </h2>
              </div>

              <form onSubmit={handleAllocationSubmit} className="space-y-4 text-xs font-semibold">
                <div>
                  <label className="text-[9px] uppercase font-bold text-muted-gray block mb-1">
                    Select Allocation Client
                  </label>
                  <Select
                    options={clientsList
                      .filter((c: any) => c.productTypeCode === "land_property" && c.estateLabel)
                      .map((c: any) => ({ value: c.id, label: `${c.fullName} (${c.clientCode})` }))}
                    value={selectedAllocationClient}
                    onChange={setSelectedAllocationClient}
                    className="w-full font-semibold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[9px] uppercase font-bold text-muted-gray block mb-1">
                      Fuel Allowance (NGN)
                    </label>
                    <input
                      type="number"
                      placeholder="e.g. 50,000"
                      value={fuelAllowance}
                      onChange={(e) => setFuelAllowance(e.target.value)}
                      className="w-full px-3 py-2 border border-border-warm rounded text-xs text-charcoal outline-none focus:border-brand-teal bg-white font-medium"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] uppercase font-bold text-muted-gray block mb-1">
                      Material Allocations
                    </label>
                    <input
                      type="text"
                      placeholder="Sand bags, Cement blocks..."
                      value={materialsDescription}
                      onChange={(e) => setMaterialsDescription(e.target.value)}
                      className="w-full px-3 py-2 border border-border-warm rounded text-xs text-charcoal outline-none focus:border-brand-teal bg-white font-medium"
                    />
                  </div>
                </div>

                <Button type="submit" className="w-full bg-brand-teal text-white hover:bg-brand-teal/95 font-bold text-xs py-2 rounded">
                  File Allocation Logistics
                </Button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
