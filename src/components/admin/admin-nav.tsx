"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Chat,
  Clock,
  Filter,
  Home,
  Laptop,
  Layers,
  Package,
  Printer,
  Shield,
  Star,
  Truck,
  User,
  Wallet,
  Wrench,
  ImageIcon,
} from "@/components/ui/icons";

const items = [
  { href: "/admin", label: "Tableau de bord", icon: Home },
  { href: "/admin/processing", label: "Traitement", icon: Clock },
  { href: "/admin/orders", label: "Commandes", icon: Package },
  { href: "/admin/production", label: "Production", icon: Printer },
  { href: "/admin/payments", label: "Paiements", icon: Wallet },
  { href: "/admin/catalog", label: "Catalogue", icon: Laptop },
  { href: "/admin/designs", label: "Designs", icon: Layers },
  { href: "/admin/import", label: "Importer designs", icon: ImageIcon },
  { href: "/admin/materials", label: "Matières", icon: ImageIcon },
  { href: "/admin/shipping", label: "Livraison", icon: Truck },
  { href: "/admin/customers", label: "Clients", icon: User },
  { href: "/admin/requests", label: "Demandes", icon: Chat },
  { href: "/admin/reviews", label: "Avis", icon: Star },
  { href: "/admin/reports", label: "Rapports", icon: Filter },
  { href: "/admin/settings", label: "Paramètres", icon: Wrench, restricted: true },
  { href: "/admin/audit", label: "Historique", icon: Shield, restricted: true },
];

export function AdminNav({ role, mobile = false }: { role: string; mobile?: boolean }) {
  const pathname = usePathname();
  const visible = items.filter((i) => !i.restricted || role === "owner" || role === "admin");

  if (mobile) {
    return (
      <nav aria-label="Admin" className="no-scrollbar mt-2 flex gap-1 overflow-x-auto pb-1">
        {visible.map((item) => {
          const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[11.5px] font-medium ${
                active ? "bg-ink text-white" : "bg-white/70 text-ink-3"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav aria-label="Admin" className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2">
      {visible.map((item) => {
        const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-[12.5px] font-medium transition-colors ${
              active ? "bg-lime text-ink" : "text-white/60 hover:bg-white/8 hover:text-white"
            }`}
          >
            <Icon size={15} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
