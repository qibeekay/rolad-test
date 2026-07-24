import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  staffProfiles,
  useAuthStore,
  type MockCardProfile,
} from "../../store/authStore";
import { toast } from "../../utils/toast";
import Button from "../../components/Button";
import { Eye, EyeOff, Lock, Mail, ArrowRight, ShieldCheck } from "lucide-react";

export default function Login() {
  const navigate = useNavigate();
  const loginSession = useAuthStore((state) => state.loginSession);
  const devLoginSession = useAuthStore((state) => state.devLoginSession);
  const [selectedStaff, setSelectedStaff] = useState<MockCardProfile | null>(
    null,
  );
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleCardClick = (staff: MockCardProfile) => {
    setSelectedStaff(staff);
    setPassword("");
    setShowPassword(false);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStaff) return;

    if (!password.trim()) {
      toast.error("Please enter your password");
      return;
    }

    setIsLoading(true);

    loginSession(selectedStaff.email, password)
      .then(() => {
        setIsLoading(false);
        toast.success(`Welcome back, ${selectedStaff.name}!`);
        navigate("/dashboard");
      })
      .catch((err: any) => {
        setIsLoading(false);
        const errMsg =
          err.messages?.[0] || err.message || "Invalid credentials";
        toast.error(errMsg);
      });
  };

  const handleDevLoginBypass = () => {
    if (!selectedStaff) return;
    setIsLoading(true);
    devLoginSession(selectedStaff.roleCode)
      .then(() => {
        setIsLoading(false);
        toast.success(`Bypassed authentication as ${selectedStaff.name}`);
        navigate("/dashboard");
      })
      .catch((err: any) => {
        setIsLoading(false);
        const errMsg =
          err.messages?.[0] || err.message || "Dev login bypass failed";
        toast.error(errMsg);
      });
  };

  return (
    <div className="min-h-screen bg-bg-warm flex flex-col justify-between relative overflow-hidden select-none">
      {/* Top ambient glow/gradient decor */}
      <div className="absolute top-0 inset-x-0 h-[6px] bg-gradient-to-r from-brand-teal via-brand-lime to-brand-olive z-50" />
      <div className="absolute top-0 right-0 w-96 h-96 bg-brand-teal/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-brand-lime/5 rounded-full blur-3xl pointer-events-none" />

      {/* Main Container */}
      <div className="max-w-6xl w-full mx-auto px-6 py-12 md:py-20 flex-1 flex flex-col justify-center items-center">
        {/* Header Branding */}
        <div className="text-center mb-10 md:mb-14">
          <h1 className="font-serif text-brand-teal text-4xl md:text-5xl font-extrabold tracking-wide drop-shadow-sm">
            Rolad Ops
          </h1>
          <div className="flex items-center justify-center gap-1.5 mt-3">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-lime animate-pulse" />
            <span className="font-sans text-[10px] md:text-xs font-semibold uppercase text-brand-teal/80 tracking-[0.25em]">
              Staff Portal - Secure Access
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-brand-lime animate-pulse" />
          </div>
        </div>

        {/* 4x2 Grid of Staff Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 w-full max-w-5xl mb-12">
          {staffProfiles.map((staff) => (
            <div
              key={staff.id}
              onClick={() => handleCardClick(staff)}
              className="bg-white border border-border-warm rounded-lg p-4 cursor-pointer hover:shadow-md hover:border-brand-teal/30 hover:-translate-y-1 transition-all duration-300 group flex flex-col items-center"
            >
              {/* Greyscale avatar container */}
              <div className="w-full aspect-square rounded-md bg-neutral-100 overflow-hidden mb-4 relative border border-border-warm">
                <img
                  src={staff.photo}
                  alt={staff.name}
                  className="w-full h-full object-cover grayscale group-hover:grayscale-0 group-hover:scale-105 transition-all duration-500"
                />
                {/* Active overlay glow */}
                <div className="absolute inset-0 bg-brand-teal/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
              </div>

              {/* Name & Role */}
              <div className="w-full text-left">
                <h3 className="font-serif text-base font-bold text-charcoal leading-tight group-hover:text-brand-teal transition-colors">
                  {staff.name}
                </h3>
                <p className="font-sans text-xs text-muted-gray mt-1 font-medium">
                  {staff.role}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* External Access Request Button */}
        <button className="flex items-center gap-2 border border-brand-teal text-brand-teal hover:text-white hover:bg-brand-teal px-6 py-2.5 rounded font-sans text-xs font-semibold tracking-wider uppercase transition-all duration-300 cursor-pointer active:scale-98">
          <span>External Access Request</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Onboarding Signin Modal */}
      {selectedStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white/95 border border-border-warm rounded-2xl p-8 max-w-md w-full shadow-2xl relative overflow-hidden animate-scale-up">
            {/* Design accents */}
            <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-brand-teal to-brand-lime" />

            {/* Close Button */}
            <button
              onClick={() => setSelectedStaff(null)}
              className="absolute top-4 right-4 text-muted-gray hover:text-charcoal cursor-pointer p-1 rounded-full hover:bg-neutral-100 transition-colors"
            >
              ✕
            </button>

            {/* Modal Content */}
            <div className="flex flex-col items-center text-center">
              {/* Staff Avatar preview */}
              <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-brand-teal shadow-md mb-4 bg-neutral-100">
                <img
                  src={selectedStaff.photo}
                  alt={selectedStaff.name}
                  className="w-full h-full object-cover grayscale"
                />
              </div>

              <h3 className="font-serif text-xl font-bold text-charcoal leading-none mb-1">
                {selectedStaff.name}
              </h3>
              <p className="font-sans text-xs font-semibold text-brand-teal uppercase tracking-wider mb-6">
                {selectedStaff.role}
              </p>

              {/* Login Form */}
              <form
                onSubmit={handleLogin}
                className="w-full space-y-4 text-left"
              >
                {/* Email (Disabled Display) */}
                <div>
                  <label className="text-[10px] uppercase font-bold text-muted-gray tracking-wider block mb-1">
                    Email Address
                  </label>
                  <div className="relative flex items-center">
                    <Mail className="absolute left-3 w-4 h-4 text-muted-gray" />
                    <input
                      type="email"
                      value={selectedStaff.email}
                      disabled
                      className="w-full pl-10 pr-4 py-2 bg-neutral-50 border border-border-warm rounded text-sm text-charcoal font-medium outline-none cursor-not-allowed select-all"
                    />
                  </div>
                </div>

                {/* Password Input */}
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-[10px] uppercase font-bold text-muted-gray tracking-wider">
                      Verify Security Password
                    </label>
                    <span className="text-[9px] text-brand-olive font-bold tracking-wide">
                      Any password works
                    </span>
                  </div>
                  <div className="relative flex items-center">
                    <Lock className="absolute left-3 w-4 h-4 text-muted-gray" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      autoFocus
                      className="w-full pl-10 pr-10 py-2 border border-border-warm focus:border-brand-teal focus:ring-1 focus:ring-brand-teal/15 rounded text-sm text-charcoal outline-none transition-all font-medium"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 p-0.5 text-muted-gray hover:text-charcoal cursor-pointer focus:outline-none"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Info alert banner */}
                <div className="p-3 bg-brand-teal/5 border border-brand-teal/10 rounded flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-brand-teal mt-0.5 shrink-0" />
                  <p className="text-[10px] leading-normal text-brand-teal font-medium">
                    This portal secures executive dashboards by role. Sign in to
                    view client lists, payments, and approvals tailored to your
                    scope.
                  </p>
                </div>

                {/* Actions */}
                <div className="pt-2 flex flex-col gap-2">
                  <div className="flex gap-3">
                    <Button
                      variant="secondary"
                      type="button"
                      onClick={() => setSelectedStaff(null)}
                      className="flex-1 text-xs py-2 bg-neutral-100 hover:bg-neutral-200 border-none rounded text-charcoal"
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="primary"
                      type="submit"
                      isLoading={isLoading}
                      className="flex-1 text-xs py-2 bg-brand-teal hover:bg-brand-teal/95 text-white rounded font-bold"
                    >
                      Authorize Session
                    </Button>
                  </div>
                  {/* {import.meta.env.VITE_DEV_LOGIN !== "false" && (
                    <Button
                      variant="secondary"
                      type="button"
                      onClick={handleDevLoginBypass}
                      isLoading={isLoading}
                      className="w-full text-xs py-1.5 bg-brand-lime/10 hover:bg-brand-lime/20 border border-brand-lime/30 text-brand-teal font-bold rounded"
                    >
                      Bypass Password (Dev Login)
                    </Button>
                  )} */}
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Footer Section */}
      <footer className="w-full px-6 py-6 md:py-8 border-t border-border-warm flex flex-col sm:flex-row justify-between items-center text-[10px] md:text-xs text-muted-gray font-medium gap-3 bg-white z-10 shrink-0">
        <div className="flex items-center gap-6">
          <a href="#" className="hover:text-brand-teal transition-colors">
            Privacy Policy
          </a>
          <a href="#" className="hover:text-brand-teal transition-colors">
            Help Center
          </a>
          <a
            href="#"
            className="hover:text-brand-teal transition-colors flex items-center gap-1"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-brand-olive animate-pulse" />
            System Status: Nominal
          </a>
        </div>
        <div>
          <span>© 2024 Rolad Ops. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}
