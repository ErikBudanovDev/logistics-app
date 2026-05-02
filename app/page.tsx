import Dashboard from "./components/Dashboard";

export const dynamic = "force-dynamic";

export default function HomePage() {
  return (
    <div className="space-y-4">
      <header className="pt-2">
        <p className="text-xs font-bold tracking-widest text-mint">SHOP DASHBOARD</p>
        <h1 className="font-display text-3xl font-bold mt-1">Today</h1>
      </header>
      <Dashboard />
    </div>
  );
}
