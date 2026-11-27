import { CircleCheck, CircleHelp, Hourglass, TriangleAlert } from "lucide-react";
import { Status } from "../services/registry";

/** Icon for each badge kind. Status is always icon + word + colour, never colour alone. */
export const statusIcons = {
  genuine: CircleCheck,
  revoked: TriangleAlert,
  unknown: CircleHelp,
  pending: Hourglass,
};

/** Badge for a release's contract status (Number() because ethers returns a BigInt). */
export function kindForRelease(status) {
  switch (Number(status)) {
    case Status.Approved:
      return { kind: "genuine", label: "Approved" };
    case Status.Revoked:
      return { kind: "revoked", label: "Revoked" };
    case Status.Proposed:
      return { kind: "pending", label: "Proposed" };
    default:
      return { kind: "unknown", label: "Not registered" };
  }
}

/** Badge for a Check page verdict ("GENUINE" | "REVOKED" | "UNKNOWN"). */
export function kindForVerdict(verdict) {
  return verdict === "GENUINE" ? "genuine" : verdict === "REVOKED" ? "revoked" : "unknown";
}
