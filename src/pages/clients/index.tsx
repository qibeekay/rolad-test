import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import { useDataStore } from "../../store/dataStore";
import Button from "../../components/Button";
import Select from "../../components/Select";
import {
  Users,
  Search,
  Filter,
  Plus,
  ArrowRight,
  DollarSign,
  TrendingUp,
} from "lucide-react";

export default function Clients() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const role = user?.role || "MD / CEO";
  const { clients } = useDataStore();

  // Role permissions checks
  const isMarketing = role === "Marketing Officer";
  const canAddClient =
    role === "MD / CEO" || role === "Administrator" || role === "Sales Officer";

  // Filter States
  const [searchTerm, setSearchTerm] = useState("");
  const [productFilter, setProductFilter] = useState("All");
  const [stageFilter, setStageFilter] = useState("All");
  const [paymentFilter, setPaymentFilter] = useState("All");

  // Filtering Logic
  const filteredClients = clients.filter((client) => {
    const matchesSearch =
      client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.code.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesProduct =
      productFilter === "All" || client.productType === productFilter;

    const matchesStage =
      stageFilter === "All" || client.journeyStage === stageFilter;

    const matchesPayment =
      paymentFilter === "All" || client.paymentStatus === paymentFilter;

    return matchesSearch && matchesProduct && matchesStage && matchesPayment;
  });

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12 select-none">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="font-serif text-3xl font-extrabold text-brand-teal tracking-wide">
            Clients Register
          </h1>
          <p className="text-muted-gray text-sm mt-1">
            Searchable directory and compliance history for active properties
            and investment portfolios.
          </p>
        </div>

        {canAddClient && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => navigate("/intake")}
            className="bg-brand-teal text-white hover:bg-brand-teal/95 font-semibold text-xs py-2 shadow-sm rounded"
          >
            Launch Intake Form
          </Button>
        )}
      </div>

      {/* Filter Toolbar Card */}
      <div className="bg-white border border-border-warm rounded-lg p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-border-warm/60">
          <Filter className="w-4.5 h-4.5 text-brand-teal" />
          <h2 className="text-xs font-bold text-brand-teal uppercase tracking-wider">
            Granular Query Filters
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Search bar */}
          <div className="px-3 bg-white rounded border border-border-warm flex items-center gap-2 w-full">
            <Search className="w-4 h-4 text-muted-gray" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 bg-transparent outline-none text-charcoal py-1.5 text-xs placeholder:text-muted-gray/70"
              placeholder="Search by client or code..."
            />
          </div>
          {/* Product Type Filter */}
          <div className="w-full sm:w-auto">
            <Select
              options={[
                { value: "All", label: "Product Type: All" },
                { value: "Land & Property", label: "Land & Property" },
                { value: "Investment", label: "Investment" },
              ]}
              value={productFilter}
              onChange={setProductFilter}
              className="w-full"
            />
          </div>
          {/* Journey Stage Filter */}
          <div className="w-full sm:w-auto">
            <Select
              options={[
                { value: "All", label: "Journey Stage: All" },
                { value: "SubscriptionForm", label: "Subscription Form" },
                { value: "Payment & Setup", label: "Payment & Setup" },
                { value: "Verification", label: "Verification" },
                { value: "Active Portfolio", label: "Active Portfolio" },
                { value: "Allocation", label: "Awaiting Allocation" },
                { value: "Maturity", label: "Maturity" },
                { value: "Handover", label: "Payment Rollover" },
              ]}
              value={stageFilter}
              onChange={setStageFilter}
              className="w-full"
            />
          </div>

          {/* Payment Status Filter */}
          <div className="w-full sm:w-auto">
            <Select
              options={[
                { value: "All", label: "Payment Status: All" },
                { value: "Paid", label: "Paid" },
                { value: "Outstanding", label: "Outstanding" },
                { value: "Late", label: "Late" },
                { value: "Missed", label: "Missed" },
              ]}
              value={paymentFilter}
              onChange={setPaymentFilter}
              className="w-full"
            />
          </div>
        </div>
      </div>

      {/* Main Tabular Matrix */}
      <div className="bg-white border border-border-warm rounded-lg shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-border-warm bg-neutral-50/50 flex justify-between items-center">
          <h2 className="font-serif text-lg font-bold text-brand-teal">
            Client Directory List
          </h2>
          <span className="text-[9px] font-bold text-brand-teal bg-brand-teal/5 px-2.5 py-1 rounded">
            {filteredClients.length} DIRECTORY ENTRIES
          </span>
        </div>

        <div className="overflow-x-auto">
          {filteredClients.length === 0 ? (
            <div className="text-center py-12">
              <Users className="w-10 h-10 text-muted-gray/40 mx-auto mb-2" />
              <p className="text-xs text-muted-gray font-medium">
                No matching clients found in directory.
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border-warm text-[10px] font-bold text-muted-gray uppercase tracking-wider bg-neutral-50/30">
                  <th className="px-6 py-3">Client Code</th>
                  <th className="px-6 py-3">Client Name</th>
                  <th className="px-6 py-3">Product Type</th>
                  <th className="px-6 py-3">Journey Stage</th>
                  {!isMarketing && (
                    <>
                      <th className="px-6 py-3">Paid</th>
                      <th className="px-6 py-3">Outstanding</th>
                      <th className="px-6 py-3">Payment Status</th>
                    </>
                  )}
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-warm text-xs text-charcoal">
                {filteredClients.map((client) => (
                  <tr
                    key={client.id}
                    className="hover:bg-neutral-50/50 transition-all duration-150 group"
                  >
                    <td className="px-6 py-4 font-mono text-[11px] text-muted-gray font-semibold">
                      {client.code}
                    </td>
                    <td className="px-6 py-4">
                      <Link
                        to={`/clients/${client.id}`}
                        className="font-serif font-bold text-charcoal hover:text-brand-teal hover:underline transition-colors block text-sm"
                      >
                        {client.name}
                      </Link>
                      <span className="text-[10px] text-muted-gray mt-0.5 block">
                        {client.phone}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-medium text-muted-gray">
                      {client.productType}
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-block text-[9px] font-bold text-brand-teal bg-brand-teal/5 px-2.5 py-0.5 rounded">
                        {client.journeyStage}
                      </span>
                    </td>
                    {!isMarketing && (
                      <>
                        <td className="px-6 py-4 font-semibold text-brand-olive">
                          ${client.paid.toLocaleString()}
                        </td>
                        <td className="px-6 py-4 font-semibold text-charcoal">
                          ${client.outstanding.toLocaleString()}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`px-2 py-0.5 rounded font-bold text-[9px] ${
                              client.paymentStatus === "Paid"
                                ? "text-brand-olive bg-brand-olive/10"
                                : client.paymentStatus === "Outstanding"
                                  ? "text-brand-teal bg-brand-teal/10"
                                  : "text-status-late bg-status-late/10"
                            }`}
                          >
                            {client.paymentStatus}
                          </span>
                        </td>
                      </>
                    )}
                    <td className="px-6 py-4 text-right">
                      <Link
                        to={`/clients/${client.id}`}
                        className="inline-flex items-center gap-1.5 font-bold text-brand-teal hover:underline text-[11px]"
                      >
                        <span>View</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
