import type { PotholeStatus } from "@/features/potholes/AdminPotholeManagementType";
import { POTHOLE_STATUS_META } from "./AdminPotholeManagementLogic";

const PotholeStatusBadge = ({ status }: { status: PotholeStatus }) => (
  <span className={`pothole-status pothole-status--${status}`}>
    {POTHOLE_STATUS_META[status].label}
  </span>
);

export default PotholeStatusBadge;
