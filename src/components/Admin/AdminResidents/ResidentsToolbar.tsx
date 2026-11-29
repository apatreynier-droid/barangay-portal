import { ArrowDownAZ, ArrowUpDown, ArrowUpZA } from "lucide-react";
import { getUniquePuroks } from "../../../Utils/Admin/AdminResidentsLogic";
import type { ResidentsSortOrder } from "../../../Utils/Admin/AdminResidentsLogic";
import type { AdminResident } from "../../../Types/Admin/AdminResidentsType";

const SORT_BUTTON_META = {
  default: { label: "Sort by name", Icon: ArrowUpDown },
  "name-asc": { label: "Name: A–Z", Icon: ArrowDownAZ },
  "name-desc": { label: "Name: Z–A", Icon: ArrowUpZA },
};

type ResidentsToolbarProps = {
  residents: AdminResident[];
  search: string;
  purok: string;
  status: string;
  sortOrder: ResidentsSortOrder;
  onSortToggle: () => void;
  resultCount: number;
  totalCount: number;
  onSearchChange: (value: string) => void;
  onPurokChange: (purok: string) => void;
  onStatusChange: (status: string) => void;
};

const ResidentsToolbar = ({
  residents,
  search,
  purok,
  status,
  sortOrder,
  onSortToggle,
  resultCount,
  totalCount,
  onSearchChange,
  onPurokChange,
  onStatusChange,
}: ResidentsToolbarProps) => {
  const purokOptions = getUniquePuroks(residents);
  const { label: sortLabel, Icon: SortIcon } = SORT_BUTTON_META[sortOrder];

  return (
    <div className="residents-toolbar">
      <input
        type="search"
        className="residents-search"
        placeholder="Search by name or resident ID..."
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        aria-label="Search residents"
      />

      <select
        className="residents-select"
        value={purok}
        onChange={(event) => onPurokChange(event.target.value)}
        aria-label="Filter by purok"
      >
        <option value="all">All</option>
        {purokOptions.map((purokOption) => (
          <option key={purokOption} value={purokOption}>
            {purokOption}
          </option>
        ))}
      </select>

      <select
        className="residents-select"
        value={status}
        onChange={(event) => onStatusChange(event.target.value)}
        aria-label="Filter by status"
      >
        <option value="all">All</option>
        <option value="active">Active</option>
        <option value="inactive">Inactive</option>
        <option value="suspended">Suspended</option>
      </select>

      <button
        type="button"
        className={`residents-sort-button${
          sortOrder === "default" ? "" : " is-active"
        }`}
        onClick={onSortToggle}
      >
        <SortIcon size={15} aria-hidden="true" />
        {sortLabel}
      </button>

      <span className="residents-count">
        {resultCount} of {totalCount} residents
      </span>
    </div>
  );
};

export default ResidentsToolbar;
