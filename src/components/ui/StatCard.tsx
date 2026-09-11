
interface StatCardProps {
  value: string;
  label: string;
}

export default function StatCard({ value, label }: StatCardProps) {
  return (
    <div className="stat-card glass">
      <p className="stat-value" style={{ fontSize: "2.5rem", fontWeight: 700, color: "var(--brand-primary-600)", marginBottom: "0.25rem" }}>{value}</p>
      <p className="stat-label" style={{ color: "var(--gray-500)" }}>{label}</p>
    </div>
  );
}
