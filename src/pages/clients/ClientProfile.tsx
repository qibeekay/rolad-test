import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import { useDataStore, type LandItem } from "../../store/dataStore";
import { toast } from "../../utils/toast";
import Button from "../../components/Button";
import Select from "../../components/Select";
import TimeRangePicker from "../../components/TimeRangePicker";
import type { TimeRangeFilterState } from "../../components/TimeRangePicker";
import {
  ArrowLeft,
  Calendar,
  DollarSign,
  FileText,
  MapPin,
  MessageSquare,
  Sparkles,
  CheckCircle,
  Clock,
  AlertTriangle,
  User,
  Plus,
  Compass,
  ArrowRight,
  X,
  ShieldCheck,
  Megaphone,
} from "lucide-react";

export default function ClientProfile() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const role = user?.role || "MD / CEO";

  const {
    clients,
    activities,
    updateClientStage,
    updateClientCampaignDetails,
    updateClientClosureAgent,
    updateClientLands,
    logPayment,
    addJournalNote,
    toggleDocumentStatus,
    logActivity,
    submitApprovalRequest,
  } = useDataStore();

  const client = clients.find((c) => c.id === id);

  // States
  const [showMessageDrawer, setShowMessageDrawer] = useState(false);
  const [draftedMessage, setDraftedMessage] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [newNote, setNewNote] = useState("");
  const [selectedStage, setSelectedStage] = useState("");

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewName, setPreviewName] = useState<string | null>(null);

  // Time range filter for Ledger
  const [timeRange, setTimeRange] = useState<TimeRangeFilterState>({
    range: "all",
  });

  // Customer Audit Request Modal State (Client Manager)
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [auditDepartment, setAuditDepartment] = useState<
    "Accounts" | "Admin" | "Projects"
  >("Accounts");
  const [auditParams, setAuditParams] = useState("");

  // Claim Business Modal State (Sales)
  const [showClaimModal, setShowClaimModal] = useState(false);
  const [salesValidationCode, setSalesValidationCode] = useState("");

  // Marketing Edit Campaign State
  const [isEditingCampaign, setIsEditingCampaign] = useState(false);
  const [campaignInput, setCampaignInput] = useState(
    client?.campaignDetails || "",
  );

  if (!client) {
    return (
      <div className="text-center py-20">
        <h1 className="font-serif text-2xl font-bold text-charcoal">
          Client Not Found
        </h1>
        <Button onClick={() => navigate("/clients")} className="mt-4">
          Back to Directory
        </Button>
      </div>
    );
  }

  // Role permissions checking
  const isMarketing = role === "Marketing Officer";
  const isProjectManager = role === "Project Manager";
  const isClientRelations = role === "Client Relations Officer";
  const isSales = role === "Sales Officer";
  const isAccountsLead = role === "Accounts Lead";
  const isAdmin = role === "Administrator";
  const isCEO = role === "MD / CEO";

  const canUpdateStage = isCEO || isAdmin || isClientRelations;

  // Financial level access
  const hideFinance = isMarketing || isProjectManager;
  const isSummaryFinance = isClientRelations || isSales;
  const isFullFinance = isCEO || isAdmin || isAccountsLead;

  // Doc uploads access
  const canUploadDocs = isClientRelations || isAdmin || isCEO || isAccountsLead;

  // Stages channels
  const landStages = [
    "Subscription Form",
    "Payment & Setup",
    "Awaiting Allocation",
    "Upcoming Handover",
  ];
  const investStages = [
    "Subscription Form",
    "Payment & Setup",
    "Verification",
    "Maturity",
    "Payment Rollover",
  ];
  const stages =
    client.productType === "Land & Property" ? landStages : investStages;

  const activeStageIndex = stages.indexOf(client.journeyStage);

  // Helper to resolve milestone completion dates and times
  const getStageTimestamp = (stageName: string, idx: number) => {
    // 1. Try to find in activities
    const match = activities.find(
      (act) =>
        (act.message.includes(client.name) ||
          act.message.includes(client.code)) &&
        (act.message.includes(stageName) ||
          (stageName === "Subscription Form" &&
            (act.message.includes("initialized") ||
              act.message.includes("onboarded")))),
    );
    if (match) return match.timestamp;

    // 2. Try to find in journalNotes
    if (client.journalNotes) {
      const noteMatch = client.journalNotes.find(
        (note) =>
          note.toLowerCase().includes(stageName.toLowerCase()) ||
          (stageName === "Payment & Setup" &&
            note.toLowerCase().includes("payment")),
      );
      if (noteMatch) {
        const tsMatch = noteMatch.match(/\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/);
        if (tsMatch) return tsMatch[0];
      }
    }

    // 3. Fallback mock date using historical sequencing
    const baseDate = new Date("2026-06-15 09:30:00");
    baseDate.setDate(baseDate.getDate() + idx * 4); // spaced 4 days apart
    const pad = (n: number) => n.toString().padStart(2, "0");
    return `${baseDate.getFullYear()}-${pad(baseDate.getMonth() + 1)}-${pad(baseDate.getDate())} ${pad(baseDate.getHours())}:${pad(baseDate.getMinutes())}:${pad(baseDate.getSeconds())}`;
  };

  const handleStageChangeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStage) return;

    updateClientStage(client.id, selectedStage);
    toast.success(`Journey stage updated to "${selectedStage}".`);
    logActivity(
      `Updated journey stage for client "${client.name}" to "${selectedStage}"`,
      user?.name || role,
    );
  };

  const handleRecordPayment = (invoiceId: string, amount: number) => {
    logPayment(client.id, invoiceId, amount);
    toast.success(
      `Recorded payment of $${amount.toLocaleString()} for ${client.name}.`,
    );
    logActivity(
      `Recorded payment of $${amount.toLocaleString()} for client "${client.name}"`,
      user?.name || role,
    );
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;

    addJournalNote(client.id, newNote);
    toast.success("Journal note recorded.");
    logActivity(
      `Added site journal note for client "${client.name}"`,
      user?.name || role,
    );
    setNewNote("");
  };

  const handleGenerateMessage = (template: string) => {
    setSelectedTemplate(template);
    let msg = "";
    if (template === "late_payment") {
      msg = `Subject: Urgent - Payment Settlement Required (Ref: ${client.code})\n\nDear ${client.name},\n\nThis is a notification regarding your overdue balance of $${client.overdue.toLocaleString()} for the ${client.productType} installment plan. Please contact the Accounts Desk to settle outstanding amounts immediately.\n\nWarm regards,\nRolad Ops Operations`;
    } else if (template === "allocation_milestone") {
      msg = `Subject: Landmark Allocation Allocation Confirmed (Ref: ${client.code})\n\nDear ${client.name},\n\nWe are pleased to inform you that your milestone assessment is complete. Your land allotment at ${client.estateLabel || "Lekki Corridor"} has been plotted at coordinates: ${client.coordinates || "6.4000 N"}.\n\nBest regards,\nRolad Development Team`;
    } else if (template === "welcome_check") {
      msg = `Subject: Rolad Ops Portal Access (Ref: ${client.code})\n\nDear ${client.name},\n\nYour profile has successfully cleared compliance biometrics vetting. Welcome to your secure investment portal.\n\nSincerely,\nClient Relations Suite`;
    }
    setDraftedMessage(msg);
  };

  // Submit Customer Audit Request (Client Manager Only)
  const handleAuditRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!auditParams.trim()) {
      toast.error("Please fill out review parameters.");
      return;
    }
    submitApprovalRequest({
      title: `Client Audit: ${client.name} (${auditDepartment})`,
      requestedBy: `${user?.name || "Client Manager"} (Client Relations)`,
      details: `Audit parameters: ${auditParams}`,
      cost: "AUDIT NEEDED",
      clientCode: client.code,
    });
    toast.success(
      `Audit workflow requested from the ${auditDepartment} department.`,
    );
    logActivity(
      `Manager requested customer audit for "${client.name}" from ${auditDepartment}`,
      user?.name || role,
    );
    setShowAuditModal(false);
    setAuditParams("");
  };

  // Claim Business (Sales Only)
  const handleClaimBusiness = (e: React.FormEvent) => {
    e.preventDefault();
    // Sales Validation check
    if (salesValidationCode !== "SALES-99") {
      toast.error("Invalid Sales Validation credentials code.");
      return;
    }
    updateClientClosureAgent(client.id, user?.name || role);
    toast.success(
      `Business claimed successfully! You are now logged as closing agent.`,
    );
    logActivity(
      `Sales officer claimed closing agent ownership for client ${client.name}`,
      user?.name || role,
    );
    setShowClaimModal(false);
    setSalesValidationCode("");
  };

  // Save Campaign Details (Marketing Only)
  const handleSaveCampaignDetails = () => {
    updateClientCampaignDetails(client.id, campaignInput);
    toast.success("Campaign details synced system-wide.");
    logActivity(
      `Marketing updated campaign details for client ${client.name} to "${campaignInput}"`,
      user?.name || role,
    );
    setIsEditingCampaign(false);
  };

  // Time filter ledger rows
  const filterLedgerTime = (itemDateStr: string) => {
    if (timeRange.range === "all") return true;
    const date = new Date(itemDateStr);
    if (isNaN(date.getTime())) return true;

    if (timeRange.range === "this-week") {
      const start = new Date("2026-07-20");
      const end = new Date("2026-07-26");
      return date >= start && date <= end;
    }
    if (timeRange.range === "last-year") {
      return date.getFullYear() === 2025;
    }
    if (timeRange.range === "custom" && timeRange.start && timeRange.end) {
      const start = new Date(timeRange.start);
      const end = new Date(timeRange.end);
      return date >= start && date <= end;
    }
    return true;
  };

  const filteredLedger = client.ledger.filter((item) =>
    filterLedgerTime(item.dueDate),
  );

  // Decoupled Lands list setup
  const clientLands =
    client.lands ||
    (client.productType === "Land & Property" && client.estateLabel
      ? [
          {
            id: `${client.id}-l1`,
            name: `${client.name} Plot 1`,
            estateLabel: client.estateLabel,
            coordinates: client.coordinates || "6.4000° N, 3.4000° E",
            status: "Active Land Development",
          },
        ]
      : []);

  // Render CRO (Client Relations Officer) Restricted View
  if (isClientRelations) {
    return (
      <div className="space-y-8 max-w-7xl mx-auto pb-12 select-none relative">
        {/* Header Ribbon */}
        <div className="bg-white border border-border-warm rounded-lg p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-xs font-bold text-brand-teal bg-brand-teal/5 px-2 py-0.5 rounded border border-brand-teal/10">
                {client.code}
              </span>
              <span className="font-sans text-[9px] font-extrabold uppercase bg-brand-olive text-white px-2 py-0.5 rounded tracking-wide">
                {client.productType}
              </span>
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-brand-lime animate-pulse" />
            </div>
            <h1 className="font-serif text-2xl font-extrabold text-charcoal tracking-wide">
              {client.name}
            </h1>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-gray">
              <span>Phone: {client.phone}</span>
              <span>•</span>
              <span>Email: {client.email}</span>
              <span>•</span>
              <span>Sales Agent: {client.closureAgent || "None"}</span>
            </div>
          </div>

          {/* Action Suite (Audit Request) */}
          <div className="flex flex-wrap gap-3">
            <Button
              variant="primary"
              onClick={() => setShowAuditModal(true)}
              className="bg-brand-teal text-white hover:bg-brand-teal/95 font-bold text-xs px-4 py-2 rounded-lg"
            >
              Customer Audit Request
            </Button>
          </div>
        </div>

        {/* Quick action stage updater for Client Relations */}
        <div className="p-4 bg-neutral-50 rounded border border-border-warm/60 animate-fade-in">
          <form
            onSubmit={handleStageChangeSubmit}
            className="flex gap-2 items-center"
          >
            <div>
              <label className="text-[8px] uppercase font-bold text-muted-gray tracking-wider block mb-1">
                Step Journey Stage
              </label>
              <Select
                options={stages.map((st) => ({ value: st, label: st }))}
                value={selectedStage || client.journeyStage}
                onChange={setSelectedStage}
              />
            </div>
            <Button
              variant="primary"
              type="submit"
              className="text-[10px] py-2 px-3 bg-brand-teal text-white hover:bg-brand-teal/95 rounded mt-3 font-bold"
            >
              Update Stage
            </Button>
          </form>
        </div>

        {/* Restricted Columns Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Active Land Development timeline card */}
          <div className="lg:col-span-2 bg-white border border-border-warm rounded-lg p-6 shadow-sm">
            <h2 className="font-serif text-lg font-bold text-brand-teal mb-6 pb-2 border-b border-border-warm/60">
              Active Land Development Timeline
            </h2>
            <div className="relative pl-6 border-l-2 border-border-warm/85 space-y-6 ml-3">
              {stages.map((stage, index) => {
                const isActive = index <= activeStageIndex;
                const isCurrent = index === activeStageIndex;

                return (
                  <div key={stage} className="relative">
                    <div
                      className={`absolute -left-[31px] top-0.5 w-4.5 h-4.5 rounded-full border-2 flex items-center justify-center transition-all ${
                        isCurrent
                          ? "bg-brand-lime border-brand-teal scale-110 z-10"
                          : isActive
                            ? "bg-brand-teal border-brand-teal"
                            : "bg-white border-border-warm"
                      }`}
                    >
                      {isActive && (
                        <CheckCircle
                          className={`w-3 h-3 ${isCurrent ? "text-brand-teal" : "text-white"}`}
                        />
                      )}
                    </div>
                    <div className="ml-2">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <h3
                          className={`font-serif text-sm font-bold leading-none ${
                            isCurrent
                              ? "text-brand-teal"
                              : isActive
                                ? "text-charcoal"
                                : "text-muted-gray/50"
                          }`}
                        >
                          {stage}
                        </h3>
                        {isActive && (
                          <span className="text-[9px] font-mono text-muted-gray flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-brand-teal" />
                            {getStageTimestamp(stage, index)}
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-muted-gray mt-1 leading-normal">
                        {isCurrent
                          ? "Current Operational Stage. Access checks verified."
                          : isActive
                            ? "Milestone completed and archived."
                            : "Anticipated downstream milestone."}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Upcoming Allocation Preview Block */}
          <div className="bg-white border border-border-warm rounded-lg p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-border-warm/60">
              <Compass className="w-4.5 h-4.5 text-brand-teal" />
              <h2 className="font-serif text-base font-bold text-brand-teal">
                Upcoming Allocation Preview
              </h2>
            </div>
            {client.productType === "Land & Property" ? (
              <div className="text-xs space-y-3.5 text-charcoal">
                <div>
                  <span className="font-bold text-muted-gray block uppercase text-[9px] tracking-wider mb-0.5">
                    Estate Label
                  </span>
                  <span className="font-semibold text-charcoal">
                    {client.estateLabel || "Lekki Oceanfront"}
                  </span>
                </div>
                <div>
                  <span className="font-bold text-muted-gray block uppercase text-[9px] tracking-wider mb-0.5">
                    Plot Coordinates
                  </span>
                  <span className="font-mono text-brand-teal font-medium">
                    {client.coordinates || "6.4000° N, 3.4000° E"}
                  </span>
                </div>
                <div className="p-3 bg-brand-olive/5 border border-brand-olive/10 rounded-lg flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-brand-olive" />
                  <span className="text-[10px] font-bold text-brand-olive">
                    Down Payment Reconciled
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted-gray italic">
                No allocation previews are required for financial investment
                contracts.
              </p>
            )}
          </div>
        </div>

        {/* Customer Audit request modal */}
        {showAuditModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/60 backdrop-blur-sm p-4">
            <div className="bg-white border border-border-warm rounded-2xl p-6 max-w-md w-full shadow-2xl relative animate-scale-up text-xs font-semibold">
              <button
                onClick={() => setShowAuditModal(false)}
                className="absolute top-4 right-4 text-muted-gray hover:text-charcoal cursor-pointer p-1 rounded-full hover:bg-neutral-100"
              >
                ✕
              </button>
              <h3 className="font-serif text-lg font-bold text-brand-teal mb-4 uppercase tracking-wider">
                Initiate Customer Audit Request
              </h3>
              <form onSubmit={handleAuditRequestSubmit} className="space-y-4">
                <div>
                  <label className="text-[9px] uppercase block mb-1">
                    Target Review Department
                  </label>
                  <Select
                    options={[
                      {
                        value: "Accounts",
                        label: "Accounts Department (Payments & Commissions)",
                      },
                      {
                        value: "Admin",
                        label: "Admin Department (Logistics & Subscriptions)",
                      },
                      {
                        value: "Projects",
                        label: "Projects Department (Site Development)",
                      },
                    ]}
                    value={auditDepartment}
                    onChange={(val) => setAuditDepartment(val as any)}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="text-[9px] uppercase block mb-1">
                    Audit parameters & justification
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={auditParams}
                    onChange={(e) => setAuditParams(e.target.value)}
                    placeholder="Provide details on client grievances, ledger discrepancies, or timeline variations..."
                    className="w-full p-2.5 border border-border-warm rounded focus:border-brand-teal outline-none"
                  />
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <Button
                    variant="secondary"
                    onClick={() => setShowAuditModal(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    type="submit"
                    className="bg-brand-teal text-white"
                  >
                    Synthesize audit
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ========================================================
  // RENDER: Full Workspace Profile Details (Authorized Roles)
  // ========================================================
  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12 select-none relative">
      {/* Back button and Time Range Picker */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <Link
          to="/clients"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-gray hover:text-brand-teal transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Directory</span>
        </Link>
        {!hideFinance && (
          <TimeRangePicker
            onChange={(rangeState) => setTimeRange(rangeState)}
          />
        )}
      </div>

      {/* Header Dashboard Ribbon */}
      <div className="bg-white border border-border-warm rounded-lg p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-xs font-bold text-brand-teal bg-brand-teal/5 px-2 py-0.5 rounded border border-brand-teal/10">
              {client.code}
            </span>
            <span className="font-sans text-[9px] font-extrabold uppercase bg-brand-olive text-white px-2 py-0.5 rounded tracking-wide">
              {client.productType}
            </span>
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-brand-lime animate-pulse" />
          </div>
          <h1 className="font-serif text-2xl font-extrabold text-charcoal tracking-wide">
            {client.name}
          </h1>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-gray">
            <span>Phone: {client.phone}</span>
            <span>•</span>
            <span>Email: {client.email}</span>
            <span>•</span>
            <span>Sales Agent: {client.closureAgent || "None"}</span>
          </div>
        </div>

        {/* Campaign details & Marketing Controls */}
        <div className="p-4 bg-neutral-50 rounded border border-border-warm/60 min-w-50 space-y-1">
          <span className="text-[8px] uppercase font-bold text-muted-gray tracking-wider block">
            Marketing campaign
          </span>
          {isEditingCampaign ? (
            <div className="flex gap-2 items-center mt-1">
              <input
                type="text"
                value={campaignInput}
                onChange={(e) => setCampaignInput(e.target.value)}
                className="px-2 py-1 text-xs border border-border-warm rounded focus:border-brand-teal bg-white"
              />
              <button
                onClick={handleSaveCampaignDetails}
                className="px-2 py-1 bg-brand-teal text-white text-[10px] font-bold rounded"
              >
                Save
              </button>
            </div>
          ) : (
            <div className="flex justify-between items-center gap-2">
              <span className="text-xs text-charcoal font-semibold">
                {client.campaignDetails || "Direct Onboarding"}
              </span>
              {(isMarketing || isClientRelations || isAdmin) && (
                <button
                  onClick={() => setIsEditingCampaign(true)}
                  className="text-[9px] text-brand-teal hover:underline font-bold"
                >
                  Attribute Campaign
                </button>
              )}
            </div>
          )}
        </div>

        {/* Sales Action Claim Business */}
        {isSales && (
          <Button
            variant="primary"
            onClick={() => setShowClaimModal(true)}
            className="bg-brand-olive border-brand-olive hover:bg-brand-olive/95 text-white font-bold text-xs px-4 py-2.5 rounded-lg"
          >
            Claim Business
          </Button>
        )}

        {/* Quick action stage updater */}
        {canUpdateStage && (
          <div className="p-4 bg-neutral-50 rounded border border-border-warm/60 animate-fade-in">
            <form
              onSubmit={handleStageChangeSubmit}
              className="flex gap-2 items-center"
            >
              <div>
                <label className="text-[8px] uppercase font-bold text-muted-gray tracking-wider block mb-1">
                  Step Journey Stage
                </label>
                <Select
                  options={stages.map((st) => ({ value: st, label: st }))}
                  value={selectedStage || client.journeyStage}
                  onChange={setSelectedStage}
                />
              </div>
              <Button
                variant="primary"
                type="submit"
                className="text-[10px] py-2 px-3 bg-brand-teal text-white hover:bg-brand-teal/95 rounded mt-3 font-bold"
              >
                Update Stage
              </Button>
            </form>
          </div>
        )}
      </div>

      {/* Grid of details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Timeline */}
          <div className="bg-white border border-border-warm rounded-lg p-6 shadow-sm">
            <h2 className="font-serif text-lg font-bold text-brand-teal mb-6 pb-2 border-b border-border-warm/60">
              Journey Timeline Layout
            </h2>
            <div className="relative pl-6 border-l-2 border-border-warm/85 space-y-6 ml-3">
              {stages.map((stage, index) => {
                const isActive = index <= activeStageIndex;
                const isCurrent = index === activeStageIndex;

                return (
                  <div key={stage} className="relative">
                    <div
                      className={`absolute -left-[31px] top-0.5 w-4.5 h-4.5 rounded-full border-2 flex items-center justify-center transition-all ${
                        isCurrent
                          ? "bg-brand-lime border-brand-teal scale-110 z-10"
                          : isActive
                            ? "bg-brand-teal border-brand-teal"
                            : "bg-white border-border-warm"
                      }`}
                    >
                      {isActive && (
                        <CheckCircle
                          className={`w-3 h-3 ${isCurrent ? "text-brand-teal" : "text-white"}`}
                        />
                      )}
                    </div>

                    <div className="ml-2">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <h3
                          className={`font-serif text-sm font-bold leading-none ${
                            isCurrent
                              ? "text-brand-teal"
                              : isActive
                                ? "text-charcoal"
                                : "text-muted-gray/50"
                          }`}
                        >
                          {stage}
                        </h3>
                        {isActive && (
                          <span className="text-[9px] font-mono text-muted-gray flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-brand-teal" />
                            {getStageTimestamp(stage, index)}
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-muted-gray mt-1 leading-normal">
                        {isCurrent
                          ? "Current Operational Stage. Access checks verified."
                          : isActive
                            ? "Milestone completed and archived."
                            : "Anticipated downstream milestone."}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Payments Ledger Interface */}
          {!hideFinance && (
            <div className="bg-white border border-border-warm rounded-lg shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-border-warm bg-neutral-50/50 flex justify-between items-center">
                <h2 className="font-serif text-lg font-bold text-brand-teal">
                  Payments Ledger Interface
                </h2>
                <span className="text-[9px] font-bold text-brand-teal bg-brand-teal/5 px-2 py-1 rounded">
                  FINANCIAL LOGS
                </span>
              </div>

              <div className="grid grid-cols-3 divide-x divide-border-warm border-b border-border-warm text-center bg-neutral-50/20 py-4">
                <div>
                  <p className="text-[9px] uppercase font-bold text-muted-gray tracking-wider">
                    Paid Balance
                  </p>
                  <p className="text-xl font-bold text-brand-olive mt-1">
                    ${client.paid.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-[9px] uppercase font-bold text-muted-gray tracking-wider">
                    Outstanding
                  </p>
                  <p className="text-xl font-bold text-charcoal mt-1">
                    ${client.outstanding.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-[9px] uppercase font-bold text-muted-gray tracking-wider">
                    Overdue Balance
                  </p>
                  <p
                    className={`text-xl font-bold mt-1 ${client.overdue > 0 ? "text-status-late" : "text-charcoal"}`}
                  >
                    ${client.overdue.toLocaleString()}
                  </p>
                </div>
              </div>

              {isSummaryFinance ? (
                <div className="p-5 text-center text-xs text-muted-gray bg-neutral-50/30">
                  <p className="font-medium italic">
                    Detailed transaction ledger hidden. Billing totals displayed
                    above.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-border-warm text-[10px] font-bold text-muted-gray uppercase tracking-wider bg-neutral-50/30">
                        <th className="px-6 py-3">Invoice ID</th>
                        <th className="px-6 py-3">Amount</th>
                        <th className="px-6 py-3">Due Date</th>
                        <th className="px-6 py-3">Status</th>
                        <th className="px-6 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-warm text-xs text-charcoal">
                      {filteredLedger.map((item, i) => (
                        <tr
                          key={i}
                          className="hover:bg-neutral-50/30 transition-colors"
                        >
                          <td className="px-6 py-3.5 font-mono text-[11px] text-muted-gray font-semibold">
                            {item.invoiceId}
                          </td>
                          <td className="px-6 py-3.5 font-bold">
                            ${item.amount.toLocaleString()}
                          </td>
                          <td className="px-6 py-3.5 text-muted-gray">
                            {item.dueDate}
                          </td>
                          <td className="px-6 py-3.5">
                            <span
                              className={`px-2 py-0.5 rounded font-bold text-[9px] ${
                                item.status === "Paid"
                                  ? "text-brand-olive bg-brand-olive/10"
                                  : item.status === "Outstanding"
                                    ? "text-brand-teal bg-brand-teal/10"
                                    : "text-status-late bg-status-late/10"
                              }`}
                            >
                              {item.status}
                            </span>
                          </td>
                          <td className="px-6 py-3.5 text-right">
                            {item.status !== "Paid" && (
                              <button
                                onClick={() =>
                                  handleRecordPayment(
                                    item.invoiceId,
                                    item.amount,
                                  )
                                }
                                className="px-3 py-1 bg-brand-teal hover:bg-brand-teal/95 text-white rounded text-[10px] font-bold cursor-pointer transition-colors"
                              >
                                Mark Paid
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Lands, Documents */}
        <div className="space-y-8">
          {/* Decoupled Lands list - 1-to-Many Layout Card Collection */}
          {client.productType === "Land & Property" && (
            <div className="bg-white border border-border-warm rounded-lg p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-border-warm/60">
                <Compass className="w-4.5 h-4.5 text-brand-teal" />
                <h2 className="font-serif text-base font-bold text-brand-teal">
                  Subscribed Properties
                </h2>
              </div>
              <p className="text-[11px] text-muted-gray">
                This client owns {clientLands.length} plot allotments.
              </p>

              <div className="space-y-3">
                {clientLands.map((land: any) => (
                  <div
                    key={land.id}
                    className="p-4 border border-border-warm rounded-lg bg-neutral-50/20 space-y-2 text-xs"
                  >
                    <div className="flex justify-between items-start">
                      <p className="font-bold text-charcoal">{land.name}</p>
                      <span className="text-[9px] font-bold text-brand-teal bg-brand-teal/5 px-2 py-0.5 rounded">
                        {land.status}
                      </span>
                    </div>
                    <div className="text-muted-gray text-[10px] space-y-0.5">
                      <p>Estate: {land.estateLabel}</p>
                      <p className="font-mono">GPS: {land.coordinates}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Documents checklist */}
          <div className="bg-white border border-border-warm rounded-lg p-6 shadow-sm">
            <h2 className="font-serif text-lg font-bold text-brand-teal mb-4 pb-2 border-b border-border-warm/60">
              Documents Checklist
            </h2>
            <div className="space-y-3.5">
              {client.documents.map((doc, i) => (
                <div
                  key={i}
                  className="flex items-start justify-between gap-3 p-3 border border-border-warm/80 bg-neutral-50/20 hover:bg-neutral-50/70 transition-colors rounded-lg text-xs"
                >
                  <div className="flex-1">
                    <p className="font-bold text-charcoal">{doc.name}</p>
                    {doc.status === "filed" ? (
                      <div className="space-y-1">
                        <p className="text-[9px] text-muted-gray mt-0.5">
                          Filed by {doc.updatedBy} on {doc.timestamp}
                        </p>
                        {doc.fileUrl && (
                          <div className="mt-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setPreviewUrl(doc.fileUrl || null);
                                setPreviewName(doc.name);
                              }}
                              className="group/thumb relative block w-14 h-14 bg-neutral-100 border border-border-warm rounded overflow-hidden shadow-sm cursor-pointer"
                            >
                              <img
                                src={doc.fileUrl}
                                alt={doc.name}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                              />
                              <div className="absolute inset-0 bg-brand-teal/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[8px] text-white font-bold">
                                Preview
                              </div>
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-[9px] text-status-late font-bold mt-0.5">
                        Awaiting upload
                      </p>
                    )}
                  </div>

                  {canUploadDocs ? (
                    doc.status === "filed" ? (
                      <button
                        onClick={() =>
                          toggleDocumentStatus(
                            client.id,
                            doc.name,
                            user?.name || role,
                          )
                        }
                        className="px-2.5 py-1 bg-neutral-100 hover:bg-neutral-200 border border-border-warm rounded text-charcoal font-bold text-[9px] cursor-pointer"
                      >
                        Reopen
                      </button>
                    ) : (
                      <label className="px-2.5 py-1 bg-brand-teal hover:bg-brand-teal/95 text-white rounded font-bold text-[9px] cursor-pointer transition-all flex items-center justify-center relative shadow-sm">
                        Upload Scan
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                          onChange={(e) => {
                            if (e.target.files?.[0]) {
                              const fileUrl = URL.createObjectURL(
                                e.target.files[0],
                              );
                              toggleDocumentStatus(
                                client.id,
                                doc.name,
                                user?.name || role,
                                fileUrl,
                              );
                              toast.success(`Uploaded "${doc.name}" scan.`);
                            }
                          }}
                        />
                      </label>
                    )
                  ) : (
                    <span className="text-[9px] font-bold text-muted-gray italic">
                      Locked
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Claim Business Modal (Sales) */}
      {showClaimModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/60 backdrop-blur-sm p-4">
          <div className="bg-white border border-border-warm rounded-2xl p-6 max-w-md w-full shadow-2xl relative animate-scale-up text-xs font-semibold">
            <button
              onClick={() => setShowClaimModal(false)}
              className="absolute top-4 right-4 text-muted-gray hover:text-charcoal cursor-pointer p-1 rounded-full hover:bg-neutral-100"
            >
              ✕
            </button>
            <h3 className="font-serif text-lg font-bold text-brand-teal mb-4 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-5 h-5" />
              <span>Secure Claim Business Override</span>
            </h3>
            <form onSubmit={handleClaimBusiness} className="space-y-4">
              <p className="text-muted-gray">
                Verify your closing sales representative credential credentials
                to lock marketing attribution logs.
              </p>
              <div>
                <label className="text-[9px] uppercase block mb-1">
                  Verification Code (SALES-99)
                </label>
                <input
                  type="text"
                  required
                  value={salesValidationCode}
                  onChange={(e) => setSalesValidationCode(e.target.value)}
                  placeholder="SALES-99"
                  className="w-full px-3 py-2 border border-border-warm rounded focus:border-brand-teal outline-none"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <Button
                  variant="secondary"
                  onClick={() => setShowClaimModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  type="submit"
                  className="bg-brand-olive border-brand-olive text-white"
                >
                  Claim Client Business
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Message generator sliding drawer */}
      <div className="fixed bottom-6 right-6 z-40">
        <button
          onClick={() => setShowMessageDrawer(true)}
          className="flex items-center gap-2 bg-brand-teal hover:bg-brand-teal/95 text-white shadow-xl px-4 py-3 rounded-full font-sans text-xs font-bold tracking-wide uppercase transition-all duration-300 cursor-pointer hover:scale-105 active:scale-95"
        >
          <Sparkles className="w-4.5 h-4.5 text-brand-lime" />
          <span>AI Message Drafter</span>
        </button>
      </div>

      {showMessageDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-charcoal/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white border-l border-border-warm h-full max-w-md w-full shadow-2xl p-6 flex flex-col justify-between animate-slide-in relative">
            <button
              onClick={() => setShowMessageDrawer(false)}
              className="absolute top-4 right-4 text-muted-gray hover:text-charcoal cursor-pointer p-1 rounded-full hover:bg-neutral-100"
            >
              ✕
            </button>

            <div className="space-y-6 flex-1 overflow-y-auto pr-1">
              <div className="flex items-center gap-2 pb-3 border-b border-border-warm/60">
                <Sparkles className="w-5 h-5 text-brand-teal" />
                <h3 className="font-serif text-lg font-bold text-brand-teal">
                  AI Context Toolbar - Message Drafts
                </h3>
              </div>

              <div className="space-y-3.5">
                {[
                  {
                    id: "late_payment",
                    label: "Synthesize Debt Collection Notice",
                  },
                  {
                    id: "allocation_milestone",
                    label: "Synthesize Allocation milestone",
                  },
                  {
                    id: "welcome_check",
                    label: "Synthesize Verification Welcome email",
                  },
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => handleGenerateMessage(item.id)}
                    className={`w-full text-left p-3.5 border rounded-lg font-semibold text-xs transition-all cursor-pointer ${
                      selectedTemplate === item.id
                        ? "border-brand-teal bg-brand-teal/5 text-brand-teal"
                        : "border-border-warm hover:bg-neutral-50 text-charcoal"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {draftedMessage && (
                <div className="space-y-2 pt-4 border-t border-border-warm/60">
                  <label className="text-[9px] uppercase font-bold text-muted-gray tracking-wider block">
                    Generated Copy Draft
                  </label>
                  <textarea
                    readOnly
                    value={draftedMessage}
                    rows={10}
                    className="w-full p-3 border border-border-warm rounded font-mono text-xs text-charcoal outline-none bg-neutral-50/50 resize-none select-all"
                  />
                  <Button
                    onClick={() => {
                      navigator.clipboard.writeText(draftedMessage);
                      toast.success("Draft copied.");
                    }}
                    className="w-full text-xs py-2 bg-brand-teal text-white"
                  >
                    Copy Copy Draft Text
                  </Button>
                </div>
              )}
            </div>

            <Button
              variant="secondary"
              onClick={() => setShowMessageDrawer(false)}
              className="w-full mt-6 py-2.5"
            >
              Close Drawer
            </Button>
          </div>
        </div>
      )}

      {/* Document Scanned Image Preview Modal */}
      {previewUrl && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden border border-border-warm relative animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-border-warm bg-neutral-50/50 flex justify-between items-center">
              <h3 className="font-serif text-lg font-bold text-brand-teal">
                Document Preview: {previewName}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setPreviewUrl(null);
                  setPreviewName(null);
                }}
                className="p-1.5 rounded-full hover:bg-neutral-200 text-muted-gray hover:text-charcoal transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 flex justify-center items-center bg-neutral-50 max-h-[60vh] overflow-auto w-full">
              <img
                src={previewUrl}
                alt={previewName || "Document Scan"}
                className="max-w-full max-h-[50vh] object-contain rounded border border-border-warm bg-white shadow-sm"
              />
            </div>

            <div className="px-6 py-4 border-t border-border-warm flex justify-end gap-3 bg-neutral-50/50">
              <a
                href={previewUrl}
                download={previewName || "document_scan"}
                className="px-4 py-2 bg-brand-teal hover:bg-brand-teal/95 text-white font-bold rounded text-xs transition-colors"
              >
                Download File
              </a>
              <button
                type="button"
                onClick={() => {
                  setPreviewUrl(null);
                  setPreviewName(null);
                }}
                className="px-4 py-2 border border-charcoal text-charcoal hover:bg-neutral-100 font-bold rounded text-xs transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
