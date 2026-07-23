import client from "../client";

export interface LedgerRow {
  clientId: string;
  clientCode: string;
  fullName: string;
  paymentStatus: string;
  paidKobo: string;
  outstandingKobo: string;
  overdueKobo: string;
  productTypeCode: string;
  productTypeLabel: string;
}

export interface RiskRegisterRow {
  clientId: string;
  clientCode: string;
  fullName: string;
  overdueKobo: string;
  paymentStatus: string;
  lastAttemptAt?: string;
  riskScore: number;
}

export interface CommissionRow {
  id: string;
  clientId: string;
  clientCode: string;
  clientName: string;
  closureAgentId: string;
  closureAgentName: string;
  contractAmountKobo: string;
  commissionAmountKobo: string;
  status: "pending" | "approved" | "paid";
  createdAt: string;
}

export interface CommissionsResponse {
  data: CommissionRow[];
  totalPendingKobo: string;
  totalApprovedKobo: string;
  totalPaidKobo: string;
}

export interface SalesLeaderboardRow {
  staffId: string;
  firstName: string;
  lastName: string;
  totalClients: number;
  activeClients: number;
  closedAmountKobo: string;
  paidAmountKobo: string;
  conversionRate: number;
}

export interface MarketingSummary {
  leadSources: {
    data: Array<{
      source: string;
      totalClients: number;
      activeClients: number;
      totalContractKobo: string;
      paidKobo: string;
    }>;
  };
  conversionFunnel: {
    data: Array<{
      stage: string;
      count: number;
    }>;
    overallConversionRate: number;
  };
  totalLeads: number;
  totalActiveClients: number;
}

export interface AccountsKpis {
  pipelineDuesKobo?: string | number | null;
  totalRevenueCollectedKobo?: string | number | null;
  outstandingPaymentKobo?: string | number | null;
  outstandingCommissionKobo?: string | number | null;
  dueInvestmentKobo?: string | number | null;
  pipelineDues?: string | number | null;
  totalRevenueCollected?: string | number | null;
  outstandingPayment?: string | number | null;
  outstandingCommission?: string | number | null;
  dueInvestment?: string | number | null;
}

// Accounts Fetchers
export const getAccountsKpis = () =>
  client.get<any, AccountsKpis>("/accounts/kpis");

export const getAccountsLedger = () =>
  client.get<any, LedgerRow[]>("/accounts/ledger");

export const getRiskRegister = () =>
  client.get<any, RiskRegisterRow[]>("/accounts/risk-register");

export interface RoiPayoutRow {
  clientId: string;
  clientCode: string;
  clientName: string;
  closureAgentId: string;
  closureAgentName: string;
  contractAmountKobo: string;
  roiAmountKobo: string;
  status: string;
  dueDate: string;
}

export interface RoiPayoutsResponse {
  data: RoiPayoutRow[];
  totalRoiPayoutKobo: string;
}

export const getAccountsCommissions = () =>
  client.get<any, CommissionsResponse>("/accounts/commissions");

export const getAccountsRoiPayouts = () =>
  client.get<any, RoiPayoutsResponse>("/accounts/roi-payouts");

// Sales Fetchers
export const getSalesLeaderboard = () =>
  client.get<any, { data: SalesLeaderboardRow[] }>("/sales/leaderboard");

export const getSalesCommissions = () =>
  client.get<any, CommissionsResponse>("/sales/commissions");

export const getMarketingSummary = () =>
  client.get<any, MarketingSummary>("/marketing/summary");

// Accounts Audits (§8/§9)
export interface AccountsAuditEntry {
  id: string;
  clientId: string;
  clientCode: string;
  clientName: string;
  closureAgentId?: string;
  closureAgentName?: string;
  type: "roi_payout" | "commission_release" | "commission_adjustment";
  amountKobo: string;
  status: "pending" | "approved" | "paid" | "rejected";
  note?: string;
  productTypeCode?: string;
  loggedByName?: string;
  createdAt: string;
}

export interface AccountsAuditsResponse {
  data: AccountsAuditEntry[];
  totalRoiPayoutKobo: string;
  totalCommissionReleaseKobo: string;
  totalAdjustmentKobo: string;
}

export interface LogAuditPayload {
  clientId: string;
  type: "roi_payout" | "commission_release" | "commission_adjustment";
  amountKobo: string;
  status?: "pending" | "approved" | "paid" | "rejected";
  note?: string;
}

