import { useState } from "react";
import { useNavigate } from "react-router";
import { motion } from "motion/react";
import { Users, Building2, ArrowRight, Clock, AlertCircle } from "lucide-react";
import { DecisionCard } from "../../../components/DecisionCard";
import { PageBackground } from "../../../components/PageBackground";
import { PageHeader } from "../../../components/PageHeader";
import config from "../../../config/indexConfig";
import { useOptionalAuth } from "../../../context/AuthContext";
import {
  getActiveOrganizations,
  resolvePostLoginRoute,
  ROLE_LABELS,
} from "../../../config/roles";

type DecisionType = "join" | "create" | null;

export function OrganizationDecision() {
  const navigate = useNavigate();
  const auth = useOptionalAuth();
  const [selectedOption, setSelectedOption] = useState<DecisionType>(null);

  const handleContinue = () => {
    if (selectedOption === "create") {
      navigate(config.routes.createOrganization);
    }
  };

  const handleSelectOrganization = async (organizationId: string) => {
    if (!auth) {
      return;
    }
    const switched = await auth.switchOrganization(organizationId);
    if (switched) {
      const target = auth.organizations.find(
        (org) => org.organizationId === organizationId
      );
      if (target) {
        navigate(resolvePostLoginRoute(auth.organizations, target));
      }
    }
  };

  const activeOrganizations = auth
    ? getActiveOrganizations(auth.organizations)
    : [];
  const pendingOrganizations = auth
    ? auth.organizations.filter((org) => org.status === "PENDING")
    : [];

  const storedFirstName =
    auth?.user?.firstName || localStorage.getItem("firstName") || "";

  return (
    <div
      className="min-h-screen w-full relative overflow-hidden flex items-center justify-center py-10"
      style={{
        fontFamily: "Inter, sans-serif",
        background:
          "linear-gradient(to bottom right, #F8F9FC 0%, #FFFFFF 50%, #F0F4FF 100%)",
      }}>
      <PageBackground />

      {/* Main Content */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-6xl mx-auto px-8">
        <PageHeader
          title={`Choose Your Path Forward, ${storedFirstName}`}
          subtitle="Select the option that best fits your needs to begin your journey with Tarakki"
        />

        {auth?.error && (
          <div
            role="alert"
            className="mx-auto mb-8 flex max-w-3xl items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="flex-1">
              <p className="font-semibold">Unable to load organizations</p>
              <p className="mt-1">{auth.error}</p>
            </div>
            <button
              type="button"
              onClick={() => void auth.refreshUserContext()}
              className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
            >
              Retry
            </button>
          </div>
        )}

        {activeOrganizations.length > 0 && (
          <div className="mx-auto mb-10 max-w-3xl rounded-2xl border border-[#e7ebf2] bg-white/90 p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900">
              Select an Organization
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Choose which organization workspace you would like to enter.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {activeOrganizations.map((org) => (
                <button
                  key={org.organizationId}
                  type="button"
                  onClick={() => void handleSelectOrganization(org.organizationId)}
                  className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-4 text-left transition hover:border-[#0073EA] hover:bg-[#F0F6FF]"
                >
                  <div>
                    <span className="block font-semibold text-gray-900">
                      {org.organizationName || org.organizationId}
                    </span>
                    {org.role && (
                      <span className="mt-1 inline-block rounded-full bg-[#E6F0FF] px-2.5 py-0.5 text-xs font-medium text-[#0073EA]">
                        {ROLE_LABELS[org.role]}
                      </span>
                    )}
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#0073EA]" />
                </button>
              ))}
            </div>
          </div>
        )}

        {pendingOrganizations.length > 0 && (
          <div className="mx-auto mb-10 flex max-w-3xl items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <Clock className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">Pending membership approval</p>
              <p className="mt-1">
                Your membership is awaiting approval for:{" "}
                {pendingOrganizations
                  .map((org) => org.organizationName || org.organizationId)
                  .join(", ")}
                .
              </p>
            </div>
          </div>
        )}

        {/* Option Cards */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="flex gap-10 mb-16 justify-center max-w-5xl mx-auto">
          <DecisionCard
            title="Join an Organization"
            description="Collaborate with your team instantly using an invite code or workspace link"
            icon={Users}
            isSelected={selectedOption === "join"}
            onClick={() => setSelectedOption("join")}
          />

          <DecisionCard
            title="Create an Organization"
            description="Build your workspace from scratch and invite your team to collaborate"
            icon={Building2}
            isSelected={selectedOption === "create"}
            onClick={() => setSelectedOption("create")}
          />
        </motion.div>

        {/* Continue Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="flex justify-center">
          <motion.button
            onClick={handleContinue}
            disabled={!selectedOption}
            whileHover={selectedOption ? { scale: 1.05 } : {}}
            whileTap={selectedOption ? { scale: 0.95 } : {}}
            className={`group relative px-16 py-5 rounded-2xl text-[17px] font-semibold transition-all duration-300 ${
              selectedOption
                ? "bg-[#0073EA] text-white cursor-pointer shadow-[0px_20px_40px_rgba(0,115,234,0.3)]"
                : "bg-[#E5E7EB] text-[#9CA3AF] cursor-not-allowed"
            }`}>
            <span className="relative z-10 flex items-center gap-2">
              Continue
              {selectedOption && (
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              )}
            </span>
          </motion.button>
        </motion.div>
      </motion.div>
    </div>
  );
}
