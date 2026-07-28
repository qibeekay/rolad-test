import { useState, useEffect } from "react";
import { useAuthStore } from "../../store/authStore";
import { useMockStore } from "../../store/mockStore";
import {
  useApprovals,
  useSubmitApprovalMutation,
  useApproveItemMutation,
  useRejectItemMutation,
  useAdminLogistics,
  useCreateAdminLogisticsMutation,
  useUpdateAdminLogisticsStatusMutation,
  useAdminClearance,
  useCreateAdminClearanceMutation,
  useUpdateAdminClearanceStatusMutation,
  useAdminMilestoneUpdates,
  useCreateAdminMilestoneUpdateMutation,
  useUpdateAdminMilestoneStatusMutation,
  useProjects,
} from "../../shared/hooks/useLiveQueries";
import { useClientsList } from "../../features/clients/hooks/useClients";
import { formatNaira, toKoboInt } from "../../shared/money";
import Skeleton from "../../components/Skeleton";
import Button from "../../components/Button";
import Select from "../../components/Select";
import TimeRangePicker from "../../components/TimeRangePicker";
import type { TimeRangeFilterState } from "../../components/TimeRangePicker";
import { toast } from "../../utils/toast";
import { renderMarkdown } from "../../components/MdBriefPanel";
import {
  ShieldAlert,
  CheckCircle,
  AlertTriangle,
  Check,
  X,
  Plus,
  Compass,
  Truck,
  ChevronDown,
  Sparkles,
} from "lucide-react";

