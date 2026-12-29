import React from "react";
import {
  FilePlus2,
  FolderOpen,
  HelpCircle,
  LayoutGrid,
  Settings,
  Sparkles,
} from "lucide-react";
import { cn } from "@/utils/cn";

export type NavDestination =
  | "workspace"
  | "new"
  | "projects"
  | "presets"
  | "settings"
  | "help";

interface SidebarNavProps {
  activeModal: NavDestination;
  onSelect: (dest: NavDestination) => void;
}

const NAV_ITEMS: { id: NavDestination; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "workspace", label: "Workspace", icon: LayoutGrid },
  { id: "new", label: "New Project", icon: FilePlus2 },
  { id: "projects", label: "Recent Projects", icon: FolderOpen },
  { id: "presets", label: "Presets", icon: Sparkles },
  { id: "settings", label: "Settings", icon: Settings },
  { id: "help", label: "Help", icon: HelpCircle },
];

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activeModal,
  onSelect,
}) => {
  return (
    <nav
      aria-label="Primary navigation"
      className="flex md:flex-col items-center justify-around md:justify-start gap-1 border-t md:border-t-0 md:border-r border-[#232730] bg-[#121418] px-2 py-1.5 md:py-3 md:w-14 shrink-0 order-last md:order-first"
    >
      <div className="hidden md:flex items-center justify-center h-9 w-9 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400 font-mono text-xs font-bold mb-3 select-none">
        A#
      </div>
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeModal === item.id;
        return (
          <button
            key={item.id}
            type="button"
            title={item.label}
            aria-label={item.label}
            onClick={() => onSelect(item.id)}
            className={cn(
              "flex flex-col md:flex-row items-center justify-center h-10 w-10 rounded-lg transition-colors",
              active
                ? "bg-[#232730] text-amber-400"
                : "text-[#8b929e] hover:bg-[#1c1f26] hover:text-[#eceef2]"
            )}
          >
            <Icon className="h-4.5 w-4.5" />
          </button>
        );
      })}
    </nav>
  );
};
