import { useState } from "react";
import { useAuthStore } from "../../store/authStore";
import { useDataStore } from "../../store/dataStore";
import { toast } from "../../utils/toast";
import Button from "../../components/Button";
import Select from "../../components/Select";
import {
  FileText,
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Layers,
  ShieldCheck,
  Check,
  X,
  Megaphone,
} from "lucide-react";

interface Prospect {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  dob: string;
  idType: string;
  idNumber: string;
  productType: "Land & Property" | "Investment";
  installmentProfile: string;
  estateLabel?: string;
  coordinates?: string;
  campaignDetails: string;
}

export default function Intake() {
  const { user } = useAuthStore();
  const role = user?.role || "MD / CEO";
  const { addClient, logActivity } = useDataStore();

  const isAdmin = role === "Administrator";
  const isClientRelations = role === "Client Relations Officer";
  const isReadOnly = !isAdmin && !isClientRelations;
  const canUploadCSV = isAdmin || isClientRelations;

  const [idFile, setIdFile] = useState<File | null>(null);

  // Form State
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [dob, setDob] = useState("");
  const [idType, setIdType] = useState("National ID");
  const [idNumber, setIdNumber] = useState("");
  const [productType, setProductType] = useState<
    "Land & Property" | "Investment"
  >("Land & Property");
  const [installmentProfile, setInstallmentProfile] = useState(
    "12 Months Milestone Plan",
  );
  const [estateLabel, setEstateLabel] = useState("Lekki Oceanfront Gate B");
  const [coordinates, setCoordinates] = useState("6.4290° N, 3.4250° E");
  const [campaignDetails, setCampaignDetails] = useState("");

  // In-memory list of prospective leads awaiting verification
  const [prospects, setProspects] = useState<Prospect[]>([
    {
      id: "prospect-1",
      name: "Alhaji Ibrahim Musa",
      phone: "+234 809 999 8888",
      email: "ibrahim.musa@capitalventures.ng",
      address: "12 Gwarinpa Estate, Abuja",
      dob: "1978-04-12",
      idType: "International Passport",
      idNumber: "A0918239A",
      productType: "Land & Property",
      installmentProfile: "24 Months Development Plan",
      estateLabel: "Lekki Oceanfront Gate A",
      coordinates: "6.4280° N, 3.4225° E",
      campaignDetails: "Instagram Summer Promo 2026",
    },
    {
      id: "prospect-2",
      name: "Dr. Chioma Nwachukwu",
      phone: "+234 703 444 8811",
      email: "chioma.n@healthtech.com.ng",
      address: "Block B2, Victoria Garden City, Lekki, Lagos",
      dob: "1985-09-24",
      idType: "Driver License",
      idNumber: "DL-NG-8123A",
      productType: "Investment",
      installmentProfile: "Single Premium Growth Plan",
      campaignDetails: "Corporate Referral",
    },
  ]);

  const handleIntakeSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (isReadOnly) {
      toast.error("Access Restricted: Your role has Read-Only intake access.");
      return;
    }

    // Basic Validation
    if (!phone.startsWith("+234")) {
      toast.error("Phone number must utilize the +234 country code layout.");
      return;
    }

    const newProspect: Prospect = {
      id: `prospect-${Date.now()}`,
      name,
      phone,
      email,
      address,
      dob,
      idType,
      idNumber,
      productType,
      installmentProfile,
      estateLabel: productType === "Land & Property" ? estateLabel : undefined,
      coordinates: productType === "Land & Property" ? coordinates : undefined,
      campaignDetails: campaignDetails || "Direct Onboarding Sheet",
    };

    setProspects([...prospects, newProspect]);
    toast.success("Prospective lead submitted to verification buffer.");

    // Log Activity
    logActivity(
      `Intake log submitted for prospect "${name}"`,
      user?.name || role,
    );

    // Reset Form
    setName("");
    setPhone("");
    setEmail("");
    setAddress("");
    setDob("");
    setIdNumber("");
    setIdFile(null);
    setCampaignDetails("");
  };

  const handleApproveProspect = (prospect: Prospect) => {
    if (isReadOnly) {
      toast.error("Authorization Denied: Your role cannot approve leads.");
      return;
    }

    const nowTimestamp = new Date()
      .toISOString()
      .replace("T", " ")
      .substring(0, 19);

    // Write to central client store
    addClient({
      name: prospect.name,
      phone: prospect.phone,
      email: prospect.email,
      address: prospect.address,
      productType: prospect.productType,
      journeyStage: "Subscription Form",
      paymentStatus: "Paid", // Default
      outstanding: prospect.productType === "Land & Property" ? 500000 : 0,
      overdue: 0,
      paid: prospect.productType === "Land & Property" ? 100000 : 250000,
      campaignDetails: prospect.campaignDetails,
      documents: [
        {
          name: "Intake Biometrics File",
          status: "filed",
          updatedBy: user?.name || role,
          timestamp: nowTimestamp,
        },
        {
          name: `${prospect.idType} Verification`,
          status: "filed",
          updatedBy: user?.name || role,
          timestamp: nowTimestamp,
        },
      ],
      ledger: [
        {
          invoiceId: `INV-INIT-${Math.floor(100 + Math.random() * 900)}`,
          amount: prospect.productType === "Land & Property" ? 100000 : 250000,
          dueDate: new Date().toISOString().substring(0, 10),
          status: "Paid",
        },
      ],
      estateLabel: prospect.estateLabel,
      coordinates: prospect.coordinates,
    });

    setProspects(prospects.filter((p) => p.id !== prospect.id));
    toast.success(
      `Client "${prospect.name}" verified & written to active register.`,
    );
    logActivity(
      `Verified & onboarded client "${prospect.name}"`,
      user?.name || role,
    );
  };

  const handleRejectProspect = (id: string, name: string) => {
    if (isReadOnly) {
      toast.error(
        "Authorization Denied: Client Relations cannot reject leads.",
      );
      return;
    }

    setProspects(prospects.filter((p) => p.id !== id));
    toast.info(`Prospect "${name}" rejected and removed from buffer.`);
    logActivity(
      `Rejected prospect onboarding for "${name}"`,
      user?.name || role,
    );
  };

  const handleDownloadTemplate = () => {
    const csvContent =
      "FullName,Phone,Email,Address,DOB,IdType,IdNumber,ProductType,InstallmentProfile,EstateLabel,Coordinates,CampaignDetails\n" +
      "Flora Nnamaka,+234 810 555 6677,flora.n@rolad.com.ng,Plot 15 Lekki Phase 1,1990-05-15,National ID,NID-908129,Investment,Single Premium Growth Plan,,,Internal Newsletter Campaign\n" +
      "Emeka Okafor,+234 809 111 2222,emeka.okafor@gmail.com,18 Ring Road Ibadan,1983-11-20,International Passport,P-871923,Land & Property,12 Months Milestone Plan,Lekki Oceanfront Gate A,6.4281° N, 3.4219° E,VGC Billboard Campaign\n";
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "rolad_bulk_client_template.csv");
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("CSV template downloaded!");
  };

  const handleCSVImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) return;

      const lines = text
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length <= 1) {
        toast.error("CSV file is empty or missing data rows.");
        return;
      }

      // Header validation
      const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
      const requiredHeaders = [
        "fullname",
        "phone",
        "email",
        "address",
        "dob",
        "idtype",
        "idnumber",
        "producttype",
        "installmentprofile",
      ];
      const missing = requiredHeaders.filter((req) => !headers.includes(req));
      if (missing.length > 0) {
        toast.error(`Invalid CSV headers. Missing: ${missing.join(", ")}`);
        return;
      }

      // Map headers to indexes
      const idx = {
        name: headers.indexOf("fullname"),
        phone: headers.indexOf("phone"),
        email: headers.indexOf("email"),
        address: headers.indexOf("address"),
        dob: headers.indexOf("dob"),
        idType: headers.indexOf("idtype"),
        idNumber: headers.indexOf("idnumber"),
        productType: headers.indexOf("producttype"),
        installment: headers.indexOf("installmentprofile"),
        estate: headers.indexOf("estatelabel"),
        coords: headers.indexOf("coordinates"),
        campaign: headers.indexOf("campaigndetails"),
      };

      let importedCount = 0;
      let errorCount = 0;

      for (let i = 1; i < lines.length; i++) {
        const row = lines[i].split(",").map((v) => v.trim());
        if (row.length < requiredHeaders.length) continue;

        const nameVal = row[idx.name];
        const phoneVal = row[idx.phone];
        const emailVal = row[idx.email];
        const addressVal = row[idx.address];
        const dobVal = row[idx.dob];
        const idTypeVal = row[idx.idType];
        const idNumberVal = row[idx.idNumber];
        const pTypeVal = row[idx.productType];
        const instProfileVal = row[idx.installment];
        const estateVal = idx.estate !== -1 ? row[idx.estate] : "";
        const coordsVal = idx.coords !== -1 ? row[idx.coords] : "";
        const campaignVal = idx.campaign !== -1 ? row[idx.campaign] : "";

        // Validations
        if (!nameVal || !phoneVal || !emailVal || !pTypeVal) {
          errorCount++;
          continue;
        }

        if (!phoneVal.startsWith("+234")) {
          errorCount++;
          continue;
        }

        const productTypeParsed =
          pTypeVal.toLowerCase().includes("land") ||
          pTypeVal.toLowerCase().includes("prop")
            ? ("Land & Property" as const)
            : ("Investment" as const);

        const nowTimestamp = new Date()
          .toISOString()
          .replace("T", " ")
          .substring(0, 19);

        // Add to active clients via addClient store action
        addClient({
          name: nameVal,
          phone: phoneVal,
          email: emailVal,
          address: addressVal || "No address provided",
          productType: productTypeParsed,
          journeyStage: "Subscription Form",
          paymentStatus: "Outstanding",
          outstanding:
            productTypeParsed === "Land & Property" ? 500000 : 250000,
          overdue: 0,
          paid: 0,
          campaignDetails: campaignVal || "CSV Bulk Import",
          estateLabel:
            productTypeParsed === "Land & Property"
              ? estateVal || "Lekki Oceanfront Gate B"
              : undefined,
          coordinates:
            productTypeParsed === "Land & Property"
              ? coordsVal || "6.4290° N, 3.4250° E"
              : undefined,
          documents: [
            {
              name: "Intake Biometrics File",
              status: "filed",
              updatedBy: user?.name || role,
              timestamp: nowTimestamp,
            },
            {
              name: `${idTypeVal || "ID"} Verification`,
              status: "filed",
              updatedBy: user?.name || role,
              timestamp: nowTimestamp,
            },
            {
              name: "Deed of Assignment",
              status: "pending",
              updatedBy: "",
              timestamp: "",
            },
          ],
          ledger: [
            {
              invoiceId: `INV-INIT-${Math.floor(100 + Math.random() * 900)}`,
              amount: productTypeParsed === "Land & Property" ? 100000 : 250000,
              dueDate: new Date().toISOString().substring(0, 10),
              status: "Outstanding",
            },
          ],
        });

        logActivity(
          `Bulk onboarded client "${nameVal}" via CSV import`,
          user?.name || role,
        );
        importedCount++;
      }

      if (importedCount > 0) {
        toast.success(
          `Successfully imported ${importedCount} client profiles.`,
        );
      }
      if (errorCount > 0) {
        toast.info(
          `${errorCount} rows failed phone (+234) or key validation and were skipped.`,
        );
      }
    };

    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12 select-none">
      {/* Header */}
      <div>
        <h1 className="font-serif text-3xl font-extrabold text-brand-teal tracking-wide">
          Add New Client Data Form
        </h1>
        <p className="text-muted-gray text-sm mt-1">
          Structured onboarding collection sheet for biometrics, marketing
          campaign details, and compliance checks.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form Column */}
        <div className="lg:col-span-2 bg-white border border-border-warm rounded-lg shadow-sm p-6">
          {canUploadCSV && (
            <div className="bg-brand-teal/5 border border-brand-teal/15 p-5 rounded-lg mb-6 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-brand-teal/15">
                <div className="flex items-center gap-2">
                  <Layers className="w-4.5 h-4.5 text-brand-teal" />
                  <h3 className="font-serif text-sm font-bold text-brand-teal">
                    Bulk Client Onboarding (CSV Import)
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="text-[10px] text-brand-teal hover:underline font-bold cursor-pointer"
                >
                  Download CSV Template
                </button>
              </div>
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <label className="flex-1 w-full border border-dashed border-brand-teal/30 hover:border-brand-teal/50 rounded-lg p-4 flex flex-col items-center justify-center cursor-pointer transition-all bg-white shadow-sm">
                  <span className="font-semibold text-brand-teal text-xs text-center">
                    Click to select CSV File
                  </span>
                  <span className="text-[10px] text-muted-gray mt-0.5">
                    Accepts standard template layout
                  </span>
                  <input
                    type="file"
                    accept=".csv"
                    onChange={handleCSVImport}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 mb-6 pb-3 border-b border-border-warm/60">
            <FileText className="w-5 h-5 text-brand-teal" />
            <h2 className="font-serif text-lg font-bold text-brand-teal">
              Client Creation Sheet
            </h2>
          </div>

          <form onSubmit={handleIntakeSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Full Name */}
              <div>
                <label className="text-[10px] uppercase font-bold text-muted-gray tracking-wider block mb-1">
                  Full Name
                </label>
                <div className="relative flex items-center">
                  <User className="absolute left-3 w-4 h-4 text-muted-gray" />
                  <input
                    type="text"
                    required
                    disabled={isReadOnly}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Alhaji Ibrahim Musa"
                    className="w-full pl-10 pr-4 py-2 border border-border-warm rounded text-xs text-charcoal outline-none focus:border-brand-teal transition-all font-medium bg-white disabled:bg-neutral-50"
                  />
                </div>
              </div>

              {/* Phone */}
              <div>
                <label className="text-[10px] uppercase font-bold text-muted-gray tracking-wider block mb-1">
                  Phone (e.g. +234...)
                </label>
                <div className="relative flex items-center">
                  <Phone className="absolute left-3 w-4 h-4 text-muted-gray" />
                  <input
                    type="text"
                    required
                    disabled={isReadOnly}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+234 803 123 4567"
                    className="w-full pl-10 pr-4 py-2 border border-border-warm rounded text-xs text-charcoal outline-none focus:border-brand-teal transition-all font-medium bg-white disabled:bg-neutral-50"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="text-[10px] uppercase font-bold text-muted-gray tracking-wider block mb-1">
                  Email Address
                </label>
                <div className="relative flex items-center">
                  <Mail className="absolute left-3 w-4 h-4 text-muted-gray" />
                  <input
                    type="email"
                    required
                    disabled={isReadOnly}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@domain.ng"
                    className="w-full pl-10 pr-4 py-2 border border-border-warm rounded text-xs text-charcoal outline-none focus:border-brand-teal transition-all font-medium bg-white disabled:bg-neutral-50"
                  />
                </div>
              </div>

              {/* DOB */}
              <div>
                <label className="text-[10px] uppercase font-bold text-muted-gray tracking-wider block mb-1">
                  Date of Birth
                </label>
                <div className="relative flex items-center">
                  <Calendar className="absolute left-3 w-4 h-4 text-muted-gray" />
                  <input
                    type="date"
                    required
                    disabled={isReadOnly}
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-border-warm rounded text-xs text-charcoal outline-none focus:border-brand-teal transition-all font-medium bg-white disabled:bg-neutral-50"
                  />
                </div>
              </div>
            </div>

            {/* Address */}
            <div>
              <label className="text-[10px] uppercase font-bold text-muted-gray tracking-wider block mb-1">
                Residential Address
              </label>
              <div className="relative flex items-center">
                <MapPin className="absolute left-3 w-4 h-4 text-muted-gray" />
                <input
                  type="text"
                  required
                  disabled={isReadOnly}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Plot 10, Lekki phase 2, Lagos"
                  className="w-full pl-10 pr-4 py-2 border border-border-warm rounded text-xs text-charcoal outline-none focus:border-brand-teal transition-all font-medium bg-white disabled:bg-neutral-50"
                />
              </div>
            </div>

            {/* ID Verification Details */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 p-4 bg-neutral-50 border border-border-warm/60 rounded">
              <div>
                <label className="text-[10px] uppercase font-bold text-muted-gray tracking-wider block mb-1">
                  Identity Document Type
                </label>
                <Select
                  disabled={isReadOnly}
                  options={[
                    { value: "National ID", label: "National ID" },
                    {
                      value: "International Passport",
                      label: "International Passport",
                    },
                    { value: "Driver License", label: "Driver License" },
                    { value: "Voters Card", label: "Voters Card" },
                  ]}
                  value={idType}
                  onChange={setIdType}
                  className="w-full"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-muted-gray tracking-wider block mb-1">
                  ID Number
                </label>
                <input
                  type="text"
                  required
                  disabled={isReadOnly}
                  value={idNumber}
                  onChange={(e) => setIdNumber(e.target.value)}
                  placeholder="ID Number"
                  className="w-full px-3 py-2 border border-border-warm rounded text-xs text-charcoal outline-none focus:border-brand-teal transition-all bg-white disabled:bg-neutral-50"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-muted-gray tracking-wider block mb-1">
                  Upload ID File (Image/PDF)
                </label>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  disabled={isReadOnly}
                  onChange={(e) => {
                    if (e.target.files?.[0]) setIdFile(e.target.files[0]);
                  }}
                  className="w-full text-xs text-charcoal cursor-pointer mt-1"
                />
                {idFile && (
                  <p className="text-[9px] text-brand-olive font-semibold mt-1">
                    Uploaded: {idFile.name}
                  </p>
                )}
              </div>
            </div>

            {/* Campaign Details Field */}
            <div>
              <label className="text-[10px] uppercase font-bold text-muted-gray tracking-wider block mb-1">
                Campaign details
              </label>
              <div className="relative flex items-center">
                <Megaphone className="absolute left-3 w-4 h-4 text-muted-gray" />
                <input
                  type="text"
                  required
                  disabled={isReadOnly}
                  value={campaignDetails}
                  onChange={(e) => setCampaignDetails(e.target.value)}
                  placeholder="e.g. Summer Instagram Promo, Broker referral..."
                  className="w-full pl-10 pr-4 py-2 border border-border-warm rounded text-xs text-charcoal outline-none focus:border-brand-teal transition-all font-medium bg-white disabled:bg-neutral-50"
                />
              </div>
            </div>

            {/* Product configuration */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="text-[10px] uppercase font-bold text-muted-gray tracking-wider block mb-1">
                  Subscribed Product Type
                </label>
                <Select
                  disabled={isReadOnly}
                  options={[
                    { value: "Land & Property", label: "Land & Property" },
                    { value: "Investment", label: "Investment" },
                  ]}
                  value={productType}
                  onChange={(val) => setProductType(val as any)}
                  className="w-full font-semibold"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-muted-gray tracking-wider block mb-1">
                  Installment Model / Maturity Model
                </label>
                <Select
                  disabled={isReadOnly}
                  options={
                    productType === "Land & Property"
                      ? [
                          {
                            value: "12 Months Milestone Plan",
                            label: "12 Months Milestone Plan",
                          },
                          {
                            value: "24 Months Development Plan",
                            label: "24 Months Development Plan",
                          },
                          {
                            value: "Single Cash Settlement",
                            label: "Single Cash Settlement",
                          },
                        ]
                      : [
                          {
                            value: "Single Premium Growth Plan",
                            label: "Single Premium Growth Plan",
                          },
                          {
                            value: "Fixed Annuity Account (36 Months)",
                            label: "Fixed Annuity Account (36 Months)",
                          },
                          {
                            value: "Flexi Equity Trust",
                            label: "Flexi Equity Trust",
                          },
                        ]
                  }
                  value={installmentProfile}
                  onChange={setInstallmentProfile}
                  className="w-full"
                />
              </div>
            </div>

            {/* Land Allocations details (Land & Property Only) */}
            {productType === "Land & Property" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-4 border border-brand-teal/10 bg-brand-teal/5 rounded">
                <div>
                  <label className="text-[10px] uppercase font-bold text-brand-teal tracking-wider block mb-1">
                    Estate Label Allocation
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={estateLabel}
                    onChange={(e) => setEstateLabel(e.target.value)}
                    placeholder="Lekki Gate A"
                    className="w-full px-3 py-2 border border-border-warm rounded text-xs text-charcoal outline-none focus:border-brand-teal transition-all bg-white disabled:bg-neutral-50 font-medium"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-brand-teal tracking-wider block mb-1">
                    Plot Coordinates
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={coordinates}
                    onChange={(e) => setCoordinates(e.target.value)}
                    placeholder="Lat, Long"
                    className="w-full px-3 py-2 border border-border-warm rounded text-xs text-charcoal outline-none focus:border-brand-teal transition-all bg-white disabled:bg-neutral-50 font-medium"
                  />
                </div>
              </div>
            )}

            {/* Submit */}
            {!isReadOnly && (
              <div className="flex justify-end pt-2">
                <Button
                  variant="primary"
                  type="submit"
                  className="bg-brand-teal hover:bg-brand-teal/95 font-semibold text-xs px-6 py-2 shadow-sm rounded"
                >
                  File Client Profile
                </Button>
              </div>
            )}
          </form>
        </div>

        {/* Verification Buffer Column */}
        <div className="bg-white border border-border-warm p-6 rounded-lg shadow-sm flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-border-warm/60 mb-4">
            <h2 className="font-serif text-base font-bold text-brand-teal">
              Onboarding Buffer
            </h2>
            <span className="text-[9px] font-bold text-brand-olive bg-brand-olive/10 px-2 py-0.5 rounded">
              {prospects.length} PENDING
            </span>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto max-h-[500px] pr-1">
            {prospects.length === 0 ? (
              <div className="text-center py-10">
                <ShieldCheck className="w-10 h-10 text-brand-olive/40 mx-auto mb-2" />
                <p className="text-xs text-muted-gray font-medium">
                  Intake buffer is clear. No prospects awaiting verification.
                </p>
              </div>
            ) : (
              prospects.map((prospect) => (
                <div
                  key={prospect.id}
                  className="border border-border-warm rounded-lg p-4 bg-neutral-50 space-y-3"
                >
                  <div>
                    <h3 className="font-serif text-sm font-bold text-charcoal">
                      {prospect.name}
                    </h3>
                    <p className="text-[10px] text-brand-teal font-semibold mt-0.5">
                      {prospect.productType} • {prospect.idType} (
                      {prospect.idNumber})
                    </p>
                  </div>

                  <div className="text-[11px] text-muted-gray space-y-1">
                    <p>Phone: {prospect.phone}</p>
                    <p>Email: {prospect.email}</p>
                    <p>Address: {prospect.address}</p>
                    <p>DOB: {prospect.dob}</p>
                    <p className="text-brand-teal font-bold">
                      Campaign: {prospect.campaignDetails}
                    </p>
                    {prospect.estateLabel && (
                      <p className="text-brand-olive font-medium">
                        Allocation: {prospect.estateLabel} (
                        {prospect.coordinates})
                      </p>
                    )}
                  </div>

                  {!isReadOnly ? (
                    <div className="flex gap-2 pt-1 border-t border-border-warm/60">
                      <button
                        onClick={() =>
                          handleRejectProspect(prospect.id, prospect.name)
                        }
                        className="flex-1 flex items-center justify-center gap-1 py-1.5 text-[10px] font-bold text-status-missed bg-status-missed/5 hover:bg-status-missed/10 rounded cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Block</span>
                      </button>
                      <button
                        onClick={() => handleApproveProspect(prospect)}
                        className="flex-1 flex items-center justify-center gap-1 py-1.5 text-[10px] font-bold text-white bg-brand-teal hover:bg-brand-teal/95 rounded cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                    </div>
                  ) : (
                    <div className="text-center pt-1.5 border-t border-border-warm/60">
                      <span className="text-[9px] font-bold text-muted-gray italic">
                        Read Only Profile Vetting
                      </span>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
