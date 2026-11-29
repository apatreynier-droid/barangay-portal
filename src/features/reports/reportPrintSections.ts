/** What can be chosen in the Reports "Print Report" dialog, in printed order. */
export const REPORT_PRINT_GROUPS = [
  {
    title: "Overview",
    sections: [{ key: "summary", label: "Summary figures" }],
  },
  {
    title: "Document requests",
    sections: [
      { key: "volume", label: "Request volume" },
      { key: "documentTypes", label: "Requests by document type" },
      { key: "completedRejected", label: "Completed vs rejected" },
      { key: "status", label: "Request status breakdown" },
      { key: "processingTime", label: "Processing time" },
      { key: "completion", label: "Request completion" },
    ],
  },
  {
    title: "Residents",
    sections: [
      { key: "residentsByPurok", label: "Residents by Purok" },
      { key: "registrations", label: "Resident registrations" },
      { key: "purokComparison", label: "Purok comparison" },
    ],
  },
  {
    title: "Potholes",
    sections: [{ key: "potholes", label: "Pothole reports" }],
  },
  {
    title: "Page ending",
    sections: [{ key: "signatures", label: "Signature lines" }],
  },
] as const;

export type ReportPrintSection =
  (typeof REPORT_PRINT_GROUPS)[number]["sections"][number]["key"];

export const ALL_REPORT_PRINT_SECTIONS: ReportPrintSection[] =
  REPORT_PRINT_GROUPS.flatMap((group) =>
    group.sections.map((section) => section.key),
  );
