import type { investigationStatuses } from "@/lib/models";

type CaseStatus = (typeof investigationStatuses)[number];

/* Consistent case status chip with dot accent, shared by the public register,
   the officer queue and the case detail audit trail. */

const chipClass: Record<CaseStatus, string> = {
  new: "status-chip status-new",
  verified: "status-chip status-verified",
  "notice drafted": "status-chip status-notice-drafted",
  approved: "status-chip status-approved",
  rejected: "status-chip status-rejected",
};

export default function StatusChip({ status }: { status: CaseStatus }) {
  return <span className={chipClass[status] ?? "status-chip status-new"}>{status}</span>;
}
