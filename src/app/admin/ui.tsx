export function AdminTitle({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-black tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-brand-900/60">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl bg-white p-5 shadow-card ring-1 ring-brand-900/5 ${className}`}>{children}</div>;
}

export function Btn({ children, variant = "primary", className = "", ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" }) {
  const v = variant === "primary" ? "bg-brand-600 text-white hover:bg-brand-700" : variant === "danger" ? "text-rose-600 hover:bg-rose-50" : "bg-brand-50 text-brand-800 hover:bg-brand-100";
  return (
    <button {...rest} className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${v} ${className}`}>
      {children}
    </button>
  );
}

export const inputCls = "h-9 rounded-lg border border-brand-100 bg-white px-2.5 text-sm outline-none focus:border-brand-400";
