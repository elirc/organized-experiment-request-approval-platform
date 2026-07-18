import { ROLE_LABELS } from "@/lib/config/request-types";
import { UserRole } from "@/lib/domain/types";

export function RolePill({ role }: { role: UserRole }) {
  return <span className="role-pill">{ROLE_LABELS[role]}</span>;
}

