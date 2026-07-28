import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import { useMockStore } from "../../store/mockStore";
import Skeleton from "../../components/Skeleton";
import Button from "../../components/Button";
import Select from "../../components/Select";
import { toast } from "../../utils/toast";
import {
  useProjects,
  useSubmitApprovalMutation,
} from "../../shared/hooks/useLiveQueries";
import { Compass, MapPin, ClipboardList, Send, ArrowRight } from "lucide-react";
import { formatLabel } from "../../utils/formatters";

export default function Projects() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const role = user?.role || "MD / CEO";
  const {
    projects,
    approvals,
    clients,
    submitApprovalRequest,
    actionApprovalRequest,
    updateProjectMilestone,
    logActivity,
  } = useMockStore();

  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const submitApprovalMutation = useSubmitApprovalMutation();
  const { data: projectsApiData, isLoading: isProjectsLoading } = useProjects();

  const rawProjectsList = Array.isArray(projectsApiData)
    ? projectsApiData
    : projectsApiData?.data || [];
  const activeProjects = rawProjectsList.map((p: any) => ({
    id: p.id,
    clientId: p.clientId,
    clientCode: p.clientCode,
    clientName: p.clientName,
    landName: p.location
      ? `${p.location}${p.plot ? ` — ${p.plot}` : ""}`
      : p.landName || p.plot || "Land Development Plot",
    estateLabel: p.clientName
      ? `Client: ${p.clientName} (${p.clientCode || "CLIENT"})`
      : p.location || p.estateLabel,
    coordinates: p.plot || p.coordinates,
    architectural: p.architectural || "pending",
    structural: p.structural || "pending",
    civil: p.civil || "pending",
    latestUpdateNote: p.latestUpdateNote,
    latestUpdateAt: p.latestUpdateAt,
    isComplete: p.isComplete,
  }));

  useEffect(() => {
    if (activeProjects.length > 0) {
      const exists = activeProjects.some((p: any) => p.id === selectedProject);
      if (!selectedProject || !exists) {
        setSelectedProject(activeProjects[0].id);
      }
    }
  }, [activeProjects, selectedProject]);

  const [editingMilestone, setEditingMilestone] = useState<
    "architectural" | "structural" | "civil" | null
  >(null);
  const [milestoneStatus, setMilestoneStatus] = useState<
    "completed" | "in_progress" | "pending"
  >("pending");

  const [showLandUpdateModal, setShowLandUpdateModal] = useState(false);
  const [showActionRequestModal, setShowActionRequestModal] = useState(false);
  const [showSubscribersModal, setShowSubscribersModal] = useState(false);

  const [reqTitle, setReqTitle] = useState("");
  const [reqType, setReqType] = useState("Payment Confirmation Request");
  const [reqDetails, setReqDetails] = useState("");
  const [reqCost, setReqCost] = useState("");
  const [targetClientCode, setTargetClientCode] = useState("GENERAL");

  // MD / CEO validation actions
  const handleApprove = (id: string, title: string) => {
    actionApprovalRequest(id, "Approved", user?.name || role);
    toast.success(`Approved request: "${title}"`);
    logActivity(`Approved request: "${title}"`, user?.name || role);
  };

  const handleReject = (id: string, title: string) => {
    actionApprovalRequest(id, "Rejected", user?.name || role);
    toast.info(`Rejected request: "${title}"`);
    logActivity(`Rejected request: "${title}"`, user?.name || role);
  };

  // Determine permissions
  const isProjectManager = role === "Project Manager";
  const isFullAccess =
    role === "MD / CEO" || role === "Administrator" || isProjectManager;
  const isReadOnly = !isFullAccess;

  const handleMilestoneUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !editingMilestone) return;

    updateProjectMilestone(selectedProject, editingMilestone, milestoneStatus);

    const projName =
      activeProjects.find((p: any) => p.id === selectedProject)?.landName ||
      "Project";
    toast.success(
      `Milestone "${editingMilestone}" updated to "${milestoneStatus}"`,
    );
    logActivity(
      `Updated milestone "${editingMilestone}" for land "${projName}" to "${milestoneStatus}"`,
      user?.name || role,
    );

    setEditingMilestone(null);
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12 select-none">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="font-serif text-3xl font-extrabold text-brand-teal tracking-wide">
            Projects Console
          </h1>
          <p className="text-muted-gray text-sm mt-1">
            Real-time land development logs and construction milestone tracking.
          </p>
        </div>
      </div>
      {/* Projects list */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        <div className="bg-white border border-border-warm rounded-lg p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-border-warm/60">
            <ClipboardList className="w-5 h-5 text-brand-teal" />
            <h2 className="font-serif text-lg font-bold text-brand-teal">
              Active Land Developments
            </h2>
          </div>

          <div className="space-y-4">
            {isProjectsLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="p-4 border border-border-warm rounded-lg space-y-3"
                >
                  <Skeleton className="h-5 w-1/2" />
                  <Skeleton className="h-4 w-1/3" />
                  <div className="grid grid-cols-3 gap-3 pt-2">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                </div>
              ))
            ) : activeProjects.length === 0 ? (
              <p className="text-xs text-muted-gray italic text-center py-8">
                No land development projects found.
              </p>
            ) : (
              activeProjects.map((project: any) => (
                <div
                  key={project.id}
                  onClick={() => setSelectedProject(project.id)}
                  className={`p-4 border rounded-lg cursor-pointer transition-all ${
                    selectedProject === project.id
                      ? "border-brand-teal bg-brand-teal/5 shadow-sm"
                      : "border-border-warm hover:bg-neutral-50"
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-serif font-bold text-charcoal">
                        {project.landName}
                      </h3>
                      <p className="text-xs text-muted-gray mt-0.5">
                        {project.estateLabel}
                      </p>
                    </div>
                    <span className="flex items-center gap-1 text-[10px] text-brand-teal font-mono">
                      <MapPin className="w-3.5 h-3.5" />
                      {project.coordinates}
                    </span>
                  </div>

                  {/* Milestones brief */}
                  {role !== "Administrator" ? (
                    <div className="grid grid-cols-3 gap-3 mt-4 text-[10px] uppercase font-bold text-center">
                      <div className="p-2 bg-white rounded border border-border-warm/60">
                        <p className="text-muted-gray text-[8px] tracking-wide mb-1">
                          Architectural
                        </p>
                        <span
                          className={`px-1.5 py-0.5 rounded ${
                            project.architectural === "completed"
                              ? "text-brand-olive bg-brand-olive/10"
                              : project.architectural === "in_progress"
                                ? "text-status-due-soon bg-status-due-soon/10"
                                : "text-muted-gray bg-neutral-100"
                          }`}
                        >
                          {formatLabel(project.architectural)}
                        </span>
                      </div>

                      <div className="p-2 bg-white rounded border border-border-warm/60">
                        <p className="text-muted-gray text-[8px] tracking-wide mb-1">
                          Structural
                        </p>
                        <span
                          className={`px-1.5 py-0.5 rounded ${
                            project.structural === "completed"
                              ? "text-brand-olive bg-brand-olive/10"
                              : project.structural === "in_progress"
                                ? "text-status-due-soon bg-status-due-soon/10"
                                : "text-muted-gray bg-neutral-100"
                          }`}
                        >
                          {formatLabel(project.structural)}
                        </span>
                      </div>

                      <div className="p-2 bg-white rounded border border-border-warm/60">
                        <p className="text-muted-gray text-[8px] tracking-wide mb-1">
                          Civil
                        </p>
                        <span
                          className={`px-1.5 py-0.5 rounded ${
                            project.civil === "completed"
                              ? "text-brand-olive bg-brand-olive/10"
                              : project.civil === "in_progress"
                                ? "text-status-due-soon bg-status-due-soon/10"
                                : "text-muted-gray bg-neutral-100"
                          }`}
                        >
                          {formatLabel(project.civil)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 text-[10px] uppercase font-bold bg-white p-2.5 rounded border border-border-warm/60 flex justify-between items-center">
                      <span className="text-muted-gray text-[8px] tracking-wide">
                        Civil Works Status:
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded font-extrabold ${
                          project.civil === "completed"
                            ? "text-brand-olive bg-brand-olive/10"
                            : project.civil === "in_progress"
                              ? "text-status-due-soon bg-status-due-soon/10"
                              : "text-muted-gray bg-neutral-100"
                        }`}
                      >
                        {formatLabel(project.civil)}
                      </span>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Development update form */}
        <div className="bg-white border border-border-warm rounded-lg p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 pb-2 border-b border-border-warm/60 mb-6">
              <Compass className="w-5 h-5 text-brand-teal" />
              <h2 className="font-serif text-lg font-bold text-brand-teal">
                {role === "Administrator"
                  ? "Allocation Request Center"
                  : "Operations Status Center"}
              </h2>
            </div>

            {selectedProject ? (
              (() => {
                const project = (activeProjects.find(
                  (p: any) => p.id === selectedProject,
                ) || activeProjects[0]) as any;
                if (!project) {
                  return (
                    <div className="text-center py-20 text-muted-gray text-xs font-semibold">
                      Select an active land development project to view
                      milestone controls.
                    </div>
                  );
                }
                return (
                  <div className="space-y-6">
                    <div>
                      <h3 className="font-serif font-bold text-charcoal text-base">
                        {project.landName}
                      </h3>
                      <p className="text-xs text-muted-gray mt-0.5 font-bold">
                        Site Location: {project.estateLabel} (
                        {project.coordinates})
                      </p>
                    </div>

                    <div className="space-y-4">
                      <h4 className="text-[10px] uppercase font-bold text-muted-gray tracking-wider">
                        Step Milestone Logs
                      </h4>

                      {[
                        {
                          key: "architectural",
                          label: "Architectural Layout Clearances",
                          current: project.architectural,
                        },
                        {
                          key: "structural",
                          label: "Structural Integrity Clearances",
                          current: project.structural,
                        },
                        {
                          key: "civil",
                          label: "Civil and Foundation Works",
                          current: project.civil,
                        },
                      ]
                        .filter(
                          (m) => role !== "Administrator" || m.key === "civil",
                        )
                        .map((m) => (
                          <div
                            key={m.key}
                            className="flex items-center justify-between p-3 border border-border-warm/80 rounded-lg bg-neutral-50/20 text-xs font-semibold"
                          >
                            <div>
                              <p className="font-bold text-charcoal">
                                {m.label}
                              </p>
                              <p className="text-[9px] text-muted-gray mt-0.5">
                                Current Status:{" "}
                                <span className="font-semibold text-brand-teal">
                                  {m.current.toUpperCase()}
                                </span>
                              </p>
                            </div>
                            <span className="text-[10px] font-bold text-muted-gray italic">
                              View Only
                            </span>
                          </div>
                        ))}
                    </div>

                    {/* Action update & request suite buttons */}
                    <div className="flex flex-wrap gap-2.5 pt-4 border-t border-border-warm/60 mt-6">
                      <Button
                        variant="secondary"
                        onClick={() => setShowSubscribersModal(true)}
                        className="bg-neutral-100 hover:bg-neutral-200 border-none font-bold text-xs py-2 px-3 rounded-lg flex items-center gap-1 text-charcoal"
                      >
                        View Subscribed Clients
                      </Button>

                      {role === "Project Manager" && (
                        <Button
                          variant="primary"
                          onClick={() => {
                            setEditingMilestone("architectural");
                            setMilestoneStatus("pending");
                            setShowLandUpdateModal(true);
                          }}
                          className="bg-brand-teal text-white hover:bg-brand-teal/95 font-bold text-xs py-2 px-3 rounded-lg flex items-center gap-1.5 shadow-sm"
                        >
                          Log Milestone Update
                        </Button>
                      )}

                      {role !== "MD / CEO" && (
                        <Button
                          variant="secondary"
                          onClick={() => {
                            setReqType(
                              role === "Administrator"
                                ? "Vehicle Fuel Request"
                                : "Payment Confirmation Request",
                            );
                            const currentProj = activeProjects.find(
                              (p: any) => p.id === selectedProject,
                            );
                            const activeSubscribers = clients.filter((c: any) =>
                              c.lands?.some(
                                (l: any) => l.name === currentProj?.landName,
                              ),
                            );
                            setTargetClientCode(
                              activeSubscribers[0]?.code || "GENERAL",
                            );
                            setShowActionRequestModal(true);
                          }}
                          className="bg-neutral-100 hover:bg-neutral-200 border-none font-bold text-xs py-2 px-3 rounded-lg flex items-center gap-1.5 text-charcoal"
                        >
                          Request Management Action
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="text-center py-20 text-muted-gray text-xs font-semibold">
                Select an active land development project to view milestone
                controls.
              </div>
            )}
          </div>

          {selectedProject && role === "Project Manager" && (
            <div className="pt-6 border-t border-border-warm/60 text-right mt-6">
              <span className="text-[10px] font-bold text-brand-olive bg-brand-olive/10 px-2 py-1 rounded">
                OPERATIONAL WRITE PERMIT GRANTED
              </span>
            </div>
          )}
        </div>
      </div>
      {/* Pop-up Overlay: Log land update */}
      {showLandUpdateModal && selectedProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/60 backdrop-blur-sm p-4">
          <div className="bg-white border border-border-warm rounded-2xl p-6 max-w-md w-full shadow-2xl relative text-xs font-semibold">
            <button
              onClick={() => setShowLandUpdateModal(false)}
              className="absolute top-4 right-4 text-muted-gray hover:text-charcoal cursor-pointer p-1 rounded-full hover:bg-neutral-100"
            >
              ✕
            </button>
            <h3 className="font-serif text-lg font-bold text-brand-teal mb-4 uppercase tracking-wider">
              Log Land Update
            </h3>
            <form onSubmit={handleMilestoneUpdate} className="space-y-4">
              <div>
                <label className="text-[10px] uppercase font-bold text-muted-gray tracking-wider block mb-1">
                  Select Milestone Key
                </label>
                <Select
                  options={[
                    ...(role !== "Administrator"
                      ? [
                          {
                            value: "architectural",
                            label: "Architectural Layout Clearances",
                          },
                          {
                            value: "structural",
                            label: "Structural Integrity Clearances",
                          },
                        ]
                      : []),
                    { value: "civil", label: "Civil and Foundation Works" },
                  ]}
                  value={editingMilestone || "civil"}
                  onChange={(val) => setEditingMilestone(val as any)}
                  className="w-full"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-muted-gray tracking-wider block mb-1">
                  Status Level
                </label>
                <Select
                  options={[
                    { value: "pending", label: "Pending" },
                    { value: "in_progress", label: "In Progress" },
                    { value: "completed", label: "Completed" },
                  ]}
                  value={milestoneStatus}
                  onChange={(val) => setMilestoneStatus(val as any)}
                  className="w-full"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button
                  variant="secondary"
                  onClick={() => setShowLandUpdateModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  type="submit"
                  onClick={() => setShowLandUpdateModal(false)}
                  className="bg-brand-teal text-white"
                >
                  Confirm Log
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}{" "}
      {/* Pop-up Overlay: Operations Status Center / Allocation Request Center */}
      {showActionRequestModal &&
        selectedProject &&
        (() => {
          const currentProj = (activeProjects.find(
            (p: any) => p.id === selectedProject,
          ) || activeProjects[0]) as any;
          if (!currentProj) return null;
          const activeSubscribers = clients.filter((c: any) =>
            c.lands?.some((l: any) => l.name === currentProj.landName),
          );
          const projectApprovals = approvals.filter(
            (app: any) =>
              app.clientCode &&
              activeSubscribers.some((sub: any) => sub.code === app.clientCode),
          );

          // targetClientCode state is lifted to the parent component level

          const handleActionRequestSubmit = (e: React.FormEvent) => {
            e.preventDefault();
            if (!reqTitle.trim() || !reqDetails.trim()) {
              toast.error("Please fill out Title and Details.");
              return;
            }
            const approvalTitle = `${reqType}: ${reqTitle}`;

            const isUuid = (id?: string) =>
              Boolean(
                id &&
                /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(
                  id,
                ),
              );
            const matchedClient = clients.find(
              (c: any) =>
                c.code === targetClientCode || c.id === targetClientCode,
            );
            const targetUuid =
              matchedClient?.id ||
              (isUuid(targetClientCode) ? targetClientCode : undefined);

            submitApprovalMutation.mutate(
              {
                requestType: reqType.toLowerCase().replace(/\s+/g, "_"),
                title: approvalTitle,
                description: reqDetails,
                ...(targetUuid ? { relatedClientId: targetUuid } : {}),
                payload: {
                  clientCode: targetClientCode,
                  cost: reqCost || "OPERATIONAL",
                  details: reqDetails,
                },
              },
              {
                onSuccess: () => {
                  submitApprovalRequest({
                    title: approvalTitle,
                    requestedBy: `${user?.name || "Project Officer"} (${role})`,
                    cost: reqCost || "OPERATIONAL",
                    details: reqDetails,
                    clientCode: targetClientCode,
                  });
                  toast.success(
                    "Validation action request submitted successfully!",
                  );
                  logActivity(
                    `Submitted approval request "${reqType}: ${reqTitle}" for client code ${targetClientCode}`,
                    user?.name || role,
                  );

                  // Reset and close modal
                  setReqTitle("");
                  setReqDetails("");
                  setReqCost("");
                  setShowActionRequestModal(false);
                },
                onError: (err: any) => {
                  toast.error(
                    err?.messages?.[0] ||
                      err?.message ||
                      "Failed to submit approval request.",
                  );
                },
              },
            );
          };

          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/60 backdrop-blur-sm p-4">
              <div className="bg-white border border-border-warm rounded-2xl p-6 max-w-2xl w-full shadow-2xl relative text-xs font-semibold flex flex-col md:flex-row gap-6 max-h-[90vh] overflow-y-auto">
                <button
                  onClick={() => setShowActionRequestModal(false)}
                  className="absolute top-4 right-4 text-muted-gray hover:text-charcoal cursor-pointer p-1 rounded-full hover:bg-neutral-100"
                >
                  ✕
                </button>

                {/* Left Side: Track requests */}
                <div className="flex-1 space-y-4">
                  <div className="flex items-center gap-1.5 pb-2 border-b border-border-warm">
                    <ClipboardList className="w-4 h-4 text-brand-teal" />
                    <h3 className="font-serif text-sm font-bold text-brand-teal uppercase tracking-wide">
                      {role === "Administrator"
                        ? "Allocation Request Log"
                        : "Operational Status Center"}
                    </h3>
                  </div>
                  <p className="text-[10px] text-muted-gray leading-normal">
                    {role === "Administrator"
                      ? "Track upcoming site allocations, materials dispatch logs, and logistics fuel requests."
                      : "Track active operations status requests for Accounts payment confirmations, Admin logistics dispatch, or MD approvals."}
                  </p>

                  <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                    {projectApprovals.length === 0 ? (
                      <p className="text-center italic py-10 text-muted-gray font-bold text-[10px]">
                        No active requests logged for this project.
                      </p>
                    ) : (
                      projectApprovals.map((app: any) => (
                        <div
                          key={app.id}
                          className="p-3 border border-border-warm rounded bg-neutral-50/40 space-y-1"
                        >
                          <div className="flex justify-between items-start">
                            <p className="font-bold text-charcoal">
                              {app.title}
                            </p>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[8px] font-extrabold uppercase ${
                                app.status === "Approved"
                                  ? "text-brand-olive bg-brand-olive/10"
                                  : app.status === "Pending"
                                    ? "text-brand-teal bg-brand-teal/10"
                                    : "text-status-late bg-status-late/10"
                              }`}
                            >
                              {app.status}
                            </span>
                          </div>
                          <p className="text-[10px] text-muted-gray leading-normal font-medium">
                            {app.details}
                          </p>
                          <div className="flex justify-between items-center text-[9px] text-muted-gray font-mono pt-1 border-t border-border-warm/30 mt-1.5">
                            <span>Cost: {app.cost}</span>
                            <span>By: {app.requestedBy}</span>
                          </div>

                          {/* MD / CEO Approval Action Loop */}
                          {app.status === "Pending" && role === "MD / CEO" && (
                            <div className="flex gap-2 pt-1.5 mt-1 border-t border-border-warm/30 justify-end">
                              <button
                                onClick={() => handleApprove(app.id, app.title)}
                                className="px-2.5 py-1 bg-brand-olive text-white rounded font-bold text-[9px] hover:bg-brand-olive/90 cursor-pointer transition-colors"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleReject(app.id, app.title)}
                                className="px-2.5 py-1 bg-status-late text-white rounded font-bold text-[9px] hover:bg-status-late/90 cursor-pointer transition-colors"
                              >
                                Reject
                              </button>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Right Side: Log Request Form */}
                <div className="w-full md:w-72 space-y-4 border-t md:border-t-0 md:border-l border-border-warm pt-4 md:pt-0 md:pl-6">
                  <div className="flex items-center gap-1.5 pb-2 border-b border-border-warm">
                    <Send className="w-4 h-4 text-brand-teal" />
                    <h3 className="font-serif text-sm font-bold text-brand-teal uppercase tracking-wide">
                      Submit New Request
                    </h3>
                  </div>

                  <form
                    onSubmit={handleActionRequestSubmit}
                    className="space-y-3 text-left"
                  >
                    <div>
                      <label className="text-[9px] uppercase font-bold text-muted-gray block mb-0.5">
                        Target Subscriber Client
                      </label>
                      <Select
                        options={
                          activeSubscribers.length > 0
                            ? activeSubscribers.map((sub: any) => ({
                                value: sub.code,
                                label: `${sub.name} (${sub.code})`,
                              }))
                            : [
                                {
                                  value: "GENERAL",
                                  label: "General Land Request",
                                },
                              ]
                        }
                        value={targetClientCode}
                        onChange={setTargetClientCode}
                        className="w-full"
                      />
                    </div>

                    <div>
                      <label className="text-[9px] uppercase font-bold text-muted-gray block mb-0.5">
                        Destination Department / Type
                      </label>
                      <Select
                        options={
                          role === "Administrator"
                            ? [
                                {
                                  value: "Vehicle Fuel Request",
                                  label: "Vehicle Fuel & Logistics (Admin)",
                                },
                                {
                                  value: "Materials Dispatch",
                                  label: "Materials Dispatch logistics (Admin)",
                                },
                                {
                                  value: "Validation Request",
                                  label: "MD Validation Check (MD)",
                                },
                              ]
                            : role === "Accounts Lead"
                              ? [
                                  {
                                    value: "Payment Confirmation Request",
                                    label: "Payment Confirmation (Accounts)",
                                  },
                                ]
                              : [
                                  {
                                    value: "Payment Confirmation Request",
                                    label: "Payment Confirmation (Accounts)",
                                  },
                                  {
                                    value: "Logistics Request",
                                    label: "Logistics & Fuel Request (Admin)",
                                  },
                                  {
                                    value: "Operations Approval Request",
                                    label: "Operations Approval (MD)",
                                  },
                                ]
                        }
                        value={reqType}
                        onChange={setReqType}
                        className="w-full"
                      />
                    </div>

                    <div>
                      <label className="text-[9px] uppercase font-bold text-muted-gray block mb-0.5">
                        Request Title
                      </label>
                      <input
                        type="text"
                        required
                        value={reqTitle}
                        onChange={(e) => setReqTitle(e.target.value)}
                        placeholder="e.g. Confirm Downpayment"
                        className="w-full px-2.5 py-1.5 border border-border-warm rounded focus:border-brand-teal outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-[9px] uppercase font-bold text-muted-gray block mb-0.5">
                        Details
                      </label>
                      <textarea
                        required
                        rows={2}
                        value={reqDetails}
                        onChange={(e) => setReqDetails(e.target.value)}
                        placeholder="Provide description of requested logistics or clearance approvals..."
                        className="w-full p-2 border border-border-warm rounded focus:border-brand-teal outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-[9px] uppercase font-bold text-muted-gray block mb-0.5">
                        Cost/Allowance Estimate (₦/$)
                      </label>
                      <input
                        type="text"
                        value={reqCost}
                        onChange={(e) => setReqCost(e.target.value)}
                        placeholder="e.g. 150000"
                        className="w-full px-2.5 py-1.5 border border-border-warm rounded focus:border-brand-teal outline-none"
                      />
                    </div>

                    <Button
                      variant="primary"
                      type="submit"
                      isLoading={submitApprovalMutation.isPending}
                      className="w-full bg-brand-teal text-white py-1.5"
                    >
                      Submit Request
                    </Button>
                  </form>
                </div>
              </div>
            </div>
          );
        })()}
      {/* Pop-up Overlay: View Subscribed Clients */}
      {showSubscribersModal &&
        selectedProject &&
        (() => {
          const currentProj = (activeProjects.find(
            (p: any) => p.id === selectedProject,
          ) || activeProjects[0]) as any;
          if (!currentProj) return null;
          const matchedClients = clients.filter(
            (c: any) =>
              c.id === currentProj.clientId ||
              c.code === currentProj.clientCode ||
              c.fullName === currentProj.clientName ||
              c.lands?.some(
                (l: any) =>
                  l.name === currentProj.landName ||
                  (currentProj.estateLabel &&
                    currentProj.estateLabel.includes(l.name)),
              ),
          );

          const activeSubscribers =
            matchedClients.length > 0
              ? matchedClients
              : currentProj.clientName
                ? [
                    {
                      id: currentProj.clientId || currentProj.id,
                      name: currentProj.clientName,
                      code: currentProj.clientCode || "GENERAL",
                      journeyStage:
                        currentProj.civil === "completed"
                          ? "Upcoming Handover"
                          : "Awaiting Allocation",
                      phone: "+234 800 000 0000",
                      email: `${currentProj.clientName.toLowerCase().replace(/\s+/g, ".")}@example.com`,
                      plot: currentProj.coordinates,
                    },
                  ]
                : [];

          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/60 backdrop-blur-sm p-4">
              <div className="bg-white border border-border-warm rounded-2xl p-6 max-w-lg w-full shadow-2xl relative text-xs font-semibold">
                <button
                  onClick={() => setShowSubscribersModal(false)}
                  className="absolute top-4 right-4 text-muted-gray hover:text-charcoal cursor-pointer p-1 rounded-full hover:bg-neutral-100"
                >
                  ✕
                </button>
                <div className="flex items-center gap-2 pb-3 border-b border-border-warm mb-4">
                  <ClipboardList className="w-5 h-5 text-brand-teal" />
                  <h3 className="font-serif text-base font-bold text-brand-teal">
                    Clients Subscribed to Land
                  </h3>
                </div>
                <p className="text-[10px] text-muted-gray leading-normal mb-4">
                  Showing active accounts holding title or allocations for:{" "}
                  <strong className="text-charcoal">
                    {currentProj.landName}
                  </strong>
                </p>

                <div className="space-y-3 max-h-75 overflow-y-auto pr-1">
                  {activeSubscribers.length === 0 ? (
                    <p className="text-center italic py-8 text-muted-gray">
                      No active client subscriptions mapped to this land.
                    </p>
                  ) : (
                    activeSubscribers.map((c: any) => (
                      <div
                        key={c.id}
                        className="p-3.5 border border-border-warm rounded-lg bg-neutral-50/20 flex justify-between items-center group text-left"
                      >
                        <div className="space-y-1">
                          <p className="font-bold text-charcoal text-sm">
                            {c.name || c.fullName}
                          </p>
                          <p className="text-[10px] text-muted-gray">
                            Code: <span className="font-mono">{c.code}</span> •
                            Stage: {c.journeyStage}
                          </p>
                          <p className="text-[10px] text-muted-gray">
                            Location: {currentProj.estateLabel} •{" "}
                            {currentProj.coordinates}
                          </p>
                          {currentProj.latestUpdateNote && (
                            <p className="text-[10px] text-brand-teal font-medium">
                              Note: {currentProj.latestUpdateNote}
                            </p>
                          )}
                        </div>
                        <button
                          onClick={() => {
                            setShowSubscribersModal(false);
                            navigate(`/clients/${c.id}`);
                          }}
                          className="px-3 py-1.5 bg-brand-teal text-white rounded text-[10px] font-bold hover:bg-brand-teal/95 cursor-pointer flex items-center gap-1 transition-colors self-center shrink-0"
                        >
                          <span>Profile</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <div className="flex justify-end pt-4 border-t border-border-warm mt-4">
                  <Button
                    variant="secondary"
                    onClick={() => setShowSubscribersModal(false)}
                  >
                    Close View
                  </Button>
                </div>
              </div>
            </div>
          );
        })()}
    </div>
  );
}
