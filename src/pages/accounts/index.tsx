import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import {
  useMockStore,
  type Client,
  type CommissionItem,
  type RoiItem,
} from "../../store/mockStore";
import Button from "../../components/Button";
import Select from "../../components/Select";
import KpiCard from "../../components/KpiCard";
import TimeRangePicker from "../../components/TimeRangePicker";
import type { TimeRangeFilterState } from "../../components/TimeRangePicker";
import { toast } from "../../utils/toast";
import {
  useAccountsKpis,
  useAccountsCommissions,
  useAccountsRoiPayouts,
} from "../../shared/hooks/useLiveQueries";
import { toNaira } from "../../shared/money";
import Skeleton from "../../components/Skeleton";
import {
  TrendingUp,
  AlertCircle,
  Clock,
  DollarSign,
  Plus,
  Lock,
  ArrowLeftRight,
  Search,
  Upload,
  X,
  CheckCircle,
  PieChart,
  DollarSign as MoneyIcon,
  ChevronRight,
  ClipboardList,
  ShieldCheck,
} from "lucide-react";

export default function Accounts() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const role = user?.role || "MD / CEO";

  const {
    clients,
    commissions,
    rois,
    logPayment,
    logActivity,
    logCommission,
    logRoi,
    actionCommission,
    updateClientStage,
  } = useMockStore();

  const { data: accountsKpis, isLoading: isKpisLoading } = useAccountsKpis();
  const { data: commissionsData, isLoading: isCommissionsLoading } =
    useAccountsCommissions();
  const { data: roiPayoutsData, isLoading: isRoiLoading } =
    useAccountsRoiPayouts();

  const [timeRange, setTimeRange] = useState<TimeRangeFilterState>({
    range: "all",
  });

  // Drawers and Modals States
  const [showLogPaymentDrawer, setShowLogPaymentDrawer] = useState(false);
  const [showCommissionModal, setShowCommissionModal] = useState(false);
  const [showRoiDrawer, setShowRoiDrawer] = useState(false);
  const [showCommissionDrawer, setShowCommissionDrawer] = useState(false);
  const [showRevenueSourceDashboard, setShowRevenueSourceDashboard] =
    useState(false);
  const [selectedReceiptRow, setSelectedReceiptRow] = useState<any>(null);

  // Log Payments Form State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedClientId, setSelectedClientId] = useState("");
  const [payInvoiceId, setPayInvoiceId] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [isNewClient, setIsNewClient] = useState(false);
  const [newClientName, setNewClientName] = useState("");
  const [newClientPhone, setNewClientPhone] = useState("");
  const [newClientEmail, setNewClientEmail] = useState("");
  const [newClientProductType, setNewClientProductType] = useState<
    "Land & Property" | "Investment"
  >("Land & Property");
  const [newClientEstateLabel, setNewClientEstateLabel] = useState("");
  const [newClientCoordinates, setNewClientCoordinates] = useState("");
  const [newClientCampaignDetails, setNewClientCampaignDetails] = useState("");
  const [uploadedReceipt, setUploadedReceipt] = useState<File | null>(null);

  // Log Commission Form State
  const [commClientId, setCommClientId] = useState("");
  const [commAmount, setCommAmount] = useState("");
  const [commDetails, setCommDetails] = useState("");

  // Allocation Update Center Form State
  const [selectedAllocationClientId, setSelectedAllocationClientId] =
    useState("");
  const [allocEstateLabel, setAllocEstateLabel] = useState("");
  const [allocCoordinates, setAllocCoordinates] = useState("");
  const [downPaymentVerified, setDownPaymentVerified] = useState(false);

  // Revenue Source Selected Origin State (for deep-dive referral list)
  const [selectedRevenueSource, setSelectedRevenueSource] = useState<
    "Internal" | "External" | null
  >(null);

  // Determine permissions
  const isFullAccess =
    role === "MD / CEO" || role === "Administrator" || role === "Accounts Lead";
  const isSummaryAccess =
    role === "Client Relations Officer" || role === "Sales Officer";
  const hasAccess = isFullAccess || isSummaryAccess;

  // Filter Date helper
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

  // Filter dataset
  const filteredClients = clients.filter((c: any) => {
    if (timeRange.range === "all") return true;
    return (
      c.ledger.some((l: any) => filterByTime(l.dueDate)) ||
      c.documents.some((d: any) => filterByTime(d.timestamp))
    );
  });

  const subscriptionClients = clients.filter(
    (c: any) => c.productType === "Investment",
  );

  const liveCommissions = (commissionsData?.data || commissions).map(
    (comm: any) => {
      if (comm.commissionAmountKobo) {
        return {
          id: comm.id,
          clientId: comm.clientId,
          clientCode: comm.clientCode,
          clientName: comm.clientName,
          amount: toNaira(comm.commissionAmountKobo),
          status:
            comm.status === "paid"
              ? "Paid"
              : comm.status === "approved"
                ? "Approved"
                : "Pending",
          details: `Closure Agent: ${comm.closureAgentName || "Unknown"}. Contract value: ₦${toNaira(comm.contractAmountKobo).toLocaleString()}`,
          date: comm.createdAt ? comm.createdAt.split("T")[0] : "2026-07-20",
        };
      }
      return comm;
    },
  );

  const liveRois = (roiPayoutsData?.data || rois).map(
    (roi: any, idx: number) => {
      if (roi.roiAmountKobo) {
        return {
          id: roi.clientId + "-" + idx,
          clientId: roi.clientId,
          clientName: roi.clientName,
          amount: toNaira(roi.roiAmountKobo),
          details: `ROI installment payout for ${roi.clientCode || "Investment"}. Contract value: ₦${toNaira(roi.contractAmountKobo).toLocaleString()}`,
          status: roi.status,
          date: roi.dueDate || "2026-07-21",
        };
      }
      return roi;
    },
  );

  const filteredCommissions = liveCommissions.filter((c: any) =>
    filterByTime(c.date),
  );
  const filteredRois = liveRois.filter((r: any) => filterByTime(r.date));

  // Calculations
  const totalPaid = filteredClients.reduce(
    (sum: number, c: any) => sum + c.paid,
    0,
  );
  const totalOutstanding = filteredClients.reduce(
    (sum: number, c: any) => sum + c.outstanding,
    0,
  );
  const totalOverdue = filteredClients.reduce(
    (sum: number, c: any) => sum + c.overdue,
    0,
  );

  // 5 Custom KPI Calculations
  let pipelineDues = filteredClients.reduce(
    (sum: number, c: any) => sum + c.overdue,
    0,
  );
  let totalRevenueCollected = filteredClients.reduce(
    (sum: number, c: any) => sum + c.paid,
    0,
  );
  let outstandingPayment = filteredClients.reduce(
    (sum: number, c: any) => sum + c.outstanding,
    0,
  );
  let outstandingCommission = commissions
    .filter((comm: any) => comm.status !== "Paid")
    .reduce((sum: number, comm: any) => sum + comm.amount, 0);
  let dueInvestment = filteredClients
    .filter((c: any) => c.productType === "Investment")
    .reduce((sum: number, c: any) => sum + c.outstanding, 0);

  if (accountsKpis) {
    const getVal = (
      koboKey: string,
      alternateKey: string,
      fallbackVal: number,
    ) => {
      const kVal = (accountsKpis as any)[koboKey];
      if (kVal !== undefined && kVal !== null) {
        return typeof kVal === "number" ? kVal / 100 : toNaira(String(kVal));
      }
      const altVal = (accountsKpis as any)[alternateKey];
      if (altVal !== undefined && altVal !== null) {
        return typeof altVal === "number" ? altVal : parseFloat(String(altVal));
      }
      return fallbackVal;
    };

    pipelineDues = getVal("pipelineDuesKobo", "pipelineDues", pipelineDues);
    totalRevenueCollected = getVal(
      "totalRevenueCollectedKobo",
      "totalRevenueCollected",
      totalRevenueCollected,
    );
    outstandingPayment = getVal(
      "outstandingPaymentKobo",
      "outstandingPayment",
      outstandingPayment,
    );
    outstandingCommission = getVal(
      "outstandingCommissionKobo",
      "outstandingCommission",
      outstandingCommission,
    );
    dueInvestment = getVal("dueInvestmentKobo", "dueInvestment", dueInvestment);
  }

  // Search matching client logic
  const matchedClients = searchQuery.trim()
    ? clients.filter(
        (c) =>
          c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.code.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : [];

  const handleSelectClient = (c: Client) => {
    setSelectedClientId(c.id);
    setSearchQuery(`${c.name} (${c.code})`);
    setPayInvoiceId("");
    // Autofill first outstanding invoice amount
    const firstOutstanding = c.ledger.find((l) => l.status !== "Paid");
    if (firstOutstanding) {
      setPayInvoiceId(firstOutstanding.invoiceId);
      setPaymentAmount(firstOutstanding.amount.toString());
    }
  };

  // Handle Payment Log Submission
  const handlePaymentLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isNewClient) {
      if (!newClientName.trim() || !paymentAmount.trim()) {
        toast.error("Please fill out Client Name and Payment Amount.");
        return;
      }
      const amtVal = parseFloat(paymentAmount.replace(/[^0-9.]/g, ""));
      logPayment(
        "",
        `INV-INIT-${Math.floor(100 + Math.random() * 900)}`,
        amtVal,
        true,
        {
          name: newClientName,
          phone: newClientPhone,
          email: newClientEmail,
          productType: newClientProductType,
          estateLabel: newClientEstateLabel,
          coordinates: newClientCoordinates,
          campaignDetails: newClientCampaignDetails,
        },
      );
      toast.success(
        `Onboarded client "${newClientName}" & recorded payment of ₦${amtVal.toLocaleString()} successfully.`,
      );
      logActivity(
        `Direct onboarded client "${newClientName}" via ledger entry (₦${amtVal.toLocaleString()})`,
        user?.name || role,
      );
    } else {
      if (!selectedClientId || !payInvoiceId || !paymentAmount.trim()) {
        toast.error("Please select a client, invoice, and enter amount.");
        return;
      }
      const amtVal = parseFloat(paymentAmount.replace(/[^0-9.]/g, ""));
      logPayment(selectedClientId, payInvoiceId, amtVal);
      const cName =
        clients.find((c) => c.id === selectedClientId)?.name || "Client";
      toast.success(
        `Logged payment receipt of ₦${amtVal.toLocaleString()} for ${cName}`,
      );
      logActivity(
        `Recorded payment receipt of ₦${amtVal.toLocaleString()} for client "${cName}" (Invoice: ${payInvoiceId})`,
        user?.name || role,
      );
    }

    // Reset log states
    setShowLogPaymentDrawer(false);
    setSelectedClientId("");
    setSearchQuery("");
    setPayInvoiceId("");
    setPaymentAmount("");
    setIsNewClient(false);
    setNewClientName("");
    setNewClientPhone("");
    setNewClientEmail("");
    setNewClientEstateLabel("");
    setNewClientCoordinates("");
    setNewClientCampaignDetails("");
    setUploadedReceipt(null);
  };

  // Handle Commission Log
  const handleCommissionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commClientId || !commAmount.trim() || !commDetails.trim()) {
      toast.error("Please fill out all fields.");
      return;
    }
    const amtVal = parseFloat(commAmount.replace(/[^0-9.]/g, ""));
    const cName = clients.find((c) => c.id === commClientId)?.name || "Client";
    logCommission({
      clientId: commClientId,
      clientName: cName,
      amount: amtVal,
      date: new Date().toISOString().replace("T", " ").substring(0, 19),
      status: "Pending",
      details: commDetails,
    });
    toast.success(
      `Logged sales commission of ₦${amtVal.toLocaleString()} for client ${cName}`,
    );
    logActivity(
      `Generated commission line item (₦${amtVal.toLocaleString()}) for client "${cName}"`,
      user?.name || role,
    );
    setShowCommissionModal(false);
    setCommClientId("");
    setCommAmount("");
    setCommDetails("");
  };

  // Handle Allocation Down Payment Verification
  const handleAllocationUpdateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAllocationClientId) {
      toast.error("Please select an allocation client.");
      return;
    }

    const targetClient = clients.find(
      (c) => c.id === selectedAllocationClientId,
    );
    if (!targetClient) return;

    // Log updates
    if (downPaymentVerified) {
      updateClientStage(selectedAllocationClientId, "Allocation");
      toast.success(
        `Down payment verified. Onboarding stage updated to Allocation.`,
      );
    }

    // Sync allocation details
    if (allocEstateLabel || allocCoordinates) {
      // update state lands
      const updatedLands = [
        {
          id: `${selectedAllocationClientId}-l1`,
          name: `${targetClient.name} Plot`,
          estateLabel:
            allocEstateLabel || targetClient.estateLabel || "Lekki Oceanfront",
          coordinates:
            allocCoordinates ||
            targetClient.coordinates ||
            "6.4000° N, 3.4000° E",
          status: "Active Land Development",
        },
      ];
      // In a real database/store, we update coordinates & estateLabel
      targetClient.estateLabel = allocEstateLabel || targetClient.estateLabel;
      targetClient.coordinates = allocCoordinates || targetClient.coordinates;
      targetClient.lands = updatedLands;
    }

    toast.success("Allocation details updated successfully system-wide.");
    logActivity(
      `Verified down payment & structured coordinates for client "${targetClient.name}"`,
      user?.name || role,
    );
    setSelectedAllocationClientId("");
    setAllocEstateLabel("");
    setAllocCoordinates("");
    setDownPaymentVerified(false);
  };

  if (!hasAccess) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center select-none">
        <div className="w-16 h-16 rounded-full bg-status-missed/10 flex items-center justify-center text-status-missed mb-4">
          <Lock className="w-8 h-8" />
        </div>
        <h1 className="font-serif text-2xl font-bold text-charcoal">
          Access Restricted
        </h1>
        <p className="text-muted-gray text-sm mt-2 max-w-sm">
          Your profile does not possess billing view permissions.
        </p>
      </div>
    );
  }

  // Aggregate sorted invoices
  const ledgerRows = filteredClients.flatMap((c) =>
    c.ledger.map((l) => ({
      ...l,
      clientId: c.id,
      clientName: c.name,
      clientCode: c.code,
    })),
  );

  const sortedLedgerRows = [...ledgerRows].sort((a, b) => {
    const statusOrder: Record<string, number> = {
      Missed: 0,
      Late: 1,
      Outstanding: 2,
      Paid: 3,
    };
    return (statusOrder[a.status] || 0) - (statusOrder[b.status] || 0);
  });

  // Split Revenue Source: Campaign mapping details (Internal vs External origin)
  // Internal: Summer Instagram, Google Search
  // External: Corporate Referral, VGC Billboard
  const getRevenueOrigin = (details?: string) => {
    if (!details) return "External";
    const intKeywords = [
      "summer",
      "instagram",
      "google",
      "facebook",
      "search",
      "promo",
      "direct",
    ];
    const isInternal = intKeywords.some((kw) =>
      details.toLowerCase().includes(kw),
    );
    return isInternal ? "Internal" : "External";
  };

  const internalClients = filteredClients.filter(
    (c) => getRevenueOrigin(c.campaignDetails) === "Internal",
  );
  const externalClients = filteredClients.filter(
    (c) => getRevenueOrigin(c.campaignDetails) === "External",
  );

  const internalRevenue = internalClients.reduce((sum, c) => sum + c.paid, 0);
  const externalRevenue = externalClients.reduce((sum, c) => sum + c.paid, 0);

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12 select-none relative">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="font-serif text-3xl font-extrabold text-brand-teal tracking-wide">
            Accounts & Payments Ledger
          </h1>
          <p className="text-muted-gray text-sm mt-1">
            Reconcile payments, track commissions and ROI disbursements, and
            view revenue analytics.
          </p>
        </div>
        <TimeRangePicker onChange={(rangeState) => setTimeRange(rangeState)} />
      </div>

      {/* Prominent Billing Action Buttons Row */}
      {(role === "Accounts Lead" || role === "MD / CEO") && (
        <div className="flex flex-wrap gap-3 bg-white p-4 rounded-xl border border-border-warm shadow-sm animate-fade-in">
          {/* Account Officer (Accounts Lead) logs payments and commissions */}
          {role === "Accounts Lead" && (
            <>
              <Button
                variant="primary"
                icon={<Plus className="w-4 h-4 text-white" />}
                onClick={() => setShowLogPaymentDrawer(true)}
                className="bg-brand-teal text-white hover:bg-brand-teal/95 font-extrabold text-xs py-2.5 px-6 shadow-sm rounded-lg"
              >
                Log Payments (Receipts)
              </Button>

              <Button
                variant="secondary"
                icon={<MoneyIcon className="w-4 h-4 text-charcoal" />}
                onClick={() => setShowCommissionModal(true)}
                className="bg-neutral-100 hover:bg-neutral-200 border-none font-bold text-xs py-2 px-4 rounded-lg"
              >
                Log Commission
              </Button>
            </>
          )}

          {/* CEO (MD / CEO) only views ROI and Commissions Audits */}
          {role === "MD / CEO" && (
            <>
              <Button
                variant="secondary"
                icon={<TrendingUp className="w-4 h-4 text-charcoal" />}
                onClick={() => setShowRoiDrawer(true)}
                className="bg-neutral-100 hover:bg-neutral-200 border-none font-bold text-xs py-2 px-4 rounded-lg"
              >
                View ROI Summary
              </Button>

              <Button
                variant="secondary"
                icon={<ClipboardList className="w-4 h-4 text-charcoal" />}
                onClick={() => setShowCommissionDrawer(true)}
                className="bg-neutral-100 hover:bg-neutral-200 border-none font-bold text-xs py-2 px-4 rounded-lg"
              >
                View Commissions Audit
              </Button>
            </>
          )}

          <Button
            variant="secondary"
            icon={<PieChart className="w-4 h-4 text-charcoal" />}
            onClick={() =>
              setShowRevenueSourceDashboard(!showRevenueSourceDashboard)
            }
            className="bg-neutral-100 hover:bg-neutral-200 border-none font-bold text-xs py-2 px-4 rounded-lg ml-auto"
          >
            {showRevenueSourceDashboard
              ? "Hide Sources"
              : "View Revenue Sources"}
          </Button>
        </div>
      )}

      {/* Revenue Sources Dashboard sub-view */}
      {showRevenueSourceDashboard && (
        <div className="bg-brand-teal/5 border border-brand-teal/15 p-6 rounded-xl space-y-6 animate-scale-up">
          <div className="flex items-center gap-2 pb-2 border-b border-brand-teal/15">
            <PieChart className="w-5 h-5 text-brand-teal" />
            <h2 className="font-serif text-lg font-bold text-brand-teal">
              View Revenue Source Dashboard
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Origin 1: Internal Revenue */}
            <div
              onClick={() => setSelectedRevenueSource("Internal")}
              className={`p-5 rounded-lg border cursor-pointer transition-all ${
                selectedRevenueSource === "Internal"
                  ? "bg-white border-brand-teal shadow-md"
                  : "bg-white border-border-warm hover:border-brand-teal/40"
              }`}
            >
              <h3 className="font-serif font-bold text-charcoal text-base">
                Internal Campaign Origins
              </h3>
              <p className="text-muted-gray text-xs mt-1">
                Generated from internal newsletters, Instagram, Google Ads.
              </p>
              <p className="text-2xl font-extrabold text-brand-teal mt-4">
                ₦{internalRevenue.toLocaleString()}
              </p>
              <p className="text-[10px] text-brand-teal/60 font-bold mt-1 uppercase">
                {internalClients.length} Clients referred
              </p>
            </div>

            {/* Origin 2: External Revenue */}
            <div
              onClick={() => setSelectedRevenueSource("External")}
              className={`p-5 rounded-lg border cursor-pointer transition-all ${
                selectedRevenueSource === "External"
                  ? "bg-white border-brand-teal shadow-md"
                  : "bg-white border-border-warm hover:border-brand-teal/40"
              }`}
            >
              <h3 className="font-serif font-bold text-charcoal text-base">
                External Origin referrals
              </h3>
              <p className="text-muted-gray text-xs mt-1">
                Generated via external corporate channels, broker agencies.
              </p>
              <p className="text-2xl font-extrabold text-charcoal mt-4">
                ₦{externalRevenue.toLocaleString()}
              </p>
              <p className="text-[10px] text-muted-gray/60 font-bold mt-1 uppercase">
                {externalClients.length} Clients referred
              </p>
            </div>
          </div>

          {/* Deep-dive Referral Client list details */}
          {selectedRevenueSource && (
            <div className="bg-white p-4 border border-border-warm rounded-lg space-y-3 animate-fade-in">
              <span className="text-[10px] font-bold text-muted-gray block uppercase">
                Referred Clients under {selectedRevenueSource} Origins (Click
                Name to Profile)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {(selectedRevenueSource === "Internal"
                  ? internalClients
                  : externalClients
                ).map((c) => (
                  <div
                    key={c.id}
                    onClick={() => navigate(`/clients/${c.id}`)}
                    className="p-3 border border-border-warm hover:border-brand-teal/40 rounded bg-neutral-50/10 cursor-pointer transition-colors flex justify-between items-center group"
                  >
                    <div>
                      <p className="font-bold text-charcoal group-hover:text-brand-teal transition-colors">
                        Client: {c.name}
                      </p>
                      <p className="text-[10px] text-brand-teal font-semibold mt-0.5">
                        Agent / Source:{" "}
                        {c.campaignDetails || "Direct Attribution"}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-gray group-hover:translate-x-0.5 transition-transform" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Financial KPI stats rows */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        <KpiCard
          title="Pipeline Deals"
          value={
            isKpisLoading ? (
              <Skeleton className="h-7 w-28" />
            ) : (
              "₦" + pipelineDues.toLocaleString()
            )
          }
          subtext="High-risk overdue balance"
          icon={
            <AlertCircle className="w-4 h-4 text-status-late animate-pulse" />
          }
          variant="risk"
        />

        <KpiCard
          title="Total Revenue Collected"
          value={
            isKpisLoading ? (
              <Skeleton className="h-7 w-28" />
            ) : (
              "₦" + totalRevenueCollected.toLocaleString()
            )
          }
          subtext="Cumulative settlement logs"
          icon={<TrendingUp className="w-4 h-4 text-brand-olive" />}
          variant="success"
        />

        <KpiCard
          title="Outstanding Payment"
          value={
            isKpisLoading ? (
              <Skeleton className="h-7 w-28" />
            ) : (
              "₦" + outstandingPayment.toLocaleString()
            )
          }
          subtext="Awaiting milestones"
          icon={<Clock className="w-4 h-4 text-brand-teal" />}
        />

        <KpiCard
          title="Outstanding Commission"
          value={
            isKpisLoading ? (
              <Skeleton className="h-7 w-28" />
            ) : (
              "₦" + outstandingCommission.toLocaleString()
            )
          }
          subtext="Unpaid agent referrals"
          icon={<MoneyIcon className="w-4 h-4 text-brand-teal" />}
        />

        <KpiCard
          title="Due Investment"
          value={
            isKpisLoading ? (
              <Skeleton className="h-7 w-28" />
            ) : (
              "₦" + dueInvestment.toLocaleString()
            )
          }
          subtext="Active portfolio maturities"
          icon={<ClipboardList className="w-4 h-4 text-[#c5a880]" />}
        />
      </div>

      {/* Main Ledger Table and Allocation Update Center split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Side: Detailed transaction ledger */}
        <div
          className={`${role === "Accounts Lead" ? "lg:col-span-3" : "lg:col-span-2"} bg-white border border-border-warm rounded-lg shadow-sm overflow-hidden`}
        >
          <div className="px-6 py-4 border-b border-border-warm bg-neutral-50/50 flex justify-between items-center">
            <h2 className="font-serif text-lg font-bold text-brand-teal">
              Detailed Transaction Ledger
            </h2>
          </div>

          {role === "MD / CEO" || role === "Accounts Lead" ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border-warm text-[10px] font-bold text-muted-gray uppercase tracking-wider bg-neutral-50/30">
                    <th className="px-6 py-3">Client / Project</th>
                    <th className="px-6 py-3">Invoice ID</th>
                    <th className="px-6 py-3">Due Date</th>
                    <th className="px-6 py-3">Amount</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-warm text-xs text-charcoal">
                  {sortedLedgerRows.map((row, i) => (
                    <tr
                      key={i}
                      className="hover:bg-neutral-50/50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <span className="font-bold text-charcoal block">
                          {row.clientName}
                        </span>
                        <span className="text-[10px] text-muted-gray mt-0.5 block">
                          Code: {row.clientCode}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-mono text-[11px] text-muted-gray font-semibold">
                        {row.invoiceId}
                      </td>
                      <td className="px-6 py-4 text-muted-gray">
                        {row.dueDate}
                      </td>
                      <td className="px-6 py-4 font-bold">
                        ₦{row.amount.toLocaleString()}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-2.5 py-0.5 rounded font-bold text-[9px] ${
                            row.status === "Paid"
                              ? "text-brand-olive bg-brand-olive/10"
                              : row.status === "Outstanding"
                                ? "text-brand-teal bg-brand-teal/10"
                                : "text-status-missed bg-status-missed/10"
                          }`}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {row.status === "Paid" ? (
                          <Button
                            size="sm"
                            variant="outlined"
                            onClick={() => setSelectedReceiptRow(row)}
                            className="text-[10px] py-1 px-2.5 hover:bg-brand-teal hover:text-white"
                          >
                            View Receipt
                          </Button>
                        ) : (
                          <span className="text-[10px] text-muted-gray/50 italic">
                            N/A
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-5 text-center text-xs text-muted-gray bg-neutral-50/30">
              <p className="font-medium italic">
                Detailed transaction ledger hidden. Billing totals displayed
                above for client relations.
              </p>
            </div>
          )}
        </div>

        {/* Right Side: Allocation Update Center (renamed from Operation Status Center) */}
        {role !== "Accounts Lead" && (
          <div className="bg-white border border-border-warm rounded-lg p-6 shadow-sm flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-border-warm/60">
                <CheckCircle className="w-5 h-5 text-brand-teal" />
                <h2 className="font-serif text-base font-bold text-brand-teal">
                  Allocation Update Center
                </h2>
              </div>
              <p className="text-[11px] text-muted-gray leading-normal">
                Active land allocations and payment verification statuses.
              </p>

              <div className="space-y-3 max-h-[450px] overflow-y-auto pr-1">
                {clients.filter(
                  (c) =>
                    c.journeyStage === "Allocation" ||
                    c.journeyStage === "Awaiting Allocation",
                ).length === 0 ? (
                  <p className="text-center italic text-muted-gray text-xs py-8">
                    No active allocation records found.
                  </p>
                ) : (
                  clients
                    .filter(
                      (c) =>
                        c.journeyStage === "Allocation" ||
                        c.journeyStage === "Awaiting Allocation",
                    )
                    .map((c) => (
                      <div
                        key={c.id}
                        className="p-3 border border-border-warm rounded bg-neutral-50/40 space-y-1 text-xs"
                      >
                        <p className="font-bold text-charcoal">
                          {c.name} ({c.code})
                        </p>
                        <p className="text-[10px] text-muted-gray mt-0.5">
                          Estate: {c.estateLabel || "Not Allocated"}
                        </p>
                        <p className="text-[10px] text-muted-gray">
                          Coordinates: {c.coordinates || "Not Plotted"}
                        </p>
                        <span className="inline-block mt-2 text-[9px] font-bold text-brand-teal bg-brand-teal/5 px-2 py-0.5 rounded">
                          {c.journeyStage}
                        </span>
                      </div>
                    ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* DRAWER PANE: Log Payments Drawer */}
      {/* ======================================================== */}
      {showLogPaymentDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-charcoal/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white border-l border-border-warm h-full max-w-lg w-full shadow-2xl p-8 flex flex-col justify-between animate-slide-in relative overflow-y-auto">
            <button
              onClick={() => setShowLogPaymentDrawer(false)}
              className="absolute top-4 right-4 text-muted-gray hover:text-charcoal cursor-pointer p-1 rounded-full hover:bg-neutral-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-6 flex-1 pr-1">
              <div className="flex items-center gap-2 pb-3 border-b border-border-warm/60">
                <MoneyIcon className="w-5 h-5 text-brand-teal" />
                <h3 className="font-serif text-lg font-bold text-brand-teal">
                  Log Payments Drawer
                </h3>
              </div>

              <div className="flex items-center gap-4 py-2 border-b border-border-warm">
                <label className="flex items-center gap-2 text-xs font-bold text-charcoal cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isNewClient}
                    onChange={(e) => setIsNewClient(e.target.checked)}
                    className="w-4 h-4 border-border-warm text-brand-teal"
                  />
                  <span>
                    Record payment for client not already in the system
                  </span>
                </label>
              </div>

              <form
                onSubmit={handlePaymentLogSubmit}
                className="space-y-4 text-xs font-semibold"
              >
                {/* 1. Existing Client lookup search match */}
                {!isNewClient ? (
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-muted-gray block">
                      Search Matching Client Profile
                    </label>
                    <div className="relative flex items-center">
                      <Search className="absolute left-3 w-4 h-4 text-muted-gray" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          setSelectedClientId("");
                        }}
                        placeholder="Type client name or code..."
                        className="w-full pl-10 pr-4 py-2 border border-border-warm rounded outline-none focus:border-brand-teal"
                      />
                    </div>
                    {/* Search Suggestions */}
                    {matchedClients.length > 0 && !selectedClientId && (
                      <div className="border border-border-warm rounded bg-white shadow-lg max-h-40 overflow-y-auto mt-1 divide-y divide-border-warm">
                        {matchedClients.map((c) => (
                          <div
                            key={c.id}
                            onClick={() => handleSelectClient(c)}
                            className="p-2.5 hover:bg-neutral-50 cursor-pointer text-charcoal font-semibold"
                          >
                            {c.name} ({c.code})
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  /* 2. New Client Raw Details Entry */
                  <div className="space-y-3 p-4 bg-neutral-50/50 border border-border-warm rounded-lg">
                    <span className="text-[9px] font-bold text-brand-teal block uppercase">
                      New Client Profiles Setup
                    </span>
                    <div>
                      <label className="text-[9px] uppercase font-bold text-muted-gray block mb-0.5">
                        Client Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={newClientName}
                        onChange={(e) => setNewClientName(e.target.value)}
                        placeholder="Alhaji Ibrahim Musa"
                        className="w-full px-2 py-1.5 border border-border-warm rounded outline-none bg-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[9px] uppercase font-bold text-muted-gray block mb-0.5">
                          Phone Number
                        </label>
                        <input
                          type="text"
                          value={newClientPhone}
                          onChange={(e) => setNewClientPhone(e.target.value)}
                          placeholder="+234..."
                          className="w-full px-2 py-1.5 border border-border-warm rounded outline-none bg-white"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] uppercase font-bold text-muted-gray block mb-0.5">
                          Email Address
                        </label>
                        <input
                          type="email"
                          value={newClientEmail}
                          onChange={(e) => setNewClientEmail(e.target.value)}
                          placeholder="client@domain.com"
                          className="w-full px-2 py-1.5 border border-border-warm rounded outline-none bg-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[9px] uppercase font-bold text-muted-gray block mb-0.5">
                        Subscribed Product
                      </label>
                      <Select
                        options={[
                          {
                            value: "Land & Property",
                            label: "Land & Property",
                          },
                          { value: "Investment", label: "Investment" },
                        ]}
                        value={newClientProductType}
                        onChange={(val) => setNewClientProductType(val as any)}
                        className="w-full"
                      />
                    </div>

                    {newClientProductType === "Land & Property" && (
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[9px] uppercase font-bold text-muted-gray block mb-0.5">
                            Estate Label
                          </label>
                          <input
                            type="text"
                            value={newClientEstateLabel}
                            onChange={(e) =>
                              setNewClientEstateLabel(e.target.value)
                            }
                            placeholder="Lekki Gate B"
                            className="w-full px-2 py-1.5 border border-border-warm rounded outline-none bg-white"
                          />
                        </div>
                        <div>
                          <label className="text-[9px] uppercase font-bold text-muted-gray block mb-0.5">
                            Coordinates
                          </label>
                          <input
                            type="text"
                            value={newClientCoordinates}
                            onChange={(e) =>
                              setNewClientCoordinates(e.target.value)
                            }
                            placeholder="6.4° N, 3.4° E"
                            className="w-full px-2 py-1.5 border border-border-warm rounded outline-none bg-white"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="text-[9px] uppercase font-bold text-muted-gray block mb-0.5">
                        Campaign details
                      </label>
                      <input
                        type="text"
                        value={newClientCampaignDetails}
                        onChange={(e) =>
                          setNewClientCampaignDetails(e.target.value)
                        }
                        placeholder="Instagram Promo 2026..."
                        className="w-full px-2 py-1.5 border border-border-warm rounded outline-none bg-white"
                      />
                    </div>
                  </div>
                )}

                {/* Invoice target selection for existing clients */}
                {!isNewClient && selectedClientId && (
                  <div>
                    <label className="text-[10px] uppercase font-bold text-muted-gray block mb-1">
                      Select Outstanding Invoice
                    </label>
                    <Select
                      options={[
                        { value: "", label: "Choose invoice..." },
                        ...(clients
                          .find((c) => c.id === selectedClientId)
                          ?.ledger.filter((l) => l.status !== "Paid")
                          .map((l) => ({
                            value: l.invoiceId,
                            label: `${l.invoiceId} (₦${l.amount.toLocaleString()} - ${l.status})`,
                          })) || []),
                      ]}
                      value={payInvoiceId}
                      onChange={(val) => {
                        setPayInvoiceId(val);
                        const invAmt =
                          clients
                            .find((c) => c.id === selectedClientId)
                            ?.ledger.find((l) => l.invoiceId === val)?.amount ||
                          0;
                        setPaymentAmount(invAmt.toString());
                      }}
                      className="w-full"
                    />
                  </div>
                )}

                {/* Amount to record */}
                <div>
                  <label className="text-[10px] uppercase font-bold text-muted-gray block mb-1">
                    Payment Amount ($)
                  </label>
                  <input
                    type="text"
                    required
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    placeholder="e.g. 50000"
                    className="w-full px-3 py-2 border border-border-warm rounded focus:border-brand-teal outline-none"
                  />
                </div>

                {/* Receipt Upload Box */}
                <div>
                  <label className="text-[10px] uppercase font-bold text-muted-gray block mb-1">
                    Upload Receipt
                  </label>
                  <label className="border border-dashed border-border-warm hover:border-brand-teal/40 rounded-lg p-5 flex flex-col items-center justify-center cursor-pointer bg-neutral-50/20 text-center transition-all">
                    <Upload className="w-5 h-5 text-brand-teal mb-1" />
                    <span className="font-bold text-xs text-brand-teal">
                      Click to dispatch file upload
                    </span>
                    <span className="text-[9px] text-muted-gray mt-0.5">
                      JPEG, PNG, PDF formats accepted
                    </span>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => {
                        if (e.target.files?.[0])
                          setUploadedReceipt(e.target.files[0]);
                      }}
                      className="hidden"
                    />
                  </label>
                  {uploadedReceipt && (
                    <p className="text-[10px] text-brand-olive font-bold mt-2">
                      Selected receipt: {uploadedReceipt.name} (Ready to submit)
                    </p>
                  )}
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-border-warm">
                  <Button
                    variant="secondary"
                    type="button"
                    onClick={() => setShowLogPaymentDrawer(false)}
                    className="py-2 px-4 rounded-lg"
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    type="submit"
                    className="bg-brand-teal hover:bg-brand-teal/95 text-white font-bold py-2 px-6 rounded-lg"
                  >
                    Save Payment Logs
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL PANELS: Log Commission & Log ROI */}
      {/* ======================================================== */}

      {/* Log Commission Modal */}
      {showCommissionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/60 backdrop-blur-sm p-4">
          <div className="bg-white border border-border-warm rounded-2xl p-6 max-w-md w-full shadow-2xl relative animate-scale-up text-xs font-semibold">
            <button
              onClick={() => setShowCommissionModal(false)}
              className="absolute top-4 right-4 text-muted-gray hover:text-charcoal cursor-pointer p-1 rounded-full hover:bg-neutral-100"
            >
              ✕
            </button>
            <h3 className="font-serif text-lg font-bold text-brand-teal mb-4 uppercase tracking-wider">
              Log Sales Commission
            </h3>
            <form onSubmit={handleCommissionSubmit} className="space-y-4">
              <div>
                <label className="text-[9px] uppercase block mb-1">
                  Target Client Profile
                </label>
                <Select
                  options={[
                    { value: "", label: "Select client..." },
                    ...clients.map((c) => ({
                      value: c.id,
                      label: `${c.name} (${c.code})`,
                    })),
                  ]}
                  value={commClientId}
                  onChange={setCommClientId}
                  className="w-full"
                />
              </div>

              <div>
                <label className="text-[9px] uppercase block mb-1">
                  Commission Amount ($)
                </label>
                <input
                  type="text"
                  required
                  value={commAmount}
                  onChange={(e) => setCommAmount(e.target.value)}
                  placeholder="e.g. 5000"
                  className="w-full px-3 py-2 border border-border-warm rounded focus:border-brand-teal outline-none"
                />
              </div>

              <div>
                <label className="text-[9px] uppercase block mb-1">
                  Referral Commission details
                </label>
                <textarea
                  required
                  rows={2}
                  value={commDetails}
                  onChange={(e) => setCommDetails(e.target.value)}
                  placeholder="Sales agent commission for land acquisition..."
                  className="w-full p-2.5 border border-border-warm rounded focus:border-brand-teal outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button
                  variant="secondary"
                  onClick={() => setShowCommissionModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  type="submit"
                  className="bg-brand-teal text-white"
                >
                  Generate line item
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View ROI Summary Drawer */}
      {showRoiDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-charcoal/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white border-l border-border-warm h-full max-w-lg w-full shadow-2xl p-8 flex flex-col justify-between animate-slide-in relative">
            <button
              onClick={() => setShowRoiDrawer(false)}
              className="absolute top-4 right-4 text-muted-gray hover:text-charcoal cursor-pointer p-1 rounded-full hover:bg-neutral-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-6 flex-1 overflow-y-auto pr-1 text-xs font-semibold">
              <div className="flex items-center gap-2 pb-3 border-b border-border-warm/60">
                <TrendingUp className="w-5 h-5 text-brand-teal" />
                <h3 className="font-serif text-lg font-bold text-brand-teal">
                  ROI Payout Summaries
                </h3>
              </div>

              <p className="text-muted-gray leading-normal">
                Verifies historical return-on-investment (ROI) dividend
                allocation logs for active portfolio clients.
              </p>

              <div className="space-y-3.5">
                {isRoiLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <div
                      key={i}
                      className="p-4 border border-border-warm rounded-lg bg-neutral-50/40 space-y-2.5"
                    >
                      <Skeleton className="h-4 w-1/3" />
                      <Skeleton className="h-3 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  ))
                ) : filteredRois.length === 0 ? (
                  <p className="text-xs text-muted-gray italic text-center py-8">
                    No ROI payouts recorded in this time range.
                  </p>
                ) : (
                  filteredRois.map((roi: any) => {
                    const client = clients.find(
                      (c: any) => c.id === roi.clientId,
                    );
                    const agentName = client?.closureAgent || "No Agent";
                    return (
                      <div
                        key={roi.id}
                        className="p-4 border border-border-warm rounded-lg bg-neutral-50/40 space-y-2"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-bold text-charcoal">
                              {roi.clientName}
                            </p>
                            <p className="text-[9px] text-brand-olive font-extrabold mt-0.5">
                              Sales Agent: {agentName}
                            </p>
                          </div>
                          <span className="text-[9px] font-extrabold px-2 py-0.5 rounded text-brand-olive bg-brand-olive/10">
                            Disbursed
                          </span>
                        </div>
                        <p className="text-muted-gray leading-normal font-medium">
                          {roi.details}
                        </p>
                        <div className="flex justify-between items-center pt-2 border-t border-border-warm/50 text-[10px] font-bold">
                          <span className="text-charcoal">
                            Disbursement Amount: ₦{roi.amount.toLocaleString()}
                          </span>
                          <span className="text-muted-gray font-mono">
                            {roi.date}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <Button
              variant="secondary"
              onClick={() => setShowRoiDrawer(false)}
              className="w-full mt-6 py-2"
            >
              Close View
            </Button>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* DRAWER PANE: Commission Summary Drawer */}
      {/* ======================================================== */}
      {showCommissionDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-charcoal/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white border-l border-border-warm h-full max-w-lg w-full shadow-2xl p-8 flex flex-col justify-between animate-slide-in relative">
            <button
              onClick={() => setShowCommissionDrawer(false)}
              className="absolute top-4 right-4 text-muted-gray hover:text-charcoal cursor-pointer p-1 rounded-full hover:bg-neutral-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-6 flex-1 overflow-y-auto pr-1 text-xs">
              <div className="flex items-center gap-2 pb-3 border-b border-border-warm/60">
                <ClipboardList className="w-5 h-5 text-brand-teal" />
                <h3 className="font-serif text-lg font-bold text-brand-teal">
                  Commission Payout Summaries
                </h3>
              </div>

              <p className="text-muted-gray leading-normal">
                Verifies historical payout audit logs for sales representatives
                and closing agents.
              </p>

              <div className="space-y-3.5">
                {isCommissionsLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <div
                      key={i}
                      className="p-4 border border-border-warm rounded-lg bg-neutral-50/40 space-y-2.5"
                    >
                      <Skeleton className="h-4 w-1/3" />
                      <Skeleton className="h-3 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  ))
                ) : filteredCommissions.length === 0 ? (
                  <p className="text-xs text-muted-gray italic text-center py-8">
                    No payout records found.
                  </p>
                ) : (
                  filteredCommissions.map((comm: any) => (
                    <div
                      key={comm.id}
                      className="p-4 border border-border-warm rounded-lg bg-neutral-50/40 space-y-2"
                    >
                      <div className="flex justify-between items-start">
                        <p className="font-bold text-charcoal">
                          {comm.clientName}
                        </p>
                        <span
                          className={`text-[9px] font-extrabold px-2 py-0.5 rounded ${
                            comm.status === "Paid"
                              ? "text-brand-olive bg-brand-olive/10"
                              : "text-brand-teal bg-brand-teal/10"
                          }`}
                        >
                          {comm.status}
                        </span>
                      </div>
                      <p className="text-muted-gray leading-normal">
                        {comm.details}
                      </p>
                      <div className="flex justify-between items-center pt-2 border-t border-border-warm/50 text-[10px] font-bold">
                        <span className="text-charcoal">
                          Payout Amount: ₦{comm.amount.toLocaleString()}
                        </span>
                        <span className="text-muted-gray font-mono">
                          {comm.date}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <Button
              variant="secondary"
              onClick={() => setShowCommissionDrawer(false)}
              className="w-full mt-6 py-2"
            >
              Close View
            </Button>
          </div>
        </div>
      )}

      {/* VIEW PAYMENT RECEIPT MODAL FOR CEO */}
      {selectedReceiptRow && (
        <div className="fixed inset-0 bg-charcoal/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 transition-all duration-300">
          <div className="bg-white border border-border-warm w-full max-w-md rounded-2xl shadow-xl overflow-hidden animate-scale-up p-6 relative">
            <button
              onClick={() => setSelectedReceiptRow(null)}
              className="absolute top-4 right-4 text-muted-gray hover:text-charcoal cursor-pointer p-1.5 hover:bg-neutral-100 rounded-full"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center pb-4 border-b border-border-warm/60">
              <div className="w-12 h-12 bg-brand-teal/10 rounded-full flex items-center justify-center text-brand-teal mx-auto mb-2">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-lg font-bold text-brand-teal uppercase tracking-wide">
                Payment Receipt
              </h3>
              <p className="text-[9px] text-muted-gray uppercase tracking-widest mt-0.5">
                Rolad Properties Limited
              </p>
            </div>

            <div className="py-4 space-y-3.5 text-xs text-charcoal font-semibold">
              <div className="flex justify-between border-b border-neutral-100 pb-2">
                <span className="text-muted-gray font-normal">Receipt No:</span>
                <span className="font-mono text-charcoal">
                  REC-2026-{selectedReceiptRow.invoiceId.split("-")[2] || "099"}
                </span>
              </div>
              <div className="flex justify-between border-b border-neutral-100 pb-2">
                <span className="text-muted-gray font-normal">
                  Invoice Reference:
                </span>
                <span className="font-mono text-charcoal">
                  {selectedReceiptRow.invoiceId}
                </span>
              </div>
              <div className="flex justify-between border-b border-neutral-100 pb-2">
                <span className="text-muted-gray font-normal">
                  Client Code:
                </span>
                <span className="text-brand-teal">
                  {selectedReceiptRow.clientCode}
                </span>
              </div>
              <div className="flex justify-between border-b border-neutral-100 pb-2">
                <span className="text-muted-gray font-normal">
                  Client Name:
                </span>
                <span>{selectedReceiptRow.clientName}</span>
              </div>
              <div className="flex justify-between border-b border-neutral-100 pb-2">
                <span className="text-muted-gray font-normal">
                  Settled Amount:
                </span>
                <span className="text-brand-olive font-extrabold text-sm">
                  ₦{selectedReceiptRow.amount.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between border-b border-neutral-100 pb-2">
                <span className="text-muted-gray font-normal">Status:</span>
                <span className="bg-brand-olive/10 text-brand-olive px-2.5 py-0.5 rounded font-extrabold text-[9px] uppercase tracking-wide">
                  Reconciled & Cleared
                </span>
              </div>
              <div className="flex justify-between border-b border-neutral-100 pb-2">
                <span className="text-muted-gray font-normal">
                  Operator / Auditor:
                </span>
                <span>Ngozi Eze (Accounts Team)</span>
              </div>
            </div>

            {/* Stylized Seal/Stamp Watermark */}
            <div className="relative h-16 flex items-center justify-center overflow-hidden border-t border-border-warm/50 pt-2">
              <div className="border-2 border-brand-teal/30 text-brand-teal/40 font-serif text-[10px] font-extrabold rounded px-3 py-1 uppercase tracking-widest rotate-6 transform select-none">
                Rolad Auditor Signed
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <Button
                size="sm"
                variant="primary"
                onClick={() => setSelectedReceiptRow(null)}
                className="w-full bg-brand-teal hover:bg-brand-teal/95 font-bold"
              >
                Dismiss Receipt
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