export const getAccountsAudits = async (type?: string) => {
  try {
    return await client.get<any, AccountsAuditsResponse>("/accounts/audits", { params: { type } });
  } catch (err: any) {
    if (err?.statusCode === 404) {
      console.warn("[MISSING ENDPOINT] GET /accounts/audits for Accounts Audits List");
      return { data: [], totalRoiPayoutKobo: "0", totalCommissionReleaseKobo: "0", totalAdjustmentKobo: "0" };
    }
    throw err;
  }
};

export const logAccountsAudit = async (payload: LogAuditPayload) => {
  try {
    return await client.post<any, AccountsAuditEntry>("/accounts/audits", payload);
  } catch (err: any) {
    if (err?.statusCode === 404) {
      console.warn("[MISSING ENDPOINT] POST /accounts/audits for Log Audit Entry");
    }
    throw err;
  }
};

// Sales Payout Release (§8/§9)
export interface ReleasePayoutPayload {
  clientId: string;
  commissionAmountKobo: string;
  note?: string;
}

export interface ReleasePayoutResponse {
  clientId: string;
  clientCode: string;
  clientName: string;
  closureAgentId: string;
  closureAgentName: string;
  releaseAmountKobo: string;
  status: "pending";
  releasedBy: string;
}

export const releaseSalesPayout = async (payload: ReleasePayoutPayload) => {
  try {
    return await client.post<any, ReleasePayoutResponse>("/sales/release-payout", payload);
  } catch (err: any) {
    if (err?.statusCode === 404) {
      console.warn("[MISSING ENDPOINT] POST /sales/release-payout for Sales Payout Release");
    }
    throw err;
  }
};

// Marketing Leads (§8)
export interface MarketingLeadRow {
  clientCode: string;
  category: string;
  campaignName: string;
  salesAgent: string;
  stage: string;
  clientName: string;
  referralSource: string;
}

export interface MarketingLeadsResponse {
  data: MarketingLeadRow[];
  totalLeads: number;
  landPropertyCount: number;
  investmentCount: number;
}

export const getMarketingLeads = async () => {
  try {
    return await client.get<any, MarketingLeadsResponse>("/marketing/leads");
  } catch (err: any) {
    if (err?.statusCode === 404) {
      console.warn("[MISSING ENDPOINT] GET /marketing/leads for Marketing Lead Gen Summary");
      return { data: [], totalLeads: 0, landPropertyCount: 0, investmentCount: 0 };
    }
    throw err;
  }
};

// Marketing Campaigns (§7/§8/§9)
export interface MarketingCampaignItem {
  id: string;
  name: string;
  objective?: string;
  channel: string;
  startDate?: string;
  endDate?: string;
  spendKobo: string;
  leadsGenerated: number;
  conversions: number;
  costPerLeadKobo: string;
  createdByStaffId?: string;
  createdByStaffName?: string;
  createdAt: string;
}

export interface MarketingCampaignsResponse {
  data: MarketingCampaignItem[];
  totalSpendKobo: string;
  totalLeads: number;
  totalConversions: number;
  avgCostPerLeadKobo: string;
}

export interface CreateCampaignPayload {
  name: string;
  objective?: string;
  channel: string;
  startDate?: string;
  endDate?: string;
  spendKobo: string | number;
  leadsGenerated?: number;
  conversions?: number;
  notes?: string;
}

export const getMarketingCampaigns = async () => {
  try {
    return await client.get<any, MarketingCampaignsResponse>("/marketing/campaigns");
  } catch (err: any) {
    if (err?.statusCode === 404) {
      console.warn("[MISSING ENDPOINT] GET /marketing/campaigns for Marketing Campaigns Timeline");
      return { data: [], totalSpendKobo: "0", totalLeads: 0, totalConversions: 0, avgCostPerLeadKobo: "0" };
    }
    throw err;
  }
};

export const createMarketingCampaign = async (payload: CreateCampaignPayload) => {
  try {
    return await client.post<any, MarketingCampaignItem>("/marketing/campaigns", payload);
  } catch (err: any) {
    if (err?.statusCode === 404) {
      console.warn("[MISSING ENDPOINT] POST /marketing/campaigns for Create Campaign");
    }
    throw err;
  }
};

// Marketing KPIs (§8)
export interface MarketingKpisResponse {
  totalSpendKobo: string;
  totalLeads: number;
  leadBreakdown?: {
    landProperty: number;
    investment: number;
  };
  acquiredAccounts: number;
  averageCacKobo: string;
}

export const getMarketingKpis = async () => {
  try {
    return await client.get<any, MarketingKpisResponse>("/marketing/kpis");
  } catch (err: any) {
    if (err?.statusCode === 404) {
      console.warn("[MISSING ENDPOINT] GET /marketing/kpis for Marketing KPIs");
      return null;
    }
    throw err;
  }
};


