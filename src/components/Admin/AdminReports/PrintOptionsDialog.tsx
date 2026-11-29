import { useRef, useState } from "react";
import {
  ALL_REPORT_PRINT_SECTIONS,
  REPORT_PRINT_GROUPS,
  type ReportPrintSection,
} from "../../../Utils/Admin/reportPrintSections";
import useModalBehavior from "../AdminPotholeManagement/useModalBehavior";

type PrintOptionsDialogProps = {
  /** The sections ticked when the dialog opens (the last choice). */
  initialSections: ReportPrintSection[];
  /** Date range the report will cover, as chosen in the filter bar. */
  periodDescription: string;
  onCancel: () => void;
  onPrint: (sections: ReportPrintSection[]) => void;
};

/** Lets the user choose which parts of the report to print. */
const PrintOptionsDialog = ({
  initialSections,
  periodDescription,
  onCancel,
  onPrint,
}: PrintOptionsDialogProps) => {
  const dialogRef = useRef<HTMLElement>(null);
  const [selected, setSelected] = useState(() => new Set(initialSections));
  useModalBehavior(dialogRef, onCancel);

  /** Ticks or unticks several sections at once. */
  const setChecked = (keys: readonly ReportPrintSection[], checked: boolean) => {
    setSelected((current) => {
      const next = new Set(current);
      for (const key of keys) {
        if (checked) {
          next.add(key);
        } else {
          next.delete(key);
        }
      }
      return next;
    });
  };

  // Signature lines alone are not a report.
  const hasContent = [...selected].some((key) => key !== "signatures");

  return (
    <div
      className="reports-print-dialog-backdrop"
      role="presentation"
      onClick={onCancel}
    >
      <section
        ref={dialogRef}
        className="reports-print-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reports-print-dialog-title"
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
      >
        <header>
          <h2 id="reports-print-dialog-title">Choose what to print</h2>
          <p>{periodDescription}</p>
        </header>

        <div className="reports-print-dialog-shortcuts">
          <button
            type="button"
            onClick={() => setChecked(ALL_REPORT_PRINT_SECTIONS, true)}
          >
            Select all
          </button>
          <button
            type="button"
            onClick={() => setChecked(ALL_REPORT_PRINT_SECTIONS, false)}
          >
            Clear all
          </button>
        </div>

        <div className="reports-print-dialog-options">
          {REPORT_PRINT_GROUPS.map((group) => {
            const keys = group.sections.map((section) => section.key);
            const checkedCount = keys.filter((key) => selected.has(key)).length;

            return (
              <fieldset key={group.title}>
                <legend>
                  <label>
                    <input
                      type="checkbox"
                      checked={checkedCount === keys.length}
                      ref={(input) => {
                        if (input) {
                          input.indeterminate =
                            checkedCount > 0 && checkedCount < keys.length;
                        }
                      }}
                      onChange={(event) =>
                        setChecked(keys, event.target.checked)
                      }
                    />
                    {group.title}
                  </label>
                </legend>

                {group.sections.map((section) => (
                  <label key={section.key} className="reports-print-option">
                    <input
                      type="checkbox"
                      checked={selected.has(section.key)}
                      onChange={(event) =>
                        setChecked([section.key], event.target.checked)
                      }
                    />
                    {section.label}
                  </label>
                ))}
              </fieldset>
            );
          })}
        </div>

        <footer>
          <span role="status">
            {hasContent ? "" : "Select at least one report section."}
          </span>
          <button
            type="button"
            className="reports-print-dialog-cancel"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="reports-print-button"
            disabled={!hasContent}
            onClick={() =>
              onPrint(
                ALL_REPORT_PRINT_SECTIONS.filter((key) => selected.has(key)),
              )
            }
          >
            Print
          </button>
        </footer>
      </section>
    </div>
  );
};

export default PrintOptionsDialog;
