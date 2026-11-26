import { CheckCheck, FolderPlus, PackagePlus, ShieldX, UserMinus, UserPlus } from "lucide-react";

/** Label, icon and colours for each contract event (History page, activity lists). */
export const eventMeta = {
  ReleaseProposed: {
    label: "Release published",
    icon: PackagePlus,
    tone: "text-pending border-pending/30 bg-pending/10",
  },
  ReleaseApproved: {
    label: "Release approved",
    icon: CheckCheck,
    tone: "text-lime border-lime/30 bg-lime/10",
  },
  ReleaseRevoked: {
    label: "Release revoked",
    icon: ShieldX,
    tone: "text-revoked border-revoked/35 bg-revoked/10",
  },
  MaintainerAdded: {
    label: "Maintainer added",
    icon: UserPlus,
    tone: "text-fg border-line-strong bg-white/5",
  },
  MaintainerRemoved: {
    label: "Maintainer removed",
    icon: UserMinus,
    tone: "text-fg border-line-strong bg-white/5",
  },
  ProjectCreated: {
    label: "Project created",
    icon: FolderPlus,
    tone: "text-fg border-line-strong bg-white/5",
  },
};
