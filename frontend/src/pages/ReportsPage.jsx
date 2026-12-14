import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  GraduationCap,
  Laptop,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { MetricCard } from '../components/ui/MetricCard';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/StatusBadge';
import { FloatingInput, FloatingSelect } from '../components/ui/FloatingField';
import { SegmentPieChart } from '../components/ui/SegmentPieChart';
import { api } from '../services/api';
import { useToast } from '../contexts/ToastContext';
import { formatDateBR, formatDuration, SEGMENTS } from '../utils/formatters';

export function ReportsPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const [filters, setFilters] = useState({
    start_date: '',
    end_date: '',
    implementer_id: 'todos',
    segment: 'todos',
  });

  useEffect(() => {
    api.get('/users').then((res) => setUsers(res.users || []));
  }, []);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => {
        if (v && v !== 'todos') params.set(k, v);
      });
      const res = await api.get(`/reports/telemetry?${params.toString()}`);
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  async function handleExportCsv() {
    setExporting(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => {
        if (v && v !== 'todos') params.set(k, v);
      });
      const blob = await api.download(`/reports/export?${params.toString()}`);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'relatorio-implantacoes-datacaixa.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      showToast('Relatório exportado em CSV (compatível com Excel)!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setExporting(false);
    }
  }

  const summary = data?.summary || {};
  const byImplementer = data?.by_implementer || [];
  const bySegment = data?.by_segment || [];
  const rescheduleReasons = data?.reschedule_reasons || [];
  const records = data?.records || [];

  const maxImpl = Math.max(1, ...byImplementer.map((i) => i.total));
  const totalAttendance = (summary.presencial_count || 0) + (summary.remoto_count || 0);
  const presencialPct =
    totalAttendance > 0 ? Math.round(((summary.presencial_count || 0) / totalAttendance) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-lg text-[#555D66]">
            Análise / <span className="font-bold text-[#0B304B]">Relatórios e Telemetria</span>
          </p>
          <p className="text-xs text-[#555D66] mt-0.5">
            Indicadores de desempenho, pontualidade, remarcações e produtividade da equipe.
          </p>
        </div>

        <Button onClick={handleExportCsv} disabled={exporting}>
          <Download className="w-4 h-4" />
          {exporting ? 'Exportando...' : 'Exportar Excel / CSV'}
        </Button>
      </div>

      {/* Filtros */}
      <Card bodyClassName="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 items-end">
          <FloatingInput
            label="Data Inicial"
            type="date"
            value={filters.start_date}
            onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
          />
          <FloatingInput
            label="Data Final"
            type="date"
            value={filters.end_date}
            onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
          />
          <FloatingSelect
            label="Implantador"
            value={filters.implementer_id}
            onChange={(e) => setFilters({ ...filters, implementer_id: e.target.value })}
          >
            <option value="todos">Toda a equipe</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </FloatingSelect>
          <FloatingSelect
            label="Segmento"
            value={filters.segment}
            onChange={(e) => setFilters({ ...filters, segment: e.target.value })}
          >
            <option value="todos">Todos os segmentos</option>
            {SEGMENTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </FloatingSelect>
          <Button
            variant="outline"
            className="h-11"
            onClick={() =>
              setFilters({ start_date: '', end_date: '', implementer_id: 'todos', segment: 'todos' })
            }
          >
            Limpar Filtros
          </Button>
        </div>
      </Card>

      {loading ? (
        <Card>
          <div className="py-12 text-center text-sm text-[#555D66]">Calculando indicadores...</div>
        </Card>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              title="Percentual de Conclusão"
              value={`${summary.completion_rate || 0}%`}
              subtitle={`${summary.completed_count || 0} de ${summary.total_implementations || 0} implantações`}
              icon={CheckCircle2}
            />
            <MetricCard
              title="Treinamentos Realizados"
              value={summary.trainings_done || 0}
              subtitle={`${summary.total_people_trained || 0} pessoas capacitadas`}
              icon={GraduationCap}
            />
            <MetricCard
              title="Tempo Médio de Implantação"
              value={formatDuration(summary.avg_duration_minutes || 0)}
              subtitle="Média dos atendimentos filtrados"
              icon={Clock}
            />
            <MetricCard
              title="Atrasos do Cliente / Remarcações"
              value={`${summary.client_delay_rate || 0}% / ${summary.total_reschedules || 0}`}
              subtitle={`${summary.client_delays || 0} atraso(s) de cliente`}
              icon={RefreshCw}
              highlight={(summary.total_reschedules || 0) > 0}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Implantações por Profissional */}
            <Card title="Implantações por Profissional" icon={BarChart3}>
              <div className="space-y-3.5">
                {byImplementer.map((impl) => (
                  <div key={impl.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0B304B]">{impl.name}</span>
                      <span className="text-[#555D66]">
                        {impl.total} ({formatDuration(impl.avg_duration_minutes)} média)
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#F1F5F9] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${impl.total > 0 ? Math.max(8, Math.round((impl.total / maxImpl) * 100)) : 0}%`,
                          backgroundColor: impl.color_hex,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Implantações por Segmento */}
            <Card title="Implantações por Segmento">
              <SegmentPieChart segments={bySegment} emptyText="Sem registros no filtro." />
            </Card>

            {/* Presencial vs Remoto + Principais Motivos de Remarcação */}
            <Card title="Modalidade & Motivos de Remarcação">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-[#F5F6F8] border border-[#E5E7EB] p-3">
                    <div className="flex items-center gap-1.5 text-xs text-[#555D66]">
                      <MapPin className="w-3.5 h-3.5 text-[#0B304B]" />
                      Presencial
                    </div>
                    <p className="text-xl font-bold text-[#0B304B] mt-1">
                      {summary.presencial_count || 0}
                    </p>
                    <p className="text-[11px] text-[#555D66]">{presencialPct}% do total</p>
                  </div>
                  <div className="rounded-lg bg-[#F5F6F8] border border-[#E5E7EB] p-3">
                    <div className="flex items-center gap-1.5 text-xs text-[#555D66]">
                      <Laptop className="w-3.5 h-3.5 text-[#F47A16]" />
                      Remoto
                    </div>
                    <p className="text-xl font-bold text-[#0B304B] mt-1">
                      {summary.remoto_count || 0}
                    </p>
                    <p className="text-[11px] text-[#555D66]">
                      {totalAttendance > 0 ? 100 - presencialPct : 0}% do total
                    </p>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-[#0B304B] mb-2">
                    Principais Motivos de Remarcação
                  </h4>
                  {rescheduleReasons.length === 0 ? (
                    <p className="text-xs text-[#555D66]">Nenhuma remarcação registrada.</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {rescheduleReasons.map((r, idx) => (
                        <li
                          key={idx}
                          className="flex items-center justify-between gap-2 text-xs bg-[#F9FAFB] border border-[#E5E7EB] rounded px-2.5 py-1.5"
                        >
                          <span className="text-[#0B304B] truncate">{r.reason}</span>
                          <span className="px-2 py-0.5 rounded-full bg-orange-50 text-[#F47A16] font-bold text-[11px] shrink-0">
                            {r.count}x
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </Card>
          </div>

          {/* Tabela analítica */}
          <Card title="Detalhamento dos Atendimentos Filtrados" subtitle={`${records.length} registro(s)`}>
            <div className="overflow-x-auto rounded-lg border border-[#E5E7EB]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-[11px] font-semibold uppercase tracking-wider text-[#555D66]">
                    <th className="py-3 px-4">Data</th>
                    <th className="py-3 px-4">Cliente</th>
                    <th className="py-3 px-4">Segmento</th>
                    <th className="py-3 px-4">Implantador</th>
                    <th className="py-3 px-4">Tipo</th>
                    <th className="py-3 px-4">Duração</th>
                    <th className="py-3 px-4">Trein.</th>
                    <th className="py-3 px-4">Situação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F3F5] text-xs">
                  {records.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-[#555D66]">
                        Nenhum registro encontrado para os filtros aplicados.
                      </td>
                    </tr>
                  ) : (
                    records.map((r) => (
                      <tr key={r.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-2.5 px-4 font-medium text-[#0B304B] whitespace-nowrap">
                          {formatDateBR(r.implementation_date)}
                        </td>
                        <td className="py-2.5 px-4">
                          <span className="font-semibold text-[#0B304B]">{r.client_name}</span>
                          <span className="block text-[11px] text-[#555D66]">
                            {r.client_cnpj_formatted}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-[#555D66]">{r.client_segment}</td>
                        <td className="py-2.5 px-4 text-[#0B304B]">{r.implementer_name}</td>
                        <td className="py-2.5 px-4 capitalize text-[#555D66]">{r.attendance_type}</td>
                        <td className="py-2.5 px-4 text-[#555D66]">
                          {formatDuration(r.duration_minutes)}
                        </td>
                        <td className="py-2.5 px-4 text-[#555D66]">
                          {r.training_done ? `Sim (${r.trained_people_count})` : 'Não'}
                        </td>
                        <td className="py-2.5 px-4">
                          <StatusBadge status={r.status} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
