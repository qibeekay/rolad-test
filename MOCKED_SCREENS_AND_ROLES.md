# Rolad Properties (rolad-props) - Mocked Screens, Roles, and Data Map

This document outlines the role-based structural access control matrix, the functional details of each screen, and the underlying mock data models implemented within the application.

---

## 1. Mock Profiles & Roles Reference

Mock users are defined in [authStore.ts](file:///c:/Users/User/Documents/rolad-props/src/store/authStore.ts) and can be selected at the **Login** screen to simulate different workspace perspectives.

| Profile Name        | Assigned Role            | Mock Email                     | Mock Avatar & Focus Area                                                     |
| :------------------ | :----------------------- | :----------------------------- | :--------------------------------------------------------------------------- |
| **Chuka Rolad**     | MD / CEO                 | `chuka.rolad@roladops.com`     | Full organizational oversight, approvals authority.                          |
| **Adaobi Rolad**    | Administrator            | `adaobi.rolad@roladops.com`    | System configuration, logistics coordination, project milestones overrides.  |
| **Ngozi Eze**       | Accounts Lead            | `ngozi.eze@roladops.com`       | Financial records auditing, balance sheet review, commission logs.           |
| **David Adekunle**  | Project Manager          | `david.adekunle@roladops.com`  | Site construction progress, engineering signoffs, timeline management.       |
| **Zainab Yusuf**    | Client Relations Officer | `zainab.yusuf@roladops.com`    | Customer journeys, onboarding touchpoints, communications, document vetting. |
| **Tayo Bankole**    | Sales Officer            | `tayo.bankole@roladops.com`    | Lead conversions, property closures, commissions performance.                |
| **Chidinma Okafor** | Marketing Officer        | `chidinma.okafor@roladops.com` | Lead acquisition funnels, campaign allocations, marketing ROI.               |

---

## 2. Route & Screens Access Matrix

Role Guards are configured dynamically in [AppRoutes.tsx](file:///c:/Users/User/Documents/rolad-props/src/routes/AppRoutes.tsx). When an unauthorized role attempts to access a guarded console, they are shown an **Access Restricted** lock page with a custom message explaining their profile permissions.

| Route            | Associated Screen                     | Permitted Roles                                                          | Excluded / Restricted Roles                             |
| :--------------- | :------------------------------------ | :----------------------------------------------------------------------- | :------------------------------------------------------ |
| `/login`         | **Login Screen**                      | _All_ (No guard)                                                         | None                                                    |
| `/dashboard`     | **Executive / Operations Dashboard**  | **All Roles**                                                            | None (Customized views per role)                        |
| `/clients`       | **Client Directory & Stage Tracker**  | **All Roles**                                                            | None                                                    |
| `/clients/:id`   | **Client Profile & Ledgers**          | **All Roles**                                                            | None (Fields/Actions depend on role permissions)        |
| `/projects`      | **Project Milestone Console**         | **All Roles**                                                            | None (Updates restricted to Project Manager/MD)         |
| `/accounts`      | **Financial Ledgers & Commissions**   | MD / CEO, Accounts Lead, Client Relations, Sales                         | **Administrator** (Completely restricted)               |
| `/management`    | **Operational Overrides & Approvals** | MD / CEO, Administrator, Accounts Lead, Project Manager                  | Client Relations, Sales, Marketing                      |
| `/intake`        | **Client Intake Form & Vetting**      | MD / CEO, Administrator, Client Relations, Sales                         | Accounts Lead, Project Manager, Marketing               |
| `/sales`         | **Sales Dashboard & Commissions**     | MD / CEO, Administrator, Accounts Lead, Sales                            | Client Relations, Project Manager, Marketing            |
| `/marketing`     | **Marketing Campaigns & Funnels**     | MD / CEO, Marketing Officer                                              | **Administrator**, Accounts, PM, CS, Sales (Restricted) |
| `/hr` _(hidden)_ | **Personnel Registry & Appraisals**   | MD / CEO, Administrator _(Configured in code, commented out in routing)_ | Others                                                  |

---

## 3. Screen-by-Screen Breakdown & Interactions

### 📊 Dashboard Screen (`/dashboard`)

- **Permitted Roles:** All
- **Aesthetics & Visuals:** Sleek dark-teal styled layout with grid KPI Cards and context-specific Alert Banners.
- **Data Rendered:**
  - **KPIs:** Live calculations of _Total Portfolio Value_, _Value at Risk_ (sum of late/missed balances), and _Active Clients Count_.
  - **Activity Feed:** Dynamic list of transaction audit logs.
- **Role-Specific Personalization:**
  - **MD / CEO:** Displays executive stats and "MD Briefing" panel. Accesses all activity logs.
  - **Administrator:** Displays "Pending Operations Needing Action" card highlighting clients with missing or pending documents. Activity feed filters to file actions and logistical approvals.
  - **Client Relations:** Displays "Transitional Clients Update" card highlighting clients in onboarding stages needing contact. Activity feed filters to stage transitions and notifications.
  - **Sales Officer:** Displays "Update Required" card highlighting clients they closed that have missing biodata or overdue invoices. Activity feed filters to their client actions.
  - **Project Manager:** Displays "Project Allocation Milestones" card. Activity feed filters to construction, milestones, and site allocations.
  - **Marketing Officer:** Displays "Campaign Funnels Summary" card. Activity feed filters to campaign allocations and lead status.

---

### 👥 Clients Directory Screen (`/clients`)

- **Permitted Roles:** All
- **Aesthetics & Visuals:** Tabbed filter grids showing stages of client conversion (Assessment, Intake, Allocation, Active portfolio, etc.).
- **Interactions:**
  - Onboard new client profile (specifies name, address, email, product type - _Land & Property_ vs. _Investment_).
  - Quick-switch timeline status triggers stage-progression and logs it in the shared activity registry.

---

### 👤 Client Profile Screen (`/clients/:id`)

- **Permitted Roles:** All
- **Visual Structure:** 3-tab sub-panel (Ledger, Documents, Journal Notes).
- **Interactions:**
  - **Documents Tab:** File or void certificates (e.g. C of O Certificate, Survey Plan, Deed of Assignment). Toggling writes an audit stamp detailing the actor's username, role, and the system timestamp.
  - **Journal Notes Tab:** Append custom annotations regarding site visits, payments, or client interactions.
  - **Ledger Tab:**
    - Log payments directly against individual invoices.
    - Add adjustment balance forms to record cost variations, automatically recalculating outstanding/overdue balances and updating the client's payment health indicator (`Paid`, `Outstanding`, `Late`, `Missed`).

---

### 🏛️ Accounts Console Screen (`/accounts`)

- **Permitted Roles:** MD / CEO, Accounts Lead, Client Relations, Sales _(Admin is Blocked)_
- **Data Rendered & Operations:**
  - **Portfolio Balances Ledger:** View lists of outstanding/overdue client invoices.
  - **Sales Commissions Ledger:** List of referral commissions earned by Sales Officers. The Accounts Lead or CEO can click to Approve or Pay these commissions.
  - **ROI Investment Distributions:** Tracks mature ROI payouts for clients holding the "Investment" product type.

---

### 🚧 Projects Console Screen (`/projects`)

- **Permitted Roles:** All
- **Data Rendered:** View progress charts of land development projects. Displays status (`pending`, `in_progress`, `completed`) of three core engineering milestones:
  1.  Architectural Layout
  2.  Structural Integrity
  3.  Civil & Foundation
- **Role Restrictions:**
  - Only **Project Managers** or the **MD / CEO** can submit structural milestone updates.

---

### 🛡️ Management Screen (`/management`)

- **Permitted Roles:** MD / CEO, Administrator, Accounts Lead, Project Manager _(CS, Sales, Marketing Blocked)_
- **Aesthetics & Visuals:** Exclusive tools partitioned by operational tier.
- **MD / CEO Layout (Review Board):**
  - Lists pending budget requests, onboarding approvals, and layout variance waivers submitted by staff.
  - **AI Synthesis Summary Panel:** Explains recommended action for each request based on historical ledger patterns (e.g. _"AI Context: Client holds active setup stage. Paid: $X, Overdue: $Y. Nominal risk. Recommend approval."_).
  - Allows approving or denying the request. Approval triggers write mutations, changing the target client's stage, adjusting their budget layout, or adding a variance waiver to journal records.
- **Administrator Layout (Clerical Workspace):**
  - **Widget 1 (View Active Subscriptions):** Tracking investment portfolios.
  - **Widget 2 (Log Milestone Updates):** Administrative override interface for engineering milestones.
  - **Widget 3 (Request Management Action):** Package details, cost variations, and client codes to submit budget overrides or vetting waivers to the MD's approval board.

---

### 📝 Intake Screen (`/intake`)

- **Permitted Roles:** MD / CEO, Administrator, Client Relations, Sales
- **Interactions:** Forms and checklist structures to upload initial biodata, request ID documents, and generate subscription records.

---

### 📈 Sales Console Screen (`/sales`)

- **Permitted Roles:** MD / CEO, Administrator, Accounts Lead, Sales
- **Data Rendered:** Leaderboards of closure agents, tracking sales volume, conversion speed (closure rate), and earned commissions.

---

### 📣 Marketing Dashboard Screen (`/marketing`)

- **Permitted Roles:** MD / CEO, Marketing Officer _(Admin is Blocked)_
- **Data Rendered:**
  - Lead acquisition sources comparison charts (Billboard vs. Instagram Ads vs. Referral Channels).
  - Conversion funnels showing progression from Lead -> Subscription -> Active Client.

---

### 💼 HR Registry Screen (`/hr`) _(Optional component)_

- **Status:** Layout structure is fully coded but commented out in sidebar navigation by default.
- **Data Rendered & Operations:**
  - **Employee Directory:** Detailed records of staff status (`Active`, `On Leave`, `Suspended`), joined dates, and performance evaluations.
  - **Appraisal Logging:** Log performance reviews (scores 1-5 and narrative details).
  - **Leave Request Center:** Approve or deny pending employee leave requests (maternity, annual, etc.), which automatically transitions the employee status to `On Leave` upon approval.

---

## 4. Zustand Data Store Models Reference

Mock structures are declared in [dataStore.ts](file:///c:/Users/User/Documents/rolad-props/src/store/dataStore.ts). Key interfaces include:

```typescript
export interface Client {
  id: string;
  name: string;
  code: string;
  phone: string;
  email: string;
  address: string;
  productType: "Land & Property" | "Investment";
  journeyStage: string;
  paymentStatus: "Paid" | "Outstanding" | "Late" | "Missed";
  outstanding: number;
  overdue: number;
  paid: number;
  documents: DocumentItem[];
  ledger: LedgerItem[];
  coordinates?: string;
  estateLabel?: string;
  journalNotes?: string[];
  campaignDetails?: string;
  lands?: LandItem[];
  closureAgent?: string;
}

export interface Project {
  id: string;
  clientName: string;
  landName: string;
  estateLabel: string;
  coordinates: string;
  architectural: "completed" | "in_progress" | "pending";
  structural: "completed" | "in_progress" | "pending";
  civil: "completed" | "in_progress" | "pending";
}

export interface ApprovalItem {
  id: string;
  title: string;
  requestedBy: string;
  cost?: string;
  details: string;
  status: "Pending" | "Approved" | "Rejected";
  clientCode?: string;
}

export interface Employee {
  id: string;
  name: string;
  role: string;
  status: "Active" | "On Leave" | "Suspended";
  appraisalRating: number;
  appraisalNotes: string;
  joinedDate: string;
}
```
