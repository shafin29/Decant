export default function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    enriched: 'bg-green-100 text-green-800',
    pending:  'bg-yellow-100 text-yellow-800',
    failed:   'bg-red-100 text-red-800',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${styles[status] ?? 'bg-gray-100 text-gray-700'}`}>
      {status}
    </span>
  );
}
