import { requireAuthenticatedStaff } from '@/lib/auth/session';
import { listAuditLogs } from '@/lib/db/admin-repository';
import { formatDateTimeDisplay } from '@/lib/domain/format';

export default async function AdminAuditTrailPage() {
  const staff = await requireAuthenticatedStaff();
  const logs = await listAuditLogs(staff, 150);

  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-stone">
        <p className="eyebrow-label text-champagne-dark mb-1">SECURITY & COMPLIANCE LEDGER</p>
        <h1 className="font-editorial text-4xl sm:text-5xl text-charcoal">
          Immutable Audit Trail
        </h1>
        <p className="mt-1 text-xs text-body-muted">
          Chronological record of listing edits, publication approvals, enquiry submissions,
          mandate changes, deposit verifications, and data erasures.
        </p>
      </div>

      {logs.length === 0 ? (
        <div className="bg-offwhite border border-stone p-12 text-center text-xs text-muted">
          No audit events recorded yet.
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-label="System audit logs"
          className="astra-table-region bg-offwhite border border-stone"
        >
          <table className="astra-data-table stack-mobile text-left text-xs">
            <caption className="visually-hidden">Chronological security and operations audit log</caption>
            <thead className="bg-ivory-deep border-b border-stone text-[0.65rem] uppercase tracking-[0.14em] text-muted">
              <tr>
                <th scope="col" className="p-4">Timestamp</th>
                <th scope="col" className="p-4">Actor</th>
                <th scope="col" className="p-4">Action</th>
                <th scope="col" className="p-4">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone/70">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-ivory/40">
                  <td data-label="Timestamp" className="p-4 whitespace-nowrap text-muted">
                    {formatDateTimeDisplay(log.created_at)}
                  </td>
                  <td data-label="Actor" className="p-4">
                    <span className="font-medium text-charcoal">{log.actor_email}</span>
                    <span className="block text-[0.65rem] uppercase text-muted">
                      {log.actor_role}
                    </span>
                  </td>
                  <td data-label="Action" className="p-4 font-mono text-[0.7rem] text-champagne-dark">
                    {log.action}
                  </td>
                  <td data-label="Summary" className="p-4 text-charcoal">
                    {log.summary}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
