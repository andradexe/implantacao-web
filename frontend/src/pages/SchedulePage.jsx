import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  List,
  MapPin,
  Plus,
  Video,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/StatusBadge';
import { AppointmentModal } from '../components/schedule/AppointmentModal';
import { api } from '../services/api';
import { formatDateBR, todayISO } from '../utils/formatters';

const WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const MONTHS_PT = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

function toISO(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function getMonday(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

export function SchedulePage() {
  const [view, setView] = useState('month'); // 'month' | 'week' | 'day' | 'list'
  const [cursorDate, setCursorDate] = useState(todayISO());
  const [implementerFilter, setImplementerFilter] = useState('todos');
  const [users, setUsers] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [freeSlots, setFreeSlots] = useState([]);

  const [modalState, setModalState] = useState({
    open: false,
    appointmentId: null,
    defaultDate: todayISO(),
  });

  useEffect(() => {
    api.get('/users').then((res) => setUsers(res.users || []));
  }, []);

  const dateRange = useMemo(() => {
    const base = parseISO(cursorDate);
    if (view === 'month') {
      const first = new Date(base.getFullYear(), base.getMonth(), 1);
      const gridStart = getMonday(first);
      const gridEnd = new Date(gridStart);
      gridEnd.setDate(gridEnd.getDate() + 41);
      return { start: toISO(gridStart), end: toISO(gridEnd) };
    }
    if (view === 'week') {
      const mon = getMonday(base);
      const sun = new Date(mon);
      sun.setDate(sun.getDate() + 6);
      return { start: toISO(mon), end: toISO(sun) };
    }
    if (view === 'day') {
      return { start: cursorDate, end: cursorDate };
    }
    // list view: next 60 days from cursorDate
    const end = new Date(base);
    end.setDate(end.getDate() + 60);
    return { start: cursorDate, end: toISO(end) };
  }, [view, cursorDate]);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        start_date: dateRange.start,
        end_date: dateRange.end,
      });
      if (implementerFilter !== 'todos') {
        params.set('implementer_id', implementerFilter);
      }
      const res = await api.get(`/appointments?${params.toString()}`);
      setAppointments(res.appointments || []);
    } finally {
      setLoading(false);
    }
  }, [dateRange, implementerFilter]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  // Available slots for selected day when in 'day' view
  useEffect(() => {
    if (view !== 'day' || !users.length) return;
    const targets =
      implementerFilter === 'todos'
        ? users
        : users.filter((u) => String(u.id) === String(implementerFilter));

    Promise.all(
      targets.map((u) =>
        api
          .get(`/appointments/conflicts/check?implementer_id=${u.id}&date=${cursorDate}&duration_minutes=60`)
          .then((res) => ({ user: u, slots: res.availableSlots || [] }))
      )
    )
      .then(setFreeSlots)
      .catch(() => setFreeSlots([]));
  }, [view, cursorDate, implementerFilter, users, appointments]);

  function navigatePeriod(step) {
    const d = parseISO(cursorDate);
    if (view === 'month') d.setMonth(d.getMonth() + step);
    else if (view === 'week') d.setDate(d.getDate() + step * 7);
    else d.setDate(d.getDate() + step);
    setCursorDate(toISO(d));
  }

  const periodLabel = useMemo(() => {
    const d = parseISO(cursorDate);
    if (view === 'month') return `${MONTHS_PT[d.getMonth()]} de ${d.getFullYear()}`;
    if (view === 'week') {
      return `${formatDateBR(dateRange.start)} – ${formatDateBR(dateRange.end)}`;
    }
    if (view === 'day') return formatDateBR(cursorDate);
    return `Próximos agendamentos a partir de ${formatDateBR(cursorDate)}`;
  }, [view, cursorDate, dateRange]);

  const monthDays = useMemo(() => {
    if (view !== 'month') return [];
    const start = parseISO(dateRange.start);
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      return {
        iso: toISO(d),
        dayNumber: d.getDate(),
        inMonth: d.getMonth() === parseISO(cursorDate).getMonth(),
      };
    });
  }, [view, dateRange.start, cursorDate]);

  const weekDays = useMemo(() => {
    if (view !== 'week') return [];
    const start = parseISO(dateRange.start);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      return {
        iso: toISO(d),
        label: `${WEEKDAYS[i]} ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
      };
    });
  }, [view, dateRange.start]);

  const appointmentsByDate = useMemo(() => {
    const map = {};
    for (const apt of appointments) {
      if (!map[apt.appointment_date]) map[apt.appointment_date] = [];
      map[apt.appointment_date].push(apt);
    }
    return map;
  }, [appointments]);

  const today = todayISO();

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-lg text-[#555D66]">
            Operação / <span className="font-bold text-[#0B304B]">Agenda Compartilhada</span>
          </p>
          <p className="text-xs text-[#555D66] mt-0.5">
            Organize implantações e treinamentos da equipe com detecção automática de conflitos.
          </p>
        </div>

        <Button
          onClick={() =>
            setModalState({ open: true, appointmentId: null, defaultDate: cursorDate })
          }
        >
          <Plus className="w-4 h-4" />
          Novo Agendamento
        </Button>
      </div>

      {/* Barra de controles: visualizações + filtro de implantadores */}
      <Card bodyClassName="p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Navegação de datas e views */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-md border border-[#D9DDE2] bg-[#F5F6F8] p-0.5">
              {[
                { key: 'month', label: 'Mensal' },
                { key: 'week', label: 'Semanal' },
                { key: 'day', label: 'Diária' },
                { key: 'list', label: 'Lista' },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setView(item.key)}
                  className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                    view === item.key
                      ? 'bg-[#0B304B] text-white shadow-sm'
                      : 'text-[#555D66] hover:text-[#0B304B]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => navigatePeriod(-1)}
                className="p-1.5 rounded-md border border-[#D9DDE2] bg-white hover:bg-[#F5F6F8] text-[#0B304B]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setCursorDate(today)}
                className="px-2.5 py-1.5 rounded-md border border-[#D9DDE2] bg-white hover:bg-[#F5F6F8] text-xs font-medium text-[#0B304B]"
              >
                Hoje
              </button>
              <button
                type="button"
                onClick={() => navigatePeriod(1)}
                className="p-1.5 rounded-md border border-[#D9DDE2] bg-white hover:bg-[#F5F6F8] text-[#0B304B]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <span className="ml-2 text-sm font-semibold text-[#0B304B]">{periodLabel}</span>
            </div>
          </div>

          {/* Filtro por implantador com legenda de cores */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setImplementerFilter('todos')}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                implementerFilter === 'todos'
                  ? 'bg-[#0B304B] text-white border-[#0B304B]'
                  : 'bg-white text-[#555D66] border-[#D9DDE2] hover:border-[#0B304B]'
              }`}
            >
              Toda a Equipe
            </button>
            {users.map((u) => {
              const active = String(implementerFilter) === String(u.id);
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setImplementerFilter(String(u.id))}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    active
                      ? 'bg-[#0B304B] text-white border-[#0B304B]'
                      : 'bg-white text-[#0B304B] border-[#D9DDE2] hover:border-[#0B304B]'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: u.color_hex }}
                  />
                  {u.name.split(' ')[0]}
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Conteúdo por visualização */}
      {loading ? (
        <Card>
          <div className="py-12 text-center text-sm text-[#555D66]">Carregando agenda...</div>
        </Card>
      ) : view === 'month' ? (
        <Card bodyClassName="p-0 overflow-hidden">
          <div className="grid grid-cols-7 border-b border-[#E5E7EB] bg-[#F8FAFC]">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="py-2.5 px-2 text-center text-[11px] font-semibold uppercase tracking-wider text-[#555D66]"
              >
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-[#E5E7EB]">
            {monthDays.map((cell) => {
              const dayItems = appointmentsByDate[cell.iso] || [];
              const isToday = cell.iso === today;
              return (
                <div
                  key={cell.iso}
                  onClick={() => {
                    setCursorDate(cell.iso);
                    setModalState({
                      open: true,
                      appointmentId: null,
                      defaultDate: cell.iso,
                    });
                  }}
                  className={`min-h-[112px] p-1.5 sm:p-2 cursor-pointer transition-colors hover:bg-[#F8FAFC] ${
                    !cell.inMonth ? 'bg-slate-50/70 text-slate-400' : 'bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-semibold ${
                        isToday
                          ? 'bg-[#F47A16] text-white'
                          : cell.inMonth
                            ? 'text-[#0B304B]'
                            : 'text-slate-400'
                      }`}
                    >
                      {cell.dayNumber}
                    </span>
                    {dayItems.length > 0 && (
                      <span className="text-[10px] font-medium text-[#555D66]">
                        {dayItems.length}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1">
                    {dayItems.slice(0, 3).map((apt) => (
                      <button
                        key={apt.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setModalState({
                            open: true,
                            appointmentId: apt.id,
                            defaultDate: apt.appointment_date,
                          });
                        }}
                        className={`w-full text-left px-1.5 py-1 rounded text-[11px] leading-tight border-l-[3px] truncate transition-opacity ${
                          apt.status === 'cancelado'
                            ? 'bg-slate-100 text-slate-400 line-through'
                            : 'bg-[#F5F6F8] hover:bg-slate-200/70 text-[#0B304B]'
                        }`}
                        style={{ borderLeftColor: apt.implementer_color || '#0B304B' }}
                        title={`${apt.start_time} - ${apt.client_nome_fantasia} (${apt.implementer_name})`}
                      >
                        <span className="font-semibold">{apt.start_time}</span>{' '}
                        {apt.client_nome_fantasia}
                      </button>
                    ))}
                    {dayItems.length > 3 && (
                      <div className="text-[10px] font-semibold text-[#F47A16] pl-1">
                        +{dayItems.length - 3} mais
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      ) : view === 'week' ? (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {weekDays.map((day) => {
            const items = appointmentsByDate[day.iso] || [];
            const isToday = day.iso === today;
            return (
              <div
                key={day.iso}
                className={`bg-white rounded-[10px] border shadow-card flex flex-col min-h-[260px] ${
                  isToday ? 'border-[#F47A16]' : 'border-[#E5E7EB]'
                }`}
              >
                <div
                  className={`px-3 py-2.5 border-b flex items-center justify-between ${
                    isToday ? 'bg-orange-50/70 border-orange-200' : 'bg-[#F8FAFC] border-[#E5E7EB]'
                  }`}
                >
                  <span className="text-xs font-semibold text-[#0B304B]">{day.label}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setModalState({ open: true, appointmentId: null, defaultDate: day.iso })
                    }
                    className="p-1 rounded hover:bg-white text-[#0B304B]"
                    title="Agendar neste dia"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="p-2 space-y-2 flex-1">
                  {items.length === 0 ? (
                    <p className="text-[11px] text-slate-400 text-center py-6">Livre</p>
                  ) : (
                    items.map((apt) => (
                      <button
                        key={apt.id}
                        type="button"
                        onClick={() =>
                          setModalState({
                            open: true,
                            appointmentId: apt.id,
                            defaultDate: apt.appointment_date,
                          })
                        }
                        className="w-full text-left p-2 rounded-md border border-[#E5E7EB] border-l-4 bg-[#F9FAFB] hover:bg-white transition-colors"
                        style={{ borderLeftColor: apt.implementer_color }}
                      >
                        <p className="text-[11px] font-bold text-[#0B304B]">
                          {apt.start_time} – {apt.end_time}
                        </p>
                        <p className="text-xs font-semibold text-[#0B304B] truncate mt-0.5">
                          {apt.client_nome_fantasia}
                        </p>
                        <p className="text-[10px] text-[#555D66] truncate">
                          {apt.implementer_name.split(' ')[0]} • {apt.attendance_type}
                        </p>
                        <div className="mt-1">
                          <StatusBadge status={apt.status} />
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : view === 'day' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card
            className="lg:col-span-2"
            title={`Compromissos de ${formatDateBR(cursorDate)}`}
            icon={CalendarIcon}
            action={
              <Button
                size="sm"
                onClick={() =>
                  setModalState({ open: true, appointmentId: null, defaultDate: cursorDate })
                }
              >
                <Plus className="w-4 h-4" />
                Agendar neste dia
              </Button>
            }
          >
            {(appointmentsByDate[cursorDate] || []).length === 0 ? (
              <div className="py-10 text-center text-sm text-[#555D66]">
                Nenhum agendamento registrado para esta data.
              </div>
            ) : (
              <div className="space-y-3">
                {(appointmentsByDate[cursorDate] || []).map((apt) => (
                  <div
                    key={apt.id}
                    onClick={() =>
                      setModalState({
                        open: true,
                        appointmentId: apt.id,
                        defaultDate: apt.appointment_date,
                      })
                    }
                    className="rounded-lg border border-[#E5E7EB] border-l-4 p-4 hover:bg-[#F8FAFC] cursor-pointer transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    style={{ borderLeftColor: apt.implementer_color }}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#0B304B] text-white">
                          {apt.start_time} – {apt.end_time}
                        </span>
                        <span className="text-sm font-semibold text-[#0B304B]">
                          {apt.client_nome_fantasia}
                        </span>
                        <StatusBadge status={apt.status} />
                      </div>
                      <p className="text-xs font-medium text-[#555D66]">{apt.title}</p>
                      <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#555D66]">
                        <span>Implantador: {apt.implementer_name}</span>
                        <span className="inline-flex items-center gap-1 capitalize">
                          {apt.attendance_type === 'presencial' ? (
                            <MapPin className="w-3.5 h-3.5" />
                          ) : (
                            <Video className="w-3.5 h-3.5" />
                          )}
                          {apt.attendance_type}
                        </span>
                      </div>
                    </div>
                    <Button size="sm" variant="outline">
                      Detalhes
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title="Horários Disponíveis" subtitle="Blocos livres (08:00–18:00)" icon={Clock}>
            <div className="space-y-4">
              {freeSlots.map(({ user: impl, slots }) => (
                <div key={impl.id} className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#0B304B]">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: impl.color_hex }}
                    />
                    {impl.name}
                  </div>
                  {slots.length === 0 ? (
                    <p className="text-[11px] text-slate-400">Agenda completa neste dia.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {slots.map((s, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() =>
                            setModalState({
                              open: true,
                              appointmentId: null,
                              defaultDate: cursorDate,
                              defaultImplementerId: impl.id,
                            })
                          }
                          className="px-2.5 py-1 rounded border border-[#D9DDE2] bg-[#F5F6F8] hover:border-[#0B304B] text-[11px] font-medium text-[#0B304B]"
                        >
                          {s.start_time} – {s.end_time}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : (
        <Card title="Lista de Próximos Agendamentos" icon={List}>
          {appointments.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#555D66]">
              Nenhum agendamento encontrado no período selecionado.
            </div>
          ) : (
            <div className="divide-y divide-[#F1F3F5]">
              {appointments.map((apt) => (
                <div
                  key={apt.id}
                  onClick={() =>
                    setModalState({
                      open: true,
                      appointmentId: apt.id,
                      defaultDate: apt.appointment_date,
                    })
                  }
                  className="py-3.5 px-2 hover:bg-[#F8FAFC] cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className="w-1.5 h-12 rounded-full shrink-0 mt-0.5"
                      style={{ backgroundColor: apt.implementer_color }}
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-[#0B304B]">
                          {formatDateBR(apt.appointment_date)} • {apt.start_time}–{apt.end_time}
                        </span>
                        <StatusBadge status={apt.status} />
                      </div>
                      <p className="text-sm font-semibold text-[#0B304B] mt-0.5">
                        {apt.client_nome_fantasia} — {apt.title}
                      </p>
                      <p className="text-xs text-[#555D66]">
                        {apt.implementer_name} • {apt.attendance_type} • {apt.client_segment}
                      </p>
                    </div>
                  </div>
                  <Button size="sm" variant="outline">
                    Gerenciar
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <AppointmentModal
        open={modalState.open}
        onClose={() => setModalState({ open: false, appointmentId: null, defaultDate: today })}
        appointmentId={modalState.appointmentId}
        defaultDate={modalState.defaultDate}
        defaultImplementerId={modalState.defaultImplementerId}
        onSaved={loadAppointments}
      />
    </div>
  );
}
