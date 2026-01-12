import { Link } from "react-router-dom";
import { Send, Upload, Calendar, Users } from "lucide-react";
import { cn } from "@/lib/utils";

interface QuickAction {
  icon: typeof Send;
  label: string;
  description: string;
  href: string;
  variant: "primary" | "accent" | "secondary" | "default";
}

const actions: QuickAction[] = [
  {
    icon: Send,
    label: "New Message",
    description: "Send to contacts",
    href: "/messages",
    variant: "accent",
  },
  {
    icon: Upload,
    label: "Import Contacts",
    description: "Upload CSV file",
    href: "/contacts",
    variant: "primary",
  },
  {
    icon: Calendar,
    label: "Schedule",
    description: "Plan messages",
    href: "/schedule",
    variant: "secondary",
  },
  {
    icon: Users,
    label: "Manage Tags",
    description: "Organize contacts",
    href: "/contacts",
    variant: "default",
  },
];

export function QuickActions() {
  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <h3 className="text-lg font-semibold text-foreground mb-4">Quick Actions</h3>
      <div className="grid grid-cols-2 gap-3">
        {actions.map((action) => (
          <Link
            key={action.label}
            to={action.href}
            className={cn(
              "flex flex-col items-center gap-2 p-4 rounded-lg text-center transition-all duration-200 hover:scale-105",
              action.variant === "accent" && "gradient-flame text-white shadow-glow",
              action.variant === "primary" && "gradient-primary text-primary-foreground",
              action.variant === "secondary" && "bg-secondary text-secondary-foreground hover:bg-secondary/80",
              action.variant === "default" && "bg-muted text-foreground hover:bg-muted/80"
            )}
          >
            <action.icon className="h-6 w-6" />
            <div>
              <p className="text-sm font-medium">{action.label}</p>
              <p
                className={cn(
                  "text-xs",
                  action.variant === "accent" || action.variant === "primary"
                    ? "text-white/70"
                    : "text-muted-foreground"
                )}
              >
                {action.description}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
