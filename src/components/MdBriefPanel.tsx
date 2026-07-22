import { useState } from "react";
import { Sparkles, Eye, Download, Send, X } from "lucide-react";
import Button from "./Button";
import Select from "./Select";
import { type Client, type ApprovalItem } from "../store/dataStore";
import { toast } from "../utils/toast";
import { useAuthStore } from "../store/authStore";

interface MdBriefPanelProps {
  clients: Client[];
  approvals: ApprovalItem[];
}

export default function MdBriefPanel({
  clients,
  approvals,
}: MdBriefPanelProps) {
  const [showDrawer, setShowDrawer] = useState(false);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);

  // Timeframe states for the brief
  const [briefRange, setBriefRange] = useState<string>("this-week");
  const [customStart, setCustomStart] = useState<string>("");
  const [customEnd, setCustomEnd] = useState<string>("");

  const rangeOptions = [
    { value: "this-week", label: "This week" },
    { value: "last-30-days", label: "Last 30 days" },
    { value: "all", label: "All time" },
    { value: "custom", label: "Custom range" },
  ];

  // Helper function to filter items by brief's local time range
  const filterByBriefTime = (dateStr?: string) => {
    if (briefRange === "all") return true;
    if (!dateStr) return false;
    const datePart = dateStr.split(" ")[0];
    const itemDate = new Date(datePart);
    if (isNaN(itemDate.getTime())) return false;

    const today = new Date("2026-07-21"); // Project's anchor date
    let start = new Date(today);
    let end = new Date(today);

    if (briefRange === "this-week") {
      start = new Date("2026-07-20");
      end = new Date("2026-07-26");
    } else if (briefRange === "last-30-days") {
      start.setDate(today.getDate() - 30);
    } else if (briefRange === "custom") {
      if (!customStart || !customEnd) return true; // Fallback to all if dates not fully selected
      return (
        itemDate >= new Date(customStart) && itemDate <= new Date(customEnd)
      );
    }

    return itemDate >= start && itemDate <= end;
  };

  // Filter clients dynamically based on the selected brief timeframe
  const briefClients = clients.filter((c) => {
    if (briefRange === "all") return true;
    const hasMatchingLedger = c.ledger.some((l) =>
      filterByBriefTime(l.dueDate),
    );
    const hasMatchingDocs = c.documents.some((d) =>
      filterByBriefTime(d.timestamp),
    );
    return hasMatchingLedger || hasMatchingDocs;
  });

  // Calculate dynamic metrics for this brief range
  const totalPortfolioValue = briefClients.reduce(
    (sum, c) => sum + c.paid + c.outstanding,
    0,
  );

  const valueAtRisk = briefClients.reduce((sum, c) => sum + c.overdue, 0);

  // Filter approvals that are associated with the active brief clients (or show all pending if 'all' time)
  const briefApprovals = approvals.filter((a) => {
    if (briefRange === "all") return true;
    return !a.clientCode || briefClients.some((c) => c.code === a.clientCode);
  });

  const pendingApprovalsCount = briefApprovals.filter(
    (a) => a.status === "Pending",
  ).length;

  const lateClients = briefClients.filter(
    (c) => c.paymentStatus === "Late" || c.paymentStatus === "Missed",
  );

  // Format currency into Naira to match local Nigerian brand context
  const formatNaira = (value: number) => {
    return "₦" + value.toLocaleString("en-NG");
  };

  // Format date dynamically matching the 2026 timeline
  const formattedDate = new Date().toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const getDisplayRangeText = () => {
    const today = new Date("2026-07-21");
    let start = new Date(today);
    let end = new Date(today);

    if (briefRange === "all") {
      return "All Time";
    } else if (briefRange === "this-week") {
      start = new Date("2026-07-20");
      end = new Date("2026-07-26");
    } else if (briefRange === "last-30-days") {
      start.setDate(today.getDate() - 30);
    } else if (briefRange === "custom") {
      if (!customStart || !customEnd) return "Custom Range Selection";
      const fmt = (dStr: string) =>
        new Date(dStr).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        });
      return `${fmt(customStart)} to ${fmt(customEnd)}`;
    }

    const fmt = (d: Date) =>
      d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    return `${fmt(start)} to ${fmt(end)}`;
  };

  // Dynamic warning synthesis based on live database state
  const lateClient = lateClients[0];
  const overduePercent =
    totalPortfolioValue > 0
      ? ((valueAtRisk / totalPortfolioValue) * 100).toFixed(1)
      : "0.0";

  const collectionsWarning = lateClient
    ? `Collections warning: Overdue amount stands at ${overduePercent}% of assets. Sarah Jenkins has been assigned to contact ${lateClient.name} regarding outstanding ledger balance and overdue credit.`
    : `Collections warning: Overdue credit stands at 0.0% of assets. All active clients are currently within nominal credit tolerances.`;

  // Look for any construction or operational waiver approvals
  const varianceApproval = briefApprovals.find(
    (a) => a.status === "Pending" && a.title.includes("Variance"),
  );
  const budgetApproval = briefApprovals.find(
    (a) => a.status === "Pending" && a.title.includes("Budget"),
  );

  let constructionWarning = "";
  if (varianceApproval) {
    constructionWarning = `Construction block: ${varianceApproval.requestedBy} is awaiting MD authorization for Operational Variance Waiver on client ${varianceApproval.clientCode || "RC-3810"}. Approving this transition immediately triggers structural integrity code clearance.`;
  } else if (budgetApproval) {
    constructionWarning = `Construction block: ${budgetApproval.requestedBy} is awaiting MD authorization for budget increase of ${budgetApproval.cost || "+$120,000"}. Approving this transition immediately triggers site clearing and pegging layouts.`;
  } else {
    constructionWarning = `Construction block: No pending milestones require immediate executive waivers. All active plots are proceeding through structural curation phases.`;
  }

  const handleSendBrief = () => {
    toast.success(
      "Weekly AI Morning Brief routed securely to MD internal communications!",
    );
  };

  const handleDownload = (format: "pdf" | "docx" | "csv") => {
    const rangeText = getDisplayRangeText();
    const textContent = `
ROLAD OPS - WEEKLY AI MORNING BRIEF (${rangeText.toUpperCase()})
Date: ${formattedDate}
---------------------------------------------
LIQUIDITY TARGET: ${formatNaira(totalPortfolioValue)}
RISK CONCENTRATION: ${formatNaira(valueAtRisk)}
PENDING CLEARANCES: ${pendingApprovalsCount} Items

OPERATIONAL HIGHLIGHTS:
- ${collectionsWarning}
- ${constructionWarning}
    `;
    const blob = new Blob([textContent], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `rolad_morning_brief_${rangeText.toLowerCase().replace(/[^a-z0-9]/g, "_")}.${format}`,
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(
      `Brief downloaded successfully in .${format.toUpperCase()} format!`,
    );
    setShowDownloadMenu(false);
  };

  return (
    <div className="bg-brand-teal/5 border border-brand-teal/15 p-7 rounded-2xl shadow-sm relative overflow-hidden space-y-6 select-none animate-scale-up">
      {/* Background radial gradient decoration for premium look */}
      <div className="absolute right-0 top-0 w-96 h-96 bg-brand-teal/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header section with engine badge */}
      <div className="space-y-3.5 relative z-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="bg-brand-teal/10 border border-brand-teal/20 text-brand-teal text-[9px] font-extrabold px-3.5 py-1 rounded-full uppercase tracking-wider flex items-center gap-1.5 shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-brand-teal animate-pulse" />
            <span>Morning Brief Engine</span>
          </div>

          <Select
            options={rangeOptions}
            value={briefRange}
            onChange={(val) => setBriefRange(val)}
          />
        </div>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="font-serif text-2xl font-bold text-brand-teal tracking-wide">
              Morning Brief
            </h2>
            <p className="text-muted-gray text-xs font-semibold mt-1">
              Generated on-schedule • Period: {getDisplayRangeText()}
            </p>
          </div>
        </div>
      </div>

      {/* Custom Date Range Picker Inputs */}
      {briefRange === "custom" && (
        <div className="flex flex-wrap items-center gap-3 bg-white p-3.5 rounded-xl border border-border-warm shadow-sm select-none max-w-md animate-scale-up relative z-10">
          <span className="text-[10px] font-bold text-brand-teal uppercase tracking-wider">
            Custom Range:
          </span>
          <input
            type="date"
            value={customStart}
            onChange={(e) => setCustomStart(e.target.value)}
            className="px-2.5 py-1 border border-border-warm rounded text-xs text-charcoal outline-none focus:border-brand-teal bg-white font-medium"
          />
          <span className="text-xs text-muted-gray font-medium">to</span>
          <input
            type="date"
            value={customEnd}
            onChange={(e) => setCustomEnd(e.target.value)}
            className="px-2.5 py-1 border border-border-warm rounded text-xs text-charcoal outline-none focus:border-brand-teal bg-white font-medium"
          />
        </div>
      )}

      {/* Greeting message */}
      {(() => {
        const { user } = useAuthStore();
        const role = user?.role || "MD / CEO";
        return (
          <p className="text-xs text-charcoal font-medium relative z-10">
            Good morning,{" "}
            {role === "Administrator" ? "Administrator" : "Executive Suite"}.
            Here is your synthesized Morning Brief for{" "}
            <span className="text-brand-teal font-bold">
              {getDisplayRangeText()}
            </span>
            .
          </p>
        );
      })()}

      {/* Divider */}
      <div className="border-t border-brand-teal/15" />

      {/* Scannable 3-button Action Suite */}
      <div className="flex flex-wrap items-center gap-3 pt-2 relative z-10">
        {/* 1. View Brief Button */}
        <Button
          variant="primary"
          icon={<Eye className="w-4 h-4 text-white shrink-0" />}
          onClick={() => setShowDrawer(true)}
          className="bg-brand-teal text-white hover:bg-brand-teal/95 font-bold text-xs py-2 px-4 shadow-sm rounded-lg flex items-center gap-2"
        >
          View Brief
        </Button>

        {/* 2. Download Brief Button with Format Dropdown */}
        <div className="relative">
          <Button
            variant="secondary"
            icon={<Download className="w-4 h-4 text-charcoal shrink-0" />}
            onClick={() => setShowDownloadMenu(!showDownloadMenu)}
            className="bg-neutral-100 hover:bg-neutral-200 border-none font-bold text-xs py-2 px-4 shadow-sm rounded-lg flex items-center gap-2"
          >
            Download Brief
          </Button>
          {showDownloadMenu && (
            <div className="absolute mt-2 w-36 bg-white border border-border-warm rounded-lg shadow-lg z-50 py-1 overflow-hidden animate-scale-up">
              {(["pdf", "docx", "csv"] as const).map((ext) => (
                <button
                  key={ext}
                  onClick={() => handleDownload(ext)}
                  className="w-full text-left px-4 py-2 hover:bg-neutral-50 text-xs text-charcoal font-bold uppercase transition-colors cursor-pointer"
                >
                  .{ext} File
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 3. Send Brief Button */}
        <Button
          variant="secondary"
          icon={<Send className="w-4 h-4 text-charcoal shrink-0" />}
          onClick={handleSendBrief}
          className="bg-neutral-100 hover:bg-neutral-200 border-none font-bold text-xs py-2 px-4 shadow-sm rounded-lg flex items-center gap-2"
        >
          Send Brief
        </Button>
      </div>

      {/* Interactive Overlay Drawer Pane */}
      {showDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-charcoal/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white border-l border-border-warm h-full max-w-xl w-full shadow-2xl p-8 flex flex-col justify-between animate-slide-in relative">
            <button
              onClick={() => setShowDrawer(false)}
              className="absolute top-4 right-4 text-muted-gray hover:text-charcoal cursor-pointer p-1.5 rounded-full hover:bg-neutral-100"
            >
              <X className="w-5 h-5" />
            </button>

            {(() => {
              const { user } = useAuthStore();
              const role = user?.role || "MD / CEO";
              const isAdmin = role === "Administrator";
              return (
                <div className="space-y-6 flex-1 overflow-y-auto pr-1 text-left">
                  <div className="flex items-center gap-2 pb-3 border-b border-border-warm/60">
                    <Sparkles className="w-5 h-5 text-brand-teal" />
                    <h3 className="font-serif text-lg font-bold text-brand-teal">
                      Morning Brief Center
                    </h3>
                  </div>

                  {/* Brief Contents */}
                  <div className="space-y-6 text-xs text-charcoal leading-relaxed font-medium">
                    {isAdmin ? (
                      <div className="bg-brand-teal/5 p-4 rounded-xl border border-brand-teal/15 space-y-3">
                        <h4 className="font-serif text-sm font-bold text-brand-teal uppercase tracking-wide">
                          Active Portfolio Clients
                        </h4>
                        <p>
                          Total Active Clients:{" "}
                          <span className="font-bold">
                            {briefClients.length}
                          </span>
                          .
                        </p>
                        <p>
                          Active administrative registers and tracking details
                          are fully synched.
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="bg-brand-teal/5 p-4 rounded-xl border border-brand-teal/15 space-y-3">
                          <h4 className="font-serif text-sm font-bold text-brand-teal uppercase tracking-wide">
                            Executive Liquidity & Targets
                          </h4>
                          <p>
                            Reconciled Capital Assets total:{" "}
                            <span className="font-bold">
                              {formatNaira(totalPortfolioValue)}
                            </span>
                            .
                          </p>
                          <p>
                            Active Portfolio Vetting matches all structural
                            parameters.
                          </p>
                        </div>

                        <div className="bg-status-missed/5 p-4 rounded-xl border border-status-missed/15 space-y-3">
                          <h4 className="font-serif text-sm font-bold text-status-missed uppercase tracking-wide">
                            Risk Concentration Matrix
                          </h4>
                          <p>
                            Current Value at Risk:{" "}
                            <span className="font-bold text-status-missed">
                              {formatNaira(valueAtRisk)}
                            </span>
                            .
                          </p>
                          <p>{collectionsWarning}</p>
                        </div>
                      </>
                    )}

                    <div className="bg-brand-olive/5 p-4 rounded-xl border border-brand-olive/15 space-y-3">
                      <h4 className="font-serif text-sm font-bold text-brand-olive uppercase tracking-wide">
                        Pending Clearance Log
                      </h4>
                      <p>
                        The system identifies{" "}
                        <span className="font-bold">
                          {pendingApprovalsCount} pending approvals
                        </span>{" "}
                        awaiting executive sign-off.
                      </p>
                      <p>{constructionWarning}</p>
                    </div>

                    <div className="space-y-2">
                      <span className="text-[10px] uppercase font-bold text-muted-gray tracking-wider block">
                        AI Context Summary Synthesis
                      </span>
                      <p className="text-muted-gray italic">
                        "Weekly metrics suggest stable operational flow. Early
                        verification on Emaar construction blocks is recommended
                        to avoid logistics bottlenecks. Accounts Lead Ngozi Eze
                        reports collections are on track."
                      </p>
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="flex justify-end gap-3 pt-6 border-t border-border-warm mt-8">
              <Button
                variant="secondary"
                onClick={() => setShowDrawer(false)}
                className="py-2 px-6 rounded-lg text-xs"
              >
                Close View
              </Button>
              <Button
                variant="primary"
                onClick={handleSendBrief}
                className="bg-brand-teal hover:bg-brand-teal/95 font-bold text-xs py-2 px-6 rounded-lg"
              >
                Route to Communications
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
