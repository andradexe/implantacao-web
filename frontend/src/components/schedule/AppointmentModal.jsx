import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  History,
  MapPin,
  Plus,
  Video,
  XCircle,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';
import { FloatingInput, FloatingSelect, FloatingTextarea } from '../ui/FloatingField';
import { ClientModal } from '../clients/ClientModal';
import { api } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { formatDateBR, formatDateTimeBR, todayISO } from '../../utils/formatters';

export function AppointmentModal({
  open,
  onClose,
  appointmentId = null,
  defaultDate = '',
  defaultImplementerId = '',
  onSaved,
}) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [clients, setClients] = useState([]);
  const [users, setUsers] = useState([]);
  const [mode, setMode] = useState('edit'); // 'edit' | 'reschedule' | 'cancel'
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [history, setHistory] = useState([]);
  const [linkedImplId, setLinkedImplId] = useState(null);
  const [quickClientOpen, setQuickClientOpen] = useState(false);

  const [form, setForm] = useState({
    client_id: '',
    implementer_id: user?.id || '',
    appointment_date: todayISO(),
    start_time: '09:00',
    end_time: '11:00',
    attendance_type: 'remoto',
    location_or_link: '',
    title: '',
    description: '',
    notes: '',
    status: 'agendado',
  });

  const [rescheduleReason, setRescheduleReason] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [conflictInfo, setConflictInfo] = useState({
    hasConflict: false,
    conflicts: [],
    availableSlots: [],
  });

  useEffect(() => {
    if (!open) return;
    Promise.all([api.get('/clients'), api.get('/users')]).then(([cRes, uRes]) => {
      setClients(cRes.clients || []);
      setUsers(uRes.users || []);
    });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setMode('edit');
    setRescheduleReason('');
    setCancelReason('');
    setHistory([]);
    setLinkedImplId(null);

    if (appointmentId) {
      setLoading(true);
      api
        .get(`/appointments/${appointmentId}`)
        .then((res) => {
          const a = res.appointment;
          setForm({
            client_id: String(a.client_id),
            implementer_id: String(a.implementer_id),
            appointment_date: a.appointment_date,
            start_time: a.start_time,
            end_time: a.end_time,
            attendance_type: a.attendance_type,
            location_or_link: a.location_or_link || '',
            title: a.title,
            description: a.description || '',
            notes: a.notes || '',
            status: a.status,
          });
          setHistory(res.history || []);
          setLinkedImplId(a.linked_implementation_id || null);
        })
        .finally(() => setLoading(false));
    } else {
      setForm({
        client_id: '',
        implementer_id: String(defaultImplementerId || user?.id || ''),
        appointment_date: defaultDate || todayISO(),
        start_time: '09:00',
        end_time: '11:00',
        attendance_type: 'remoto',
        location_or_link: '',
        title: '',
        description: '',
        notes: '',
        status: 'agendado',
      });
    }
  }, [open, appointmentId, defaultDate, defaultImplementerId, user?.id]);

  // Real-time conflict and free slots check
  useEffect(() => {
    if (!open || !form.implementer_id || !form.appointment_date) return;
    if (mode === 'cancel') return;

    const params = new URLSearchParams({
      implementer_id: form.implementer_id,
      date: form.appointment_date,
      start_time: form.start_time,
      end_time: form.end_time,
      duration_minutes: '60',
    });
    if (appointmentId) params.set('exclude_id', String(appointmentId));

    const timer = setTimeout(() => {
      api
        .get(`/appointments/conflicts/check?${params.toString()}`)
        .then((res) => setConflictInfo(res))
        .catch(() => {});
    }, 200);

    return () => clearTimeout(timer);
  }, [
    open,
    mode,
    appointmentId,
    form.implementer_id,
    form.appointment_date,
    form.start_time,
    form.end_time,
  ]);

  const selectedClient = clients.find((c) => String(c.id) === String(form.client_id));

  async function handleSave(e) {
    e.preventDefault();
    if (!form.client_id || !form.implementer_id || !form.title.trim()) {
      showToast('Selecione o cliente, implantador e informe o título do compromisso.', 'error');
      return;
    }
    if (form.end_time <= form.start_time) {
      showToast('Horário de término deve ser posterior ao início.', 'error');
      return;
    }

    setSaving(true);
    try {
      if (appointmentId) {
        await api.put(`/appointments/${appointmentId}`, form);
        showToast('Agendamento atualizado com sucesso!');
      } else {
        await api.post('/appointments', form);
        showToast('Agendamento criado na agenda compartilhada!');
      }
      onSaved?.();
      onClose();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleReschedule(e) {
    e.preventDefault();
    if (!rescheduleReason.trim()) {
      showToast('Informe o motivo da remarcação.', 'error');
      return;
    }
    setSaving(true);
    try {
      await api.post(`/appointments/${appointmentId}/reschedule`, {
        appointment_date: form.appointment_date,
        start_time: form.start_time,
        end_time: form.end_time,
        implementer_id: form.implementer_id,
        reason: rescheduleReason,
      });
      showToast('Atendimento remarcado e registrado no histórico!');
      onSaved?.();
      onClose();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleCancelAppointment(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post(`/appointments/${appointmentId}/cancel`, {
        reason: cancelReason || 'Cancelado pela equipe de implantação',
      });
      showToast('Agendamento cancelado.');
      onSaved?.();
      onClose();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={
          appointmentId
            ? mode === 'reschedule'
              ? 'Remarcar Atendimento'
              : mode === 'cancel'
                ? 'Cancelar Agendamento'
                : 'Detalhes do Agendamento'
            : 'Novo Agendamento na Agenda'
        }
        subtitle={
          selectedClient
            ? `${selectedClient.nome_fantasia} • CNPJ ${selectedClient.cnpj_formatted} • ${selectedClient.segment}`
            : 'Agenda compartilhada da equipe Datacaixa'
        }
        maxWidth="max-w-3xl"
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2 w-full">
            <div className="flex flex-wrap items-center gap-2">
              {appointmentId && mode === 'edit' && form.status !== 'cancelado' && (
                <>
                  <Button
                    size="sm"
                    variant="accent"
                    onClick={() => {
                      onClose();
                      navigate(
                        linkedImplId
                          ? `/implantacoes/${linkedImplId}/editar`
                          : `/implantacoes/nova?appointmentId=${appointmentId}`
                      );
                    }}
                  >
                    <ClipboardCheck className="w-4 h-4" />
                    {linkedImplId ? 'Ver/Editar Implantação' : 'Registrar Implantação'}
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => setMode('reschedule')}>
                    <CalendarClock className="w-4 h-4" />
                    Remarcar
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setMode('cancel')}
                    className="text-rose-600 hover:text-rose-700"
                  >
                    <XCircle className="w-4 h-4" />
                    Cancelar Compromisso
                  </Button>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 ml-auto">
              {mode !== 'edit' && (
                <Button variant="outline" onClick={() => setMode('edit')} disabled={saving}>
                  Voltar
                </Button>
              )}
              <Button variant="outline" onClick={onClose} disabled={saving}>
                Fechar
              </Button>
              {mode === 'edit' && (
                <Button onClick={handleSave} disabled={saving || conflictInfo.hasConflict}>
                  {saving ? 'Salvando...' : appointmentId ? 'Salvar Alterações' : 'Agendar'}
                </Button>
              )}
              {mode === 'reschedule' && (
                <Button
                  variant="accent"
                  onClick={handleReschedule}
                  disabled={saving || conflictInfo.hasConflict}
                >
                  {saving ? 'Remarcando...' : 'Confirmar Remarcação'}
                </Button>
              )}
              {mode === 'cancel' && (
                <Button variant="danger" onClick={handleCancelAppointment} disabled={saving}>
                  {saving ? 'Cancelando...' : 'Confirmar Cancelamento'}
                </Button>
              )}
            </div>
          </div>
        }
      >
        {loading ? (
          <div className="py-12 text-center text-sm text-[#555D66]">Carregando compromisso...</div>
        ) : mode === 'cancel' ? (
          <form onSubmit={handleCancelAppointment} className="space-y-4">
            <div className="rounded-lg bg-rose-50 border border-rose-200 p-4 text-xs text-rose-800">
              O agendamento será marcado como <strong>Cancelado</strong> e liberará o horário na
              agenda do implantador, mantendo o histórico preservado.
            </div>
            <FloatingTextarea
              label="Motivo do Cancelamento"
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Descreva por que o atendimento foi cancelado..."
            />
          </form>
        ) : (
          <div className="space-y-4">
            {appointmentId && (
              <div className="flex items-center justify-between bg-[#F5F6F8] border border-[#E5E7EB] rounded-lg px-4 py-2.5">
                <span className="text-xs font-medium text-[#555D66]">Situação atual</span>
                <StatusBadge status={form.status} />
              </div>
            )}

            {/* Alerta de conflito em tempo real */}
            {conflictInfo.hasConflict && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-800 space-y-1">
                <p className="font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  Conflito de horário detectado para este implantador!
                </p>
                {conflictInfo.conflicts.map((c) => (
                  <p key={c.id}>
                    • {c.start_time} às {c.end_time}: <strong>{c.client_name}</strong> ({c.title})
                  </p>
                ))}
              </div>
            )}

            {/* Horários livres sugeridos */}
            {conflictInfo.availableSlots?.length > 0 && (
              <div className="rounded-lg bg-[#F5F6F8] border border-[#E5E7EB] px-3.5 py-2.5">
                <p className="text-[11px] font-medium text-[#555D66] flex items-center gap-1.5 mb-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#0B304B]" />
                  Horários disponíveis em {formatDateBR(form.appointment_date)} (clique para aplicar):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {conflictInfo.availableSlots.map((slot, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        const [sh, sm] = slot.start_time.split(':').map(Number);
                        const endMins = Math.min(sh * 60 + sm + 120, Number(slot.end_time.split(':')[0]) * 60 + Number(slot.end_time.split(':')[1]));
                        const eh = String(Math.floor(endMins / 60)).padStart(2, '0');
                        const em = String(endMins % 60).padStart(2, '0');
                        setForm({ ...form, start_time: slot.start_time, end_time: `${eh}:${em}` });
                      }}
                      className="px-2.5 py-1 rounded bg-white border border-[#D9DDE2] hover:border-[#0B304B] text-[11px] font-medium text-[#0B304B]"
                    >
                      {slot.start_time} – {slot.end_time}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {mode === 'edit' && (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <FloatingSelect
                  label="Cliente / Estabelecimento"
                  required
                  className="sm:col-span-3"
                  value={form.client_id}
                  onChange={(e) => setForm({ ...form, client_id: e.target.value })}
                >
                  <option value="">Selecione o cliente...</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome_fantasia} — {c.cnpj_formatted} ({c.segment})
                    </option>
                  ))}
                </FloatingSelect>
                <Button
                  type="button"
                  variant="outline"
                  className="h-11"
                  onClick={() => setQuickClientOpen(true)}
                >
                  <Plus className="w-4 h-4" />
                  Novo Cliente
                </Button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <FloatingSelect
                label="Implantador Responsável"
                required
                value={form.implementer_id}
                onChange={(e) => setForm({ ...form, implementer_id: e.target.value })}
              >
                <option value="">Selecione...</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </FloatingSelect>

              <FloatingInput
                label="Data"
                type="date"
                required
                value={form.appointment_date}
                onChange={(e) => setForm({ ...form, appointment_date: e.target.value })}
              />
              <FloatingInput
                label="Início"
                type="time"
                required
                value={form.start_time}
                onChange={(e) => setForm({ ...form, start_time: e.target.value })}
              />
              <FloatingInput
                label="Término"
                type="time"
                required
                value={form.end_time}
                onChange={(e) => setForm({ ...form, end_time: e.target.value })}
              />
            </div>

            {mode === 'reschedule' ? (
              <FloatingTextarea
                label="Motivo da Remarcação"
                required
                rows={3}
                value={rescheduleReason}
                onChange={(e) => setRescheduleReason(e.target.value)}
                placeholder="Informe o motivo da remarcação para telemetria e histórico..."
              />
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <FloatingInput
                    label="Título do Compromisso"
                    required
                    className="sm:col-span-2"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Ex: Implantação PDV + Treinamento Gerência"
                  />
                  <FloatingSelect
                    label="Tipo de Atendimento"
                    value={form.attendance_type}
                    onChange={(e) => setForm({ ...form, attendance_type: e.target.value })}
                  >
                    <option value="remoto">Remoto</option>
                    <option value="presencial">Presencial</option>
                  </FloatingSelect>
                </div>

                <div className="relative">
                  <FloatingInput
                    label={
                      form.attendance_type === 'presencial'
                        ? 'Endereço do Atendimento'
                        : 'Link da Reunião / Acesso Remoto'
                    }
                    value={form.location_or_link}
                    onChange={(e) => setForm({ ...form, location_or_link: e.target.value })}
                    placeholder={
                      form.attendance_type === 'presencial'
                        ? 'Rua, número, bairro - Cidade/UF'
                        : 'https://meet.datacaixa.com.br/...'
                    }
                    inputClassName="pr-10"
                  />
                  {form.attendance_type === 'presencial' ? (
                    <MapPin className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
                  ) : (
                    <Video className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
                  )}
                </div>

                {appointmentId && (
                  <FloatingSelect
                    label="Situação"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                  >
                    <option value="agendado">Agendado</option>
                    <option value="em_andamento">Em andamento</option>
                    <option value="pendente">Pendente</option>
                    <option value="concluido">Concluído</option>
                    <option value="cancelado">Cancelado</option>
                  </FloatingSelect>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FloatingTextarea
                    label="Descrição do Compromisso"
                    rows={2}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Escopo previsto da implantação/treinamento..."
                  />
                  <FloatingTextarea
                    label="Observações Internas"
                    rows={2}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="Pré-requisitos, equipamentos, contato..."
                  />
                </div>
              </>
            )}

            {history.length > 0 && mode === 'edit' && (
              <div className="rounded-lg border border-[#E5E7EB] p-3.5 bg-[#F9FAFB]">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#555D66] flex items-center gap-1.5 mb-2">
                  <History className="w-3.5 h-3.5" />
                  Histórico de Alterações / Remarcações
                </p>
                <div className="space-y-1.5">
                  {history.map((h) => (
                    <div key={h.id} className="text-xs text-[#555D66] flex items-start justify-between gap-2">
                      <span>
                        <strong className="text-[#0B304B] capitalize">{h.action}:</strong>{' '}
                        {h.previous_date
                          ? `${formatDateBR(h.previous_date)} (${h.previous_start_time}) → ${formatDateBR(h.new_date)} (${h.new_start_time})`
                          : ''}{' '}
                        {h.reason ? `— ${h.reason}` : ''}
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {formatDateTimeBR(h.created_at)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ClientModal
        open={quickClientOpen}
        onClose={() => setQuickClientOpen(false)}
        onSaved={(newClient) => {
          setClients((prev) => [...prev, newClient]);
          setForm((prev) => ({ ...prev, client_id: String(newClient.id) }));
        }}
      />
    </>
  );
}
