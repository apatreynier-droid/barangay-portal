import type { ReactNode } from "react";

type PrintSectionProps = {
  /** False leaves this part out of the printed report; the screen is unchanged. */
  isPrinted: boolean;
  children: ReactNode;
};

/** Marks one choosable part of the report (styles in AdminReports.css). */
const PrintSection = ({ isPrinted, children }: PrintSectionProps) => (
  <div
    className={`reports-print-section${isPrinted ? "" : " is-print-excluded"}`}
  >
    {children}
  </div>
);

export default PrintSection;
