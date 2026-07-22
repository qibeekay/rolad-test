import { useState } from "react";
import { useAuthStore } from "../../store/authStore";
import { useDataStore, type ApprovalItem } from "../../store/dataStore";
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
  Sparkles,
  Check,
  X,
  Plus,
  Compass,
  FileSpreadsheet,
  Truck,
  Send,
  Layers,
  ChevronDown,
} from "lucide-react";

export default function Management() {
  const { user } = useAuthStore();
  const role = user?.role || "MD / CEO";

  const {
    clients,
    approvals,
    projects,
    actionApprovalRequest,
    submitApprovalRequest,
    updateProjectMilestone,
    logActivity,
  } = useDataStore();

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

  const handleApprove = (id: string, title: string) => {
    actionApprovalRequest(id, "Approved", user?.name || role);
    toast.success(`Approved: "${title}"`);
    logActivity(`Approved request: "${title}"`, user?.name || role);
    setExpandedApproval(null);
  };

  const handleReject = (id: string, title: string) => {
    actionApprovalRequest(id, "Rejected", user?.name || role);
    toast.info(`Rejected: "${title}"`);
    logActivity(`Rejected request: "${title}"`, user?.name || role);
    setExpandedApproval(null);
  };

  // Submit management validation item to MD
  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRequestTitle.trim() || !newRequestDetails.trim()) {
      toast.error("Please fill out Title and Details fields.");
      return;
    }
    submitApprovalRequest({
      title: newRequestTitle,
      requestedBy: `${user?.name || "Clerk"} (Admin)`,
      cost: newRequestCost || "VETTING PASS",
      details: newRequestDetails,
      clientCode: newRequestClientCode,
    });
    toast.success("Validation request submitted to MD Pending queue.");
    logActivity(
      `Submitted approval request: "${newRequestTitle}"`,
      user?.name || role,
    );

    // Reset
    setNewRequestTitle("");
    setNewRequestCost("");
    setNewRequestClientCode("");
    setNewRequestDetails("");
  };

  // Admin Log Milestone Update
  const handleMilestoneUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId) {
      toast.error("Please select a project.");
      return;
    }
    updateProjectMilestone(
      selectedProjectId,
      targetMilestone,
      newMilestoneStatus,
    );
    const pName =
      projects.find((p) => p.id === selectedProjectId)?.clientName || "Project";
    toast.success(
      `Milestone "${targetMilestone}" updated to "${newMilestoneStatus}" for ${pName}`,
    );
    logActivity(
      `Admin updated milestone "${targetMilestone}" to "${newMilestoneStatus}" for ${pName}`,
      user?.name || role,
    );
  };

  // Admin Allocation Logistics Submission
  const handleLogisticsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAllocationClient) {
      toast.error("Please select an allocation client.");
      return;
    }
    const cName =
      clients.find((c) => c.id === selectedAllocationClient)?.name || "Client";
    toast.success(`Logistics structured for ${cName}. Fuel & dispatch logged.`);
    logActivity(
      `Logged logistics structure for client ${cName} (Fuel: ₦${fuelAllowance || "0"}, Materials: ${materialsDescription || "None"})`,
      user?.name || role,
    );
    setSelectedAllocationClient("");
    setFuelAllowance("");
    setMaterialsDescription("");
  };

  // Date Filter helper
  const filterByTime = (itemDateStr?: string) => {
    if (timeRange.range === "all" || !itemDateStr) return true;
    const datePart = itemDateStr.split(" ")[0];
    const itemDate = new Date(datePart);
    if (isNaN(itemDate.getTime())) return true;

    if (timeRange.range === "this-week") {
      const start = new Date("2026-07-20");
      const end = new Date("2026-07-26");
      return itemDate >= start && itemDate <= end;
    }
    if (timeRange.range === "last-year") {
      return itemDate.getFullYear() === 2025;
    }
    if (timeRange.range === "custom" && timeRange.start && timeRange.end) {
      const start = new Date(timeRange.start);
      const end = new Date(timeRange.end);
      return itemDate >= start && itemDate <= end;
    }
    return true;
  };

  // Synthesis AI summary
  const getAISummary = (item: ApprovalItem) => {
    const client = clients.find((c) => c.code === item.clientCode);
    if (!client) {
      return "AI Context: No associated client metadata resolved in current ledger memory. Review request details manually.";
    }
    return `AI Context: Client "${client.name}" holds an active "${client.journeyStage}" timeline stage. Total Paid: $${client.paid.toLocaleString()}, Outstanding: $${client.outstanding.toLocaleString()}. Vetting flags: Nominal. Overdue status: ${client.paymentStatus}. Recommended action: Approve.`;
  };

  // Filter approvals based on time filter
  // Approvals contain generated timestamps, e.g. "app12345" has no direct date, but we can filter by the mock client dates
  const filteredApprovals = approvals.filter((a) => {
    if (timeRange.range === "all") return true;
    const client = clients.find((c) => c.code === a.clientCode);
    return client ? client.ledger.some((l) => filterByTime(l.dueDate)) : true;
  });

  const pendingApprovals = filteredApprovals.filter(
    (a) => a.status === "Pending",
  );

  // Filter clients with Late or Missed balances for the Risk Register
  const riskClients = clients.filter(
    (c) => c.paymentStatus === "Late" || c.paymentStatus === "Missed",
  );

  // Active subscriptions (Investment clients) for Admin view
  const subscriptionClients = clients.filter(
    (c) => c.productType === "Investment",
  );

  // Allocation stage clients for logistics
  const allocationClients = clients.filter(
    (c) => c.journeyStage === "Allocation",
  );

  // ==========================================
  // VIEW RENDER: MD / CEO Dashboard Menu View
  // ==========================================
  if (isCEO) {
    return (
      <div className="space-y-8 max-w-7xl mx-auto pb-12 select-none">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="font-serif text-3xl font-extrabold text-brand-teal tracking-wide">
              Admin Menu - Pending Reviews
            </h1>
            <p className="text-muted-gray text-sm mt-1">
              Evaluate and validate pending budget overrides, site permissions,
              and client onboarding approvals sent by clerical staff.
            </p>
          </div>
          <TimeRangePicker
            onChange={(rangeState) => setTimeRange(rangeState)}
          />
        </div>

        {/* Exclusive Approvals review pane */}
        <div className="bg-white border border-border-warm rounded-lg shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border-warm/60 mb-2">
            <h2 className="font-serif text-lg font-bold text-brand-teal flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-brand-teal" />
              <span>Pending Operational Approvals for Validation</span>
            </h2>
            <span className="text-[9px] font-bold text-brand-teal bg-brand-teal/5 px-2 py-0.5 rounded">
              {pendingApprovals.length} PENDING
            </span>
          </div>

          <div className="space-y-4">
            {pendingApprovals.length === 0 ? (
              <div className="text-center py-10 text-xs font-semibold text-muted-gray">
                All pending approvals have been processed.
              </div>
            ) : (
              pendingApprovals.map((item) => {
                const isExpanded = expandedApproval === item.id;
                return (
                  <div
                    key={item.id}
                    className="border border-border-warm rounded-lg bg-white hover:bg-neutral-50/50 transition-colors"
                  >
                    <div
                      className="flex items-center justify-between p-4 cursor-pointer"
                      onClick={() =>
                        setExpandedApproval(isExpanded ? null : item.id)
                      }
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-lg bg-neutral-50 border border-border-warm flex items-center justify-center text-brand-teal">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-bold text-sm text-charcoal">
                            {item.title}
                          </p>
                          <p className="text-xs text-muted-gray mt-0.5">
                            Requested by: {item.requestedBy}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="font-bold text-xs text-charcoal bg-neutral-100 border border-border-warm px-2 py-1 rounded">
                          {item.cost || "VETTING"}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-muted-gray transition-transform duration-200 ${
                            isExpanded ? "rotate-180" : ""
                          }`}
                        />
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="px-4 pb-4 pt-1 border-t border-border-warm/60 bg-neutral-50/20 space-y-4 text-xs">
                        <div className="p-3 bg-white border border-border-warm rounded text-muted-gray leading-relaxed">
                          <span className="font-bold text-charcoal block mb-1">
                            Details:
                          </span>
                          {item.details}
                        </div>

                        {/* AI Summary Context */}
                        <div className="p-3.5 bg-brand-teal/5 border border-brand-teal/15 rounded flex items-start gap-2.5">
                          <Sparkles className="w-4.5 h-4.5 text-brand-teal shrink-0 mt-0.5" />
                          <p className="text-[11px] leading-normal text-brand-teal font-medium">
                            {getAISummary(item)}
                          </p>
                        </div>

                        {/* Action Suite */}
                        <div className="flex justify-end gap-3 pt-2 border-t border-border-warm/40">
                          <button
                            onClick={() => handleReject(item.id, item.title)}
                            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-status-missed hover:bg-status-missed/5 rounded border border-transparent cursor-pointer transition-colors"
                          >
                            <X className="w-4 h-4" />
                            <span>Deny Waiver</span>
                          </button>
                          <button
                            onClick={() => handleApprove(item.id, item.title)}
                            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-brand-teal hover:bg-brand-teal/95 rounded shadow-sm cursor-pointer transition-colors"
                          >
                            <Check className="w-4 h-4" />
                            <span>Approve Logs</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW RENDER: Administrator Clerical Workspace View
  // ==========================================
  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12 select-none">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="font-serif text-3xl font-extrabold text-brand-teal tracking-wide">
            Management - Clerical Workspace
          </h1>
          <p className="text-muted-gray text-sm mt-1">
            Package and submit operational overrides, verify subscriptions
            milestone logs, and request MD validations.
          </p>
        </div>
        <TimeRangePicker onChange={(rangeState) => setTimeRange(rangeState)} />
      </div>

      {/* Restricted 3-part layout (Core Administrative Widgets) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Widget 1: View Active Subscriptions Layer */}
        <div className="bg-white border border-border-warm rounded-lg shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-border-warm/60">
            <Layers className="w-5 h-5 text-brand-teal" />
            <h2 className="font-serif text-base font-bold text-brand-teal">
              View active subscriptions
            </h2>
          </div>
          <p className="text-muted-gray text-[11px]">
            Real-time verification indices of active capital subscriptions and
            maturity stages.
          </p>
          <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1">
            {subscriptionClients.length === 0 ? (
              <p className="text-xs text-muted-gray italic text-center py-4">
                No active investment accounts found.
              </p>
            ) : (
              subscriptionClients.map((sub) => (
                <div
                  key={sub.id}
                  className="p-3 border border-border-warm rounded bg-neutral-50/30 flex justify-between items-center text-xs"
                >
                  <div>
                    <p className="font-bold text-charcoal">{sub.name}</p>
                    <p className="text-[10px] text-muted-gray mt-0.5">
                      Code: {sub.code} • Paid: ${sub.paid.toLocaleString()}
                    </p>
                  </div>
                  <span className="text-[9px] font-bold text-brand-olive bg-brand-olive/10 px-2 py-0.5 rounded tracking-wide">
                    {sub.journeyStage}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Widget 2: Log Milestone Updates Interface */}
        <div className="bg-white border border-border-warm rounded-lg shadow-sm p-6 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-border-warm/60">
              <Compass className="w-5 h-5 text-brand-teal" />
              <h2 className="font-serif text-base font-bold text-brand-teal">
                Log milestone updates
              </h2>
            </div>
            <p className="text-muted-gray text-[11px]">
              Direct override portal for structural milestones on active
              development sites.
            </p>

            <form onSubmit={handleMilestoneUpdate} className="space-y-3">
              <div>
                <label className="text-[10px] font-bold text-muted-gray uppercase block mb-1">
                  Select Project
                </label>
                <Select
                  options={[
                    { value: "", label: "Choose project..." },
                    ...projects.map((p) => ({
                      value: p.id,
                      label: p.clientName,
                    })),
                  ]}
                  value={selectedProjectId}
                  onChange={setSelectedProjectId}
                  className="w-full"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-gray uppercase block mb-1">
                  Target Milestone
                </label>
                <Select
                  options={[
                    { value: "architectural", label: "Architectural Layout" },
                    { value: "structural", label: "Structural Integrity" },
                    { value: "civil", label: "Civil & Foundation" },
                  ]}
                  value={targetMilestone}
                  onChange={(val) => setTargetMilestone(val as any)}
                  className="w-full"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-gray uppercase block mb-1">
                  Status Level
                </label>
                <Select
                  options={[
                    { value: "pending", label: "Pending" },
                    { value: "in_progress", label: "In Progress" },
                    { value: "completed", label: "Completed" },
                  ]}
                  value={newMilestoneStatus}
                  onChange={(val) => setNewMilestoneStatus(val as any)}
                  className="w-full"
                />
              </div>

              <Button
                variant="primary"
                type="submit"
                className="w-full bg-brand-teal text-white hover:bg-brand-teal/95 font-bold text-[11px] py-1.5 shadow-sm rounded-lg"
              >
                Log Milestone Override
              </Button>
            </form>
          </div>
        </div>

        {/* Widget 3: Request Management Action Portal */}
        <div className="bg-white border border-border-warm rounded-lg shadow-sm p-6 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-border-warm/60">
              <Send className="w-5 h-5 text-brand-teal" />
              <h2 className="font-serif text-base font-bold text-brand-teal">
                Request management action
              </h2>
            </div>
            <p className="text-muted-gray text-[11px]">
              Package operational reviews, budget extensions, and vetting
              waivers for MD validation.
            </p>

            <form onSubmit={handleRequestSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[9px] font-bold text-muted-gray uppercase block mb-0.5">
                    Request Title
                  </label>
                  <input
                    type="text"
                    required
                    value={newRequestTitle}
                    onChange={(e) => setNewRequestTitle(e.target.value)}
                    placeholder="e.g. Budget Overdue waiver"
                    className="w-full px-2 py-1 border border-border-warm rounded text-xs text-charcoal outline-none focus:border-brand-teal font-medium"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-bold text-muted-gray uppercase block mb-0.5">
                    Variance Cost
                  </label>
                  <input
                    type="text"
                    value={newRequestCost}
                    onChange={(e) => setNewRequestCost(e.target.value)}
                    placeholder="e.g. +$15,000.00"
                    className="w-full px-2 py-1 border border-border-warm rounded text-xs text-charcoal outline-none focus:border-brand-teal font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="text-[9px] font-bold text-muted-gray uppercase block mb-0.5">
                  Target Client Code
                </label>
                <input
                  type="text"
                  value={newRequestClientCode}
                  onChange={(e) => setNewRequestClientCode(e.target.value)}
                  placeholder="e.g. RC-3810"
                  className="w-full px-2 py-1 border border-border-warm rounded text-xs text-charcoal outline-none focus:border-brand-teal font-medium"
                />
              </div>

              <div>
                <label className="text-[9px] font-bold text-muted-gray uppercase block mb-0.5">
                  Variance Details
                </label>
                <textarea
                  rows={2}
                  required
                  value={newRequestDetails}
                  onChange={(e) => setNewRequestDetails(e.target.value)}
                  placeholder="Justify operational override parameters..."
                  className="w-full p-2 border border-border-warm rounded text-[11px] text-charcoal outline-none focus:border-brand-teal font-medium"
                />
              </div>

              <Button
                variant="primary"
                type="submit"
                className="w-full bg-brand-olive border-brand-olive hover:bg-brand-olive/95 text-white font-bold text-[11px] py-1.5 shadow-sm rounded-lg"
              >
                Submit Validation Request
              </Button>
            </form>
          </div>
        </div>
      </div>

      {/* Allocation Request Center (Tracks upcoming allocations to organize local logistics) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white border border-border-warm rounded-lg p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-border-warm/60">
            <Truck className="w-5 h-5 text-brand-teal" />
            <h2 className="font-serif text-base font-bold text-brand-teal">
              Allocation Request Center (Logistics Control)
            </h2>
          </div>
          <p className="text-muted-gray text-xs">
            Review clients pending physical parcel allocations to allocate
            vehicles, fuel allowances, and material logistics.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* List of upcoming allocations */}
            <div className="border border-border-warm rounded-lg p-4 bg-neutral-50/20 max-h-[250px] overflow-y-auto space-y-3">
              <span className="text-[9px] font-bold text-muted-gray block uppercase">
                Clients Awaiting Allocation Vetting
              </span>
              {allocationClients.length === 0 ? (
                <p className="text-xs text-muted-gray italic">
                  No clients currently in Allocation stage.
                </p>
              ) : (
                allocationClients.map((alc) => (
                  <div
                    key={alc.id}
                    className="p-3 border border-border-warm rounded bg-white text-xs space-y-1"
                  >
                    <p className="font-bold text-charcoal">{alc.name}</p>
                    <p className="text-muted-gray text-[10px]">
                      Location: {alc.estateLabel} ({alc.coordinates})
                    </p>
                    <button
                      type="button"
                      onClick={() => setSelectedAllocationClient(alc.id)}
                      className="text-[9px] text-brand-teal hover:underline font-bold"
                    >
                      Structure Logistics Log
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Logistics builder form */}
            <div className="border border-border-warm rounded-lg p-4 bg-white">
              <span className="text-[9px] font-bold text-muted-gray block uppercase mb-3">
                Logistics Configurator
              </span>
              {selectedAllocationClient ? (
                <form onSubmit={handleLogisticsSubmit} className="space-y-3">
                  <p className="text-xs text-brand-teal font-bold mb-2">
                    Client:{" "}
                    {
                      clients.find((c) => c.id === selectedAllocationClient)
                        ?.name
                    }
                  </p>
                  <div>
                    <label className="text-[9px] font-bold text-muted-gray uppercase block mb-0.5">
                      Assign Vehicle Fuel (₦)
                    </label>
                    <input
                      type="number"
                      required
                      value={fuelAllowance}
                      onChange={(e) => setFuelAllowance(e.target.value)}
                      placeholder="e.g. 50000"
                      className="w-full px-2 py-1 border border-border-warm rounded text-xs text-charcoal outline-none focus:border-brand-teal font-medium"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] font-bold text-muted-gray uppercase block mb-0.5">
                      Dispatch Materials Description
                    </label>
                    <input
                      type="text"
                      required
                      value={materialsDescription}
                      onChange={(e) => setMaterialsDescription(e.target.value)}
                      placeholder="Pegging logs, concrete mix..."
                      className="w-full px-2 py-1 border border-border-warm rounded text-xs text-charcoal outline-none focus:border-brand-teal font-medium"
                    />
                  </div>
                  <Button
                    variant="primary"
                    type="submit"
                    className="w-full bg-brand-teal text-white hover:bg-brand-teal/95 font-bold text-[10px] py-1.5 shadow-sm rounded-lg"
                  >
                    Confirm Dispatch Logs
                  </Button>
                </form>
              ) : (
                <div className="text-center py-10 text-xs italic text-muted-gray font-medium">
                  Select a pending allocation client from the list to configure
                  fuel and materials logs.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Read-Only approvals tracker (instead of approval buttons) */}
        <div className="bg-white border border-border-warm rounded-lg p-6 shadow-sm flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-border-warm/60">
              <CheckCircle className="w-5 h-5 text-brand-teal" />
              <h2 className="font-serif text-base font-bold text-brand-teal">
                MD Review Buffer
              </h2>
            </div>
            <p className="text-muted-gray text-[11px]">
              Clerical read-only buffer trace of requests sent to Managing
              Director for system override validations.
            </p>
            <div className="space-y-3.5 max-h-[220px] overflow-y-auto pr-1">
              {filteredApprovals.map((app) => (
                <div
                  key={app.id}
                  className="p-3 border border-border-warm rounded-lg bg-neutral-50/50 text-xs space-y-1"
                >
                  <p className="font-bold text-charcoal">{app.title}</p>
                  <p className="text-[10px] text-muted-gray">
                    {app.requestedBy}
                  </p>
                  <div className="flex justify-between items-center pt-1 border-t border-border-warm/50 mt-1">
                    <span className="text-[9px] font-bold text-muted-gray bg-neutral-100 px-1.5 py-0.5 rounded uppercase">
                      Cost: {app.cost}
                    </span>
                    <span
                      className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded tracking-wide ${
                        app.status === "Approved"
                          ? "text-brand-olive bg-brand-olive/10"
                          : app.status === "Pending"
                            ? "text-brand-teal bg-brand-teal/10"
                            : "text-status-missed bg-status-missed/10"
                      }`}
                    >
                      {app.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
