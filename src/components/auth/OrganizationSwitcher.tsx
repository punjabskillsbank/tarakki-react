import { useState, type ChangeEvent } from "react";
import { Building2 } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { getActiveOrganizations, ROLE_LABELS } from "../../config/roles";

export function OrganizationSwitcher() {
  const { organizations, activeOrganization, switchOrganization } = useAuth();
  const [isSwitching, setIsSwitching] = useState(false);

  const activeOrganizations = getActiveOrganizations(organizations);

  if (activeOrganizations.length === 0) {
    return null;
  }

  const handleChange = async (event: ChangeEvent<HTMLSelectElement>) => {
    const nextOrgId = event.target.value;
    if (!nextOrgId || nextOrgId === activeOrganization?.organizationId) {
      return;
    }

    setIsSwitching(true);
    try {
      const switched = await switchOrganization(nextOrgId);
      if (!switched) {
        toast.error("You do not have active access to that organization.");
      }
    } finally {
      setIsSwitching(false);
    }
  };

  return (
    <div className="inline-flex items-center gap-2 rounded-lg border border-[#e7ebf2] bg-[#f8fafc] px-2.5 py-1.5">
      <Building2 className="size-4 shrink-0 text-[#0f7bf2]" aria-hidden="true" />
      <label htmlFor="organization-switcher" className="sr-only">
        Active organization
      </label>
      <select
        id="organization-switcher"
        aria-label="Active organization"
        value={activeOrganization?.organizationId ?? ""}
        onChange={handleChange}
        disabled={isSwitching}
        className="bg-transparent text-[13px] font-medium text-[#111827] focus:outline-none disabled:opacity-60"
      >
        {!activeOrganization && (
          <option value="" disabled>
            Select organization
          </option>
        )}
        {activeOrganizations.map((org) => (
          <option key={org.organizationId} value={org.organizationId}>
            {org.organizationName || org.organizationId}
            {org.role ? ` (${ROLE_LABELS[org.role]})` : ""}
          </option>
        ))}
      </select>
    </div>
  );
}
