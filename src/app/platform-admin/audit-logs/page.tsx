'use client';

/**
 * @file page.tsx
 * @description Immutable Platform Audit Log Viewer.
 * Displays forensic administrative actions taken across all tenants and founder accounts.
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldAlert,
  Search,
  Filter,
  RefreshCw,
  Clock,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  Code,
} from 'lucide-react';
import { founderFetch } from '@/features/platform-admin/api/founderClient';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function PlatformAdminAuditLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(25);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedJson, setSelectedJson] = useState<any | null>(null);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await founderFetch<{
        items?: any[];
        logs?: any[];
        total: number;
        page: number;
        limit: number;
      }>(
        '/founder/management/audit-logs',
        {
          params: { page, limit },
        }
      );
      setLogs(data.logs || data.items || []);
      setTotal(data.total || 0);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch platform audit logs');
    } finally {
      setLoading(false);
    }
  }, [page, limit]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const totalPages = Math.ceil(total / limit) || 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Immutable Platform Audit Ledger</h1>
          <p className="text-xs text-slate-400 mt-1">
            Forensic compliance log of every administrative override, configuration change, and platform authentication.
          </p>
        </div>

        <Button
          onClick={() => fetchLogs()}
          variant="outline"
          size="sm"
          className="border-slate-700 bg-slate-800/60 hover:bg-slate-700 text-slate-200 text-xs"
        >
          <RefreshCw className="w-3.5 h-3.5 mr-1" /> Refresh
        </Button>
      </div>

      {/* Table */}
      <div className="bg-[#0c1222] border border-slate-800/90 rounded-2xl shadow-xl overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <div className="w-8 h-8 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mb-3" />
            <p className="text-xs uppercase tracking-wider font-mono">Querying Forensic Audit Trail...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-red-300">
            <p className="text-sm font-semibold mb-2">Error Loading Audit Ledger</p>
            <p className="text-xs text-red-400 mb-4">{error}</p>
            <Button onClick={() => fetchLogs()} size="sm" variant="outline" className="border-red-800">
              Retry
            </Button>
          </div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <ShieldAlert className="w-10 h-10 mx-auto mb-3 text-slate-600" />
            <p className="text-sm font-semibold text-slate-300">No Audit Events Logged</p>
            <p className="text-xs text-slate-500 mt-1">Platform administrative actions will appear here automatically.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 bg-[#080d1a] text-slate-400 uppercase font-mono text-[10px]">
                <tr>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Target Entity</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Reason / Notes</th>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-3.5 px-4 font-mono font-semibold text-indigo-300">
                      {log.action}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-mono text-slate-200">{log.targetEntity}</div>
                      {log.targetId && (
                        <div className="text-[10px] text-slate-400 font-mono truncate max-w-xs">
                          {log.targetId}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="text-slate-200">{log.actor?.email || log.actorId || 'System'}</div>
                      <Badge variant="outline" className="text-[9px] uppercase font-mono bg-slate-900 border-slate-700 text-slate-400 mt-0.5">
                        {log.actorRole || 'system'}
                      </Badge>
                    </td>

                    <td className="py-3.5 px-4 text-slate-300 text-[11px] italic max-w-sm truncate">
                      {log.reason ? `"${log.reason}"` : '—'}
                    </td>

                    <td className="py-3.5 px-4 text-slate-400 font-mono text-[11px]">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      {log.newValues || log.oldValues ? (
                        <Button
                          onClick={() => setSelectedJson(log)}
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs text-indigo-400 hover:text-indigo-300"
                        >
                          <Code className="w-3.5 h-3.5 mr-1" /> View JSON
                        </Button>
                      ) : (
                        <span className="text-slate-400 text-xs">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="p-4 border-t border-slate-800 bg-[#080d1a] flex items-center justify-between text-xs text-slate-400">
          <div>
            Showing {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total} events
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="border-slate-800 bg-[#0c1222] text-slate-300 disabled:opacity-40 h-8 px-2"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="px-2 font-mono text-xs text-slate-300">
              {page} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
              className="border-slate-800 bg-[#0c1222] text-slate-300 disabled:opacity-40 h-8 px-2"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* JSON Viewer Modal */}
      {selectedJson && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0c1222] border border-slate-800 rounded-2xl p-6 max-w-xl w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold font-mono text-indigo-300">{selectedJson.action}</h3>
              <Badge variant="outline" className="text-[10px] font-mono text-slate-400">
                {selectedJson.targetEntity}
              </Badge>
            </div>

            <div className="bg-[#050810] border border-slate-800 rounded-xl p-4 overflow-auto max-h-96 text-xs font-mono text-slate-300">
              <pre>{JSON.stringify({ oldValues: selectedJson.oldValues, newValues: selectedJson.newValues }, null, 2)}</pre>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedJson(null)}
                className="border-slate-700 text-xs"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

