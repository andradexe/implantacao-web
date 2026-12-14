import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  GraduationCap,
  Plus,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { MetricCard } from '../components/ui/MetricCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Button } from '../components/ui/Button';
import { SegmentPieChart } from '../components/ui/SegmentPieChart';
import { api } from '../services/api';
import { formatDateBR, formatMonthLabel } from '../utils/formatters';

export function DashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard/overview')
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="py-16 text-center text-sm text-[#555D66]">
        Carregando indicadores da equipe...
      </div>
    );
  }

  const {
    kpis,
    upcoming_appointments,
    recent_implementations,
    by_implementer,
    by_period,
    by_segment,
  } = data;

  const maxPeriod = Math.max(1, ...by_period.map((p) => p.total));
  const maxImplementer = Math.max(1, ...by_implementer.map((i) => i.total));

  return (
    <div className="space-y-6">
      {/* Cabeçalho estilo Datacaixa */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-lg text-[#555D66]">
            Visão Geral / <span className="font-bold text-[#0B304B]">Dashboard</span>
          </p>
          <p className="text-xs text-[#555D66] mt-0.5">
            Acompanhamento em tempo real das implantações, treinamentos e agenda da equipe.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" size="sm" onClick={() => navigate('/agenda')}>
            <CalendarCheck className="w-4 h-4" />
            Abrir Agenda
          </Button>
          <Button size="sm" onClick={() => navigate('/implantacoes/nova')}>
            <Plus className="w-4 h-4" />
            Nova Implantação
          </Button>
        </div>
      </div>

      {/* Linha 1 de KPIs (destaque principal igual cards do topo na ref 3) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Implantações Realizadas"
          value={kpis.total_implementations}
          subtitle={`${kpis.month_implementations} registrada(s) neste mês`}
          icon={ClipboardCheck}
          onClick={() => navigate('/implantacoes')}
        />
        <MetricCard
          title="Implantações Agendadas"
          value={kpis.scheduled_appointments}
          subtitle="Compromissos ativos na agenda"
          icon={CalendarClock}
          onClick={() => navigate('/agenda')}
        />
        <MetricCard
          title="Implantações Pendentes"
          value={kpis.pending_implementations}
          subtitle="Com pendências em aberto"
          icon={AlertCircle}
          highlight={kpis.pending_implementations > 0}
          badgeText={kpis.pending_implementations > 0 ? 'Atenção' : undefined}
          onClick={() => navigate('/implantacoes')}
        />
        <MetricCard
          title="Treinamentos Realizados"
          value={kpis.trainings_done}
          subtitle="Sessões capacitadas"
          icon={GraduationCap}
        />
      </div>

      {/* Linha 2 de KPIs operacionais */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricCard
          title="Implantações no Mês"
          value={kpis.month_implementations}
          subtitle="Competência atual"
          icon={CheckCircle2}
        />
        <MetricCard
          title="Total de Remarcações"
          value={kpis.total_reschedules}
          subtitle="Somatório agenda e registros"
          icon={RefreshCw}
        />
        <MetricCard
          title="Atendimentos com Atraso"
          value={kpis.delayed_attendances}
          subtitle="Ocorrências registradas"
          icon={Clock}
        />
      </div>

      {/* Gráficos: Período + Segmentos + Profissionais */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card
          title="Implantações por Período"
          subtitle="Evolução mensal registrada no banco"
          icon={TrendingUp}
        >
          {by_period.length === 0 ? (
            <p className="text-xs text-[#555D66] py-10 text-center">Sem dados no período.</p>
          ) : (
            <div className="h-52 flex items-end gap-3 pt-4 pb-2 px-1">
              {by_period.map((item) => {
                const heightPct = Math.max(12, Math.round((item.total / maxPeriod) * 100));
                const compPct = item.total > 0 ? Math.round((item.completed_total / item.total) * 100) : 0;
                return (
                  <div key={item.period} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-xs font-bold text-[#0B304B]">{item.total}</span>
                    <div className="w-full max-w-[44px] flex-1 flex items-end">
                      <div
                        className="w-full rounded-t-md bg-[#0B304B] relative overflow-hidden transition-all"
                        style={{ height: `${heightPct}%` }}
                        title={`${formatMonthLabel(item.period)}: ${item.total} (${item.completed_total} concluídas)`}
                      >
                        <div
                          className="absolute bottom-0 inset-x-0 bg-[#F47A16]/85"
                          style={{ height: `${100 - compPct}%` }}
                        />
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-[#555D66]">
                      {formatMonthLabel(item.period)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
          <div className="mt-2 pt-2 border-t border-[#F1F3F5] flex items-center gap-4 text-[11px] text-[#555D66]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#0B304B]" /> Concluídas
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#F47A16]" /> Em aberto / Pendentes
            </span>
          </div>
        </Card>

        <Card title="Atendimentos por Segmento" subtitle="Distribuição por ramo comercial">
          <SegmentPieChart segments={by_segment} />
        </Card>

        <Card title="Distribuição por Implantador" subtitle="Participação da equipe">
          <div className="space-y-3.5">
            {by_implementer.map((impl) => {
              const widthPct = impl.total > 0 ? Math.max(8, Math.round((impl.total / maxImplementer) * 100)) : 0;
              return (
                <div key={impl.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: impl.color_hex }}
                      />
                      <span className="font-semibold text-[#0B304B] truncate">{impl.name}</span>
                    </div>
                    <span className="text-[#555D66] shrink-0">
                      <strong className="text-[#0B304B]">{impl.total}</strong> ({impl.completed_total} concl.)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#F1F5F9] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${widthPct}%`, backgroundColor: impl.color_hex }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Próximos agendamentos e últimas implantações */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card
          title="Próximos Agendamentos"
          subtitle="Compromissos confirmados da equipe"
          action={
            <button
              type="button"
              onClick={() => navigate('/agenda')}
              className="text-xs font-semibold text-[#0B304B] hover:text-[#F47A16]"
            >
              Ver agenda →
            </button>
          }
        >
          {upcoming_appointments.length === 0 ? (
            <p className="text-xs text-[#555D66] py-6 text-center">
              Nenhum agendamento futuro registrado.
            </p>
          ) : (
            <div className="divide-y divide-[#F1F3F5]">
              {upcoming_appointments.map((apt) => (
                <div
                  key={apt.id}
                  onClick={() => navigate('/agenda')}
                  className="py-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-[#F8FAFC] px-2 rounded"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className="w-1.5 h-9 rounded-full shrink-0 mt-0.5"
                      style={{ backgroundColor: apt.implementer_color }}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0B304B] truncate">
                        {apt.client_name}
                      </p>
                      <p className="text-xs text-[#555D66] truncate">
                        {formatDateBR(apt.appointment_date)} • {apt.start_time}–{apt.end_time} •{' '}
                        {apt.implementer_name.split(' ')[0]}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={apt.status} />
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card
          title="Últimas Implantações Registradas"
          subtitle="Histórico recente de atendimentos"
          action={
            <button
              type="button"
              onClick={() => navigate('/implantacoes')}
              className="text-xs font-semibold text-[#0B304B] hover:text-[#F47A16]"
            >
              Ver todas →
            </button>
          }
        >
          {recent_implementations.length === 0 ? (
            <p className="text-xs text-[#555D66] py-6 text-center">
              Nenhuma implantação registrada.
            </p>
          ) : (
            <div className="divide-y divide-[#F1F3F5]">
              {recent_implementations.map((imp) => (
                <div
                  key={imp.id}
                  onClick={() => navigate(`/implantacoes/${imp.id}/editar`)}
                  className="py-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-[#F8FAFC] px-2 rounded"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0B304B] truncate">
                      {imp.client_name}
                    </p>
                    <p className="text-xs text-[#555D66] truncate">
                      {formatDateBR(imp.implementation_date)} • {imp.implementer_name} •{' '}
                      <span className="capitalize">{imp.attendance_type}</span>
                    </p>
                  </div>
                  <StatusBadge status={imp.status} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