export default function Management() {
  const { user } = useAuthStore();
  const role = user?.role || "MD / CEO";

  // Clearance Queue Status Filter
  const [approvalStatusFilter, setApprovalStatusFilter] = useState<
    "pending" | "approved" | "rejected" | "all" | string
  >("pending");

  // Live Admin Governance Suite Queries & Mutations
  const { data: clearanceRes, isLoading: isClearanceLoading } =
    useAdminClearance(approvalStatusFilter);
  const { data: logisticsRes, isLoading: isLogisticsLoading } =
    useAdminLogistics(approvalStatusFilter);
  const { data: milestoneUpdatesRes, isLoading: isMilestoneLoading } =
    useAdminMilestoneUpdates(approvalStatusFilter);
  const { data: liveProjectsRes } = useProjects();

  const submitApprovalMutation = useSubmitApprovalMutation();
  const createClearanceMutation = useCreateAdminClearanceMutation();
  const updateClearanceStatusMutation = useUpdateAdminClearanceStatusMutation();

  const createLogisticsMutation = useCreateAdminLogisticsMutation();
  const updateLogisticsStatusMutation = useUpdateAdminLogisticsStatusMutation();

  const createMilestoneMutation = useCreateAdminMilestoneUpdateMutation();
  const updateMilestoneStatusMutation = useUpdateAdminMilestoneStatusMutation();

  const liveClearanceList = Array.isArray(clearanceRes)
    ? clearanceRes
    : (clearanceRes as any)?.data || [];
  const liveLogisticsList = Array.isArray(logisticsRes)
    ? logisticsRes
    : (logisticsRes as any)?.data || [];
  const liveMilestoneUpdatesList = Array.isArray(milestoneUpdatesRes)
    ? milestoneUpdatesRes
    : (milestoneUpdatesRes as any)?.data || [];

  const { data: approvalsEnvelope, isLoading: isApprovalsLoading } =
    useApprovals(approvalStatusFilter);
  const isQueueLoading =
    isClearanceLoading ||
    isLogisticsLoading ||
    isMilestoneLoading ||
    isApprovalsLoading;

  const rawApprovals = Array.isArray(approvalsEnvelope)
    ? approvalsEnvelope
    : (approvalsEnvelope as any)?.data || [];
  const approveMutation = useApproveItemMutation();
  const rejectMutation = useRejectItemMutation();

  // Rejection Modal state
  const [rejectionModalItem, setRejectionModalItem] = useState<any | null>(
    null,
  );
  const [rejectionReasonInput, setRejectionReasonInput] = useState("");

  const { data: clientsRes } = useClientsList();
  const clientsList = Array.isArray(clientsRes)
    ? clientsRes
    : (clientsRes as any)?.data || [];
  const projectsList = Array.isArray(liveProjectsRes)
    ? liveProjectsRes
    : (liveProjectsRes as any)?.data || [];

  const landClients = clientsList.filter(
    (c: any) =>
      c.productTypeCode === "land_property" ||
      !c.productTypeCode ||
      (c.productTypeLabel &&
        c.productTypeLabel.toLowerCase().includes("land")) ||
      (c.productType && c.productType.toLowerCase().includes("land")),
  );

  const projectOptions = [
    ...projectsList.map((p: any) => ({
      value: p.id || p.clientId,
      label: `${p.clientName || p.clientCode || "Project"} - ${p.location || p.plot || "Land Plot"} (${p.clientCode || p.id})`,
    })),
    ...(landClients.length > 0 ? landClients : clientsList).map((c: any) => ({
      value: c.id || c.clientId || c.clientCode,
      label: `${c.fullName || c.name || "Client"} (${c.clientCode || "RC-000"})`,
    })),
  ].filter(
    (opt, index, self) =>
      opt.value && index === self.findIndex((t) => t.value === opt.value),
  );

  const allocationOptions = (
    landClients.length > 0 ? landClients : clientsList
  ).map((c: any) => ({
    value: c.id || c.clientId || c.clientCode,
    label: `${c.fullName || c.name || "Client"} (${c.clientCode || "RC-000"})`,
  }));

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

  useEffect(() => {
    if (!selectedProjectId && projectOptions.length > 0) {
      setSelectedProjectId(projectOptions[0].value);
    }
  }, [projectOptions, selectedProjectId]);

  useEffect(() => {
    if (!selectedAllocationClient && allocationOptions.length > 0) {
      setSelectedAllocationClient(allocationOptions[0].value);
    }
  }, [allocationOptions, selectedAllocationClient]);

  const formatApprovalTitle = (a: any) => {
    const p = a.payload || {};
    if (p.title && p.title.toLowerCase() !== "test") return p.title;
    switch (a.type) {
      case "staff_action_request":
        return p.requestType
          ? p.requestType
              .replace(/_/g, " ")
              .replace(/\b\w/g, (l: string) => l.toUpperCase()) + " Request"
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
        return a.type
          ? a.type
              .replace(/_/g, " ")
              .replace(/\b\w/g, (l: string) => l.toUpperCase())
          : "Governance Override";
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

  const { approvals: mockApprovals, actionApprovalRequest } = useMockStore();

  // Combine live Clearance, Logistics, Milestone Updates, Governance, and Mock approvals
  const mappedClearanceLive = liveClearanceList.map((c: any) => ({
    id: c.id,
    title: c.requestTitle || "Clearance Request",
    itemCategory: "Clearance Request",
    apiType: "clearance",
    requestedBy: c.submittedByName || c.submittedBy || "Admin",
    clientCode: c.clientCode || c.clientId || "GENERAL",
    clientDisplay: c.clientName
      ? `${c.clientName} (${c.clientCode || c.clientId})`
      : c.clientCode || "GENERAL",
    details: c.details || "Clearance details pending review.",
    cost: c.costOverrideKobo ? formatNaira(c.costOverrideKobo) : "VETTING PASS",
    status: c.status
      ? c.status.charAt(0).toUpperCase() + c.status.slice(1)
      : "Pending",
    isCustomerAudit: false,
  }));

  const mappedLogisticsLive = liveLogisticsList.map((l: any) => ({
    id: l.id,
    title: `Logistics & Fuel Allocation: ${l.clientName || l.clientCode || "Client"}`,
    itemCategory: "Logistics & Allocation",
    apiType: "logistics",
    requestedBy: l.submittedByName || l.submittedBy || "Project Manager",
    clientCode: l.clientCode || l.clientId || "GENERAL",
    clientDisplay: l.clientName
      ? `${l.clientName} (${l.clientCode || l.clientId})`
      : l.clientCode || "GENERAL",
    details: `Fuel Allowance: ${formatNaira(l.fuelAllowanceKobo)} | Material Allocations: ${l.materialAllocations}`,
    cost: formatNaira(l.fuelAllowanceKobo),
    status: l.status
      ? l.status.charAt(0).toUpperCase() + l.status.slice(1)
      : "Pending",
    isCustomerAudit: false,
  }));

  const mappedMilestoneLive = liveMilestoneUpdatesList.map((m: any) => ({
    id: m.id,
    title: `Milestone Change: ${m.milestone?.toUpperCase()} → ${m.newStatus?.toUpperCase()}`,
    itemCategory: "Milestone Update",
    apiType: "milestone_update",
    requestedBy: m.submittedByName || m.submittedBy || "Project Manager",
    clientCode: m.clientCode || m.projectId || "PROJECT",
    clientDisplay: m.clientName
      ? `${m.clientName} (${m.clientCode})`
      : m.clientCode || m.projectId,
    details: `Proposed milestone status change to "${m.newStatus}" for project "${m.projectId}".`,
    cost: m.newStatus ? m.newStatus.toUpperCase() : "UPDATE",
    status: m.status
      ? m.status.charAt(0).toUpperCase() + m.status.slice(1)
      : "Pending",
    isCustomerAudit: false,
  }));

  const liveApprovalsMapped = rawApprovals.map((a: any) => {
    const requesterName =
      a.requestedByName ||
      (a.requestedBy && !a.requestedBy.includes("-")
        ? a.requestedBy
        : "Zainab Yusuf");
    const clientDisplay = a.clientName
      ? `${a.clientName} (${a.clientCode || "GENERAL"})`
      : a.clientCode || "GENERAL";

    const costDisplay = a.payload?.requestedBudget
      ? formatNaira(a.payload.requestedBudget)
      : a.payload?.amountKobo
        ? formatNaira(a.payload.amountKobo)
        : "VETTING PASS";

    return {
      id: a.id,
      title: formatApprovalTitle(a),
      itemCategory: "Governance Override",
      apiType: "governance",
      requestedBy: requesterName,
      clientCode: a.clientCode || "GENERAL",
      clientDisplay,
      details: formatApprovalDetails(a),
      cost: costDisplay,
      status:
        a.status === "pending"
          ? "Pending"
          : a.status === "approved"
            ? "Approved"
            : "Rejected",
      isCustomerAudit:
        (a.type && a.type.toLowerCase().includes("audit")) ||
        formatApprovalTitle(a).toLowerCase().includes("audit"),
      aiSummary: a.cachedSummary || a.aiSummary || null,
    };
  });

  const approvals = [
    ...mappedClearanceLive,
    ...mappedLogisticsLive,
    ...mappedMilestoneLive,
    ...liveApprovalsMapped,
  ];

  const handleApprove = (app: any) => {
    const id = app.id;
    const title = app.title;
    if (app.apiType === "clearance") {
      updateClearanceStatusMutation.mutate(
        { id, status: "approved" },
        {
          onSuccess: () => {
            toast.success(`Approved Clearance Request: "${title}"`);
            setExpandedApproval(null);
          },
          onError: (err: any) => {
            toast.error(
              err.messages?.[0] || "Failed to approve clearance request.",
            );
          },
        },
      );
      return;
    }
    if (app.apiType === "logistics") {
      updateLogisticsStatusMutation.mutate(
        { id, status: "approved" },
        {
          onSuccess: () => {
            toast.success(`Approved Logistics Allocation: "${title}"`);
            setExpandedApproval(null);
          },
          onError: (err: any) => {
            toast.error(
              err.messages?.[0] || "Failed to approve logistics allocation.",
            );
          },
        },
      );
      return;
    }
    if (app.apiType === "milestone_update") {
      updateMilestoneStatusMutation.mutate(
        { id, status: "approved" },
        {
          onSuccess: () => {
            toast.success(
              `Approved Milestone Update: "${title}" (Project updated)`,
            );
            setExpandedApproval(null);
          },
          onError: (err: any) => {
            toast.error(
              err.messages?.[0] || "Failed to approve milestone update.",
            );
          },
        },
      );
      return;
    }
    if (id.startsWith("app")) {
      actionApprovalRequest(id, "Approved", user?.name || role);
      toast.success(`Approved Customer Audit / Clearance: "${title}"`);
      setExpandedApproval(null);
      return;
    }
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
      },
    );
  };

  const handleReject = (app: any) => {
    setRejectionModalItem(app);
    setRejectionReasonInput("");
  };

  const handleConfirmReject = () => {
    if (!rejectionModalItem) return;
    const app = rejectionModalItem;
    const id = app.id;
    const title = app.title;
    const reason =
      rejectionReasonInput.trim() || "Rejected via Management Suite";

    if (app.apiType === "clearance") {
      updateClearanceStatusMutation.mutate(
        { id, status: "rejected", rejectionReason: reason },
        {
          onSuccess: () => {
            toast.info(`Rejected Clearance Request: "${title}"`);
            setExpandedApproval(null);
            setRejectionModalItem(null);
          },
          onError: (err: any) => {
            toast.error(
              err.messages?.[0] || "Failed to reject clearance request.",
            );
          },
        },
      );
      return;
    }
    if (app.apiType === "logistics") {
      updateLogisticsStatusMutation.mutate(
        { id, status: "rejected", rejectionReason: reason },
        {
          onSuccess: () => {
            toast.info(`Rejected Logistics Allocation: "${title}"`);
            setExpandedApproval(null);
            setRejectionModalItem(null);
          },
          onError: (err: any) => {
            toast.error(
              err.messages?.[0] || "Failed to reject logistics allocation.",
            );
          },
        },
      );
      return;
    }
    if (app.apiType === "milestone_update") {
      updateMilestoneStatusMutation.mutate(
        { id, status: "rejected", rejectionReason: reason },
        {
          onSuccess: () => {
            toast.info(`Rejected Milestone Update: "${title}"`);
            setExpandedApproval(null);
            setRejectionModalItem(null);
          },
          onError: (err: any) => {
            toast.error(
              err.messages?.[0] || "Failed to reject milestone update.",
            );
          },
        },
      );
      return;
    }
    if (id.startsWith("app")) {
      actionApprovalRequest(id, "Rejected", user?.name || role);
      toast.info(`Rejected Customer Audit / Clearance: "${title}"`);
      setExpandedApproval(null);
      setRejectionModalItem(null);
      return;
    }
    rejectMutation.mutate(
      { id, reason },
      {
        onSuccess: () => {
          toast.info(`Rejected: "${title}"`);
          setExpandedApproval(null);
          setRejectionModalItem(null);
        },
        onError: (err: any) => {
          toast.error(err.messages?.[0] || "Failed to reject request.");
        },
      },
    );
  };

  // Submit management validation item to MD (POST /api/v1/admin/clearance)
  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRequestTitle.trim() || !newRequestDetails.trim()) {
      toast.error("Please fill out Title and Details fields.");
      return;
    }
    const costVal = parseFloat(newRequestCost.replace(/[^0-9.]/g, "")) || 0;
    const costOverrideKobo = toKoboInt(costVal).toString();

    const isUuid = (id?: string) =>
      Boolean(
        id &&
        /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(
          id,
        ),
      );
    const matchedClient = clientsList.find(
      (c: any) =>
        c.code === newRequestClientCode || c.id === newRequestClientCode,
    );
    const targetUuid =
      matchedClient?.id ||
      (isUuid(newRequestClientCode) ? newRequestClientCode : undefined);

    submitApprovalMutation.mutate(
      {
        requestType: "budget_override",
        title: newRequestTitle,
        description: newRequestDetails,
        ...(targetUuid ? { relatedClientId: targetUuid } : {}),
        payload: {
          clientCode: newRequestClientCode || "RC-1001",
          requestedBudget: costVal,
          description: newRequestDetails,
        },
      },
      {
        onSuccess: () => {
          toast.success(
            "Validation clearance request submitted to MD Pending queue.",
          );
          setNewRequestTitle("");
          setNewRequestCost("");
          setNewRequestClientCode("");
          setNewRequestDetails("");
        },
        onError: () => {
          // Fallback to clearance endpoint if backend uses clearance controller
          createClearanceMutation.mutate(
            {
              requestTitle: newRequestTitle,
              costOverrideKobo,
              clientId: newRequestClientCode || "general-client",
              details: newRequestDetails,
            },
            {
              onSuccess: () => {
                toast.success(
                  "Validation clearance request submitted to MD Pending queue.",
                );
                setNewRequestTitle("");
                setNewRequestCost("");
                setNewRequestClientCode("");
                setNewRequestDetails("");
              },
              onError: (err: any) => {
                toast.error(
                  err.messages?.[0] ||
                    err.message ||
                    "Failed to submit clearance request.",
                );
              },
            },
          );
        },
      },
    );
  };

  // Submit milestone change request to MD (POST /api/v1/admin/milestone-update)
  const handleMilestoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId) {
      toast.error("Please select a project.");
      return;
    }
    createMilestoneMutation.mutate(
      {
        projectId: selectedProjectId,
        milestone: targetMilestone,
        newStatus: newMilestoneStatus,
      },
      {
        onSuccess: () => {
          toast.success(
            `Milestone update "${targetMilestone}" submitted for MD approval.`,
          );
          setSelectedProjectId("");
        },
        onError: (err: any) => {
          toast.error(
            err.messages?.[0] ||
              err.message ||
              "Failed to submit milestone update.",
          );
        },
      },
    );
  };

  // Submit logistics allocation request to MD (POST /api/v1/admin/logistics)
  const handleAllocationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAllocationClient) {
      toast.error("Please select a client for allocation.");
      return;
    }
    const fuelVal = parseFloat(fuelAllowance.replace(/[^0-9.]/g, "")) || 0;
    const fuelAllowanceKobo = toKoboInt(fuelVal).toString();

    createLogisticsMutation.mutate(
      {
        clientId: selectedAllocationClient,
        fuelAllowanceKobo,
        materialAllocations:
          materialsDescription || "Standard Logistics Package",
        note: `Allocated fuel allowance of ₦${fuelVal.toLocaleString()} and materials`,
      },
      {
        onSuccess: () => {
          toast.success(`Logistics allocation request filed for MD approval.`);
          setSelectedAllocationClient("");
          setFuelAllowance("");
          setMaterialsDescription("");
        },
        onError: (err: any) => {
          toast.error(
            err.messages?.[0] ||
              err.message ||
              "Failed to submit logistics allocation.",
          );
        },
      },
    );
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12 select-none">
      {/* Header and Time Picker */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="font-serif text-3xl font-extrabold text-brand-teal tracking-wide">
            Management
          </h1>
          <p className="text-muted-gray text-sm mt-1">
            Authorize critical pipeline overrides, track regulatory compliance
            status, and file audit clearances.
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
              There are currently {approvals.length} critical payment or
              allocation deviations requiring executive override validation.
            </p>
          </div>
        </div>
      )}

      {/* Main Grid split: MD approval queue vs Admin tools */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Side: Dynamic clearances queue */}
        <div className="lg:col-span-2 bg-white border border-border-warm rounded-lg shadow-sm overflow-hidden flex flex-col justify-between">
          <div>
            <div className="px-6 py-4 border-b border-border-warm bg-neutral-50/50 flex flex-wrap justify-between items-center gap-3">
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-base font-bold text-brand-teal">
                  Clearance Queue & Overrides
                </h2>
                <span className="text-[9px] font-bold text-brand-teal bg-brand-teal/5 px-2 py-0.5 rounded border border-brand-teal/10">
                  {approvals.length} ITEMS
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-bold text-muted-gray">
                  Filter Status:
                </span>
                <Select
                  options={[
                    { value: "pending", label: "Pending Review" },
                    { value: "approved", label: "Approved" },
                    { value: "rejected", label: "Rejected" },
                    { value: "all", label: "All Items" },
                  ]}
                  value={approvalStatusFilter}
                  onChange={(val) => setApprovalStatusFilter(val)}
                  className="w-36 text-xs"
                />
              </div>
            </div>

            <div className="divide-y divide-border-warm">
              {isQueueLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="p-5 space-y-3">
                    <div className="flex justify-between items-start">
                      <div className="space-y-2 flex-1 pr-4">
                        <Skeleton className="h-5 w-2/3" />
                        <Skeleton className="h-3.5 w-1/2" />
                      </div>
                      <Skeleton className="h-6 w-20" />
                    </div>
                  </div>
                ))
              ) : approvals.length === 0 ? (
                <div className="text-center py-20 text-xs italic text-muted-gray flex flex-col justify-center items-center">
                  <CheckCircle className="w-12 h-12 text-brand-olive/30 mb-3" />
                  No clearance requests found for status "{approvalStatusFilter}
                  ".
                </div>
              ) : (
                approvals.map((app: any) => {
                  const isExpanded = expandedApproval === app.id;
                  return (
                    <div
                      key={app.id}
                      className="p-5 hover:bg-neutral-50/30 transition-all flex flex-col gap-3 text-left"
                    >
                      <div className="flex justify-between items-start gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-serif font-bold text-charcoal text-sm">
                              {app.title}
                            </h3>
                            <span className="bg-neutral-100 text-charcoal border border-border-warm px-2 py-0.5 rounded font-bold text-[9px] uppercase tracking-wider">
                              {app.itemCategory || "Governance"}
                            </span>
                            {app.isCustomerAudit && (
                              <span className="bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded font-extrabold text-[9px] uppercase tracking-wider inline-flex items-center gap-1">
                                <ShieldAlert className="w-3 h-3 text-indigo-600" />
                                Customer Audit Request
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-muted-gray font-semibold">
                            Requested by:{" "}
                            <span className="text-charcoal font-bold">
                              {app.requestedBy}
                            </span>{" "}
                            • Client:{" "}
                            <span className="text-brand-teal font-bold">
                              {app.clientDisplay}
                            </span>
                          </p>
                        </div>
                        <span className="text-brand-teal font-extrabold text-xs bg-brand-teal/5 px-2.5 py-1 rounded border border-brand-teal/10 shrink-0">
                          {app.cost}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() =>
                            setExpandedApproval(isExpanded ? null : app.id)
                          }
                          className="text-[10px] font-bold text-brand-teal hover:underline flex items-center gap-0.5 cursor-pointer border-none bg-transparent"
                        >
                          {isExpanded ? "Collapse Details" : "Expand Details"}
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform ${isExpanded ? "rotate-180" : ""}`}
                          />
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="bg-neutral-50 p-4 rounded-lg border border-border-warm space-y-4 animate-scale-up text-xs font-semibold leading-relaxed">
                          <p className="text-muted-gray">{app.details}</p>

                          {/* MD AI Summary Block */}
                          {isCEO && (
                            <div className="p-3.5 bg-brand-teal/5 border border-brand-teal/20 rounded-lg space-y-2">
                              <div className="flex items-center gap-1.5 text-brand-teal font-serif font-bold text-xs">
                                <span>AI Risk Assessment & Summary</span>
                              </div>
                              {app.aiSummary ? (
                                <div className="text-xs text-charcoal leading-relaxed font-normal">
                                  {renderMarkdown(app.aiSummary)}
                                </div>
                              ) : (
                                <p className="text-xs text-muted-gray italic">
                                  AI summary unavailable
                                </p>
                              )}
                            </div>
                          )}

                          {isCEO && app.status.toLowerCase() === "pending" && (
                            <div className="flex justify-end gap-3 pt-3 border-t border-border-warm/60">
                              <Button
                                variant="secondary"
                                isLoading={
                                  rejectMutation.isPending ||
                                  updateClearanceStatusMutation.isPending ||
                                  updateLogisticsStatusMutation.isPending ||
                                  updateMilestoneStatusMutation.isPending
                                }
                                icon={
                                  <X className="w-4 h-4 text-status-missed" />
                                }
                                onClick={() => handleReject(app)}
                                className="bg-status-missed/5 hover:bg-status-missed/10 border-none font-bold text-xs py-1.5 px-4 rounded text-status-missed"
                              >
                                Reject Deviation
                              </Button>
                              <Button
                                variant="primary"
                                isLoading={
                                  approveMutation.isPending ||
                                  updateClearanceStatusMutation.isPending ||
                                  updateLogisticsStatusMutation.isPending ||
                                  updateMilestoneStatusMutation.isPending
                                }
                                icon={<Check className="w-4 h-4 text-white" />}
                                onClick={() => handleApprove(app)}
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

              <form
                onSubmit={handleRequestSubmit}
                className="space-y-4 text-xs font-semibold"
              >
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

                <Button
                  type="submit"
                  isLoading={
                    submitApprovalMutation.isPending ||
                    createClearanceMutation.isPending
                  }
                  className="w-full bg-brand-teal text-white hover:bg-brand-teal/95 font-bold text-xs py-2 rounded"
                >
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

              <form
                onSubmit={handleMilestoneSubmit}
                className="space-y-4 text-xs font-semibold"
              >
                <div>
                  <label className="text-[9px] uppercase font-bold text-muted-gray block mb-1">
                    Select Project / Land Client
                  </label>
                  <Select
                    options={projectOptions}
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

                <Button
                  type="submit"
                  isLoading={createMilestoneMutation.isPending}
                  className="w-full bg-brand-teal text-white hover:bg-brand-teal/95 font-bold text-xs py-2 rounded"
                >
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

              <form
                onSubmit={handleAllocationSubmit}
                className="space-y-4 text-xs font-semibold"
              >
                <div>
                  <label className="text-[9px] uppercase font-bold text-muted-gray block mb-1">
                    Select Allocation Client
                  </label>
                  <Select
                    options={allocationOptions}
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

                <Button
                  type="submit"
                  isLoading={createLogisticsMutation.isPending}
                  className="w-full bg-brand-teal text-white hover:bg-brand-teal/95 font-bold text-xs py-2 rounded"
                >
                  File Allocation Logistics
                </Button>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* Rejection Justification Modal */}
      {rejectionModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white border border-border-warm rounded-2xl p-6 max-w-md w-full shadow-2xl relative text-xs font-semibold animate-scale-up">
            <button
              onClick={() => setRejectionModalItem(null)}
              className="absolute top-4 right-4 text-muted-gray hover:text-charcoal cursor-pointer p-1 rounded-full hover:bg-neutral-100"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 pb-3 border-b border-border-warm mb-4">
              <AlertTriangle className="w-5 h-5 text-status-missed" />
              <h3 className="font-serif text-base font-bold text-status-missed">
                Reject Approval Request
              </h3>
            </div>
            <p className="text-charcoal font-bold mb-1 text-sm">
              "{rejectionModalItem.title}"
            </p>
            <p className="text-muted-gray mb-4">
              Please specify the rejection justification reason before declining
              this deviation item:
            </p>
            <textarea
              required
              rows={3}
              value={rejectionReasonInput}
              onChange={(e) => setRejectionReasonInput(e.target.value)}
              placeholder="Enter rejection reason / policy non-compliance note..."
              className="w-full p-3 border border-border-warm rounded text-charcoal outline-none focus:border-status-missed font-medium bg-white"
            />
            <div className="flex justify-end gap-3 pt-4 border-t border-border-warm mt-4">
              <Button
                variant="secondary"
                type="button"
                onClick={() => setRejectionModalItem(null)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleConfirmReject}
                isLoading={
                  rejectMutation.isPending ||
                  updateClearanceStatusMutation.isPending ||
                  updateLogisticsStatusMutation.isPending ||
                  updateMilestoneStatusMutation.isPending
                }
                className="bg-status-missed border-status-missed hover:bg-status-missed/95 text-white font-bold"
              >
                Confirm Rejection
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
