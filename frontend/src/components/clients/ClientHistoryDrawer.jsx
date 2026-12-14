import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  CalendarDays,
  ClipboardCheck,
  GraduationCap,
  MapPin,
  Phone,
  Plus,
  User,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';
import { Button } from '../ui/Button';
import { api } from '../../services/api';
import { formatDateBR, formatDuration } from '../../utils/formatters';

export function ClientHistoryDrawer({ open, onClose, clientId }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('implementations');

  useEffect(() => {
    if (!open || !clientId) return;
    setLoading(true);
    setTab('implementations');
    api
      .get(`/clients/${clientId}`)
      .then((res) => setData(res))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [open, clientId]);

  const client = data?.client;
  const implementations = data?.implementations || [];
  const appointments = data?.appointments || [];
  const trainings = implementations.filter((i) => i.training_done);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={client ? client.nome_fantasia : 'Histórico do Cliente'}
      subtitle={client ? `${client.razao_social} • CNPJ ${client.cnpj_formatted}` : ''}
      maxWidth="max-w-4xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              onClose();
              navigate(`/implantacoes/nova?clientId=${clientId}`);
            }}
          >
            <Plus className="w-4 h-4" />
            Nova Implantação para este Cliente
          </Button>
          <Button variant="outline" size="sm" onClick={onClose}>
            Fechar
          </Button>
        </div>
      }
    >
      {loading || !client ? (
        <div className="py-12 text-center text-sm text-[#555D66]">Carregando histórico...</div>
      ) : (
        <div className="space-y-5">
          {/* Dados cadastrais resumidos */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-[#F5F6F8] border border-[#E5E7EB] rounded-lg p-4">
            <div className="flex items-start gap-2.5">
              <Building2 className="w-4 h-4 text-[#0B304B] mt-0.5 shrink-0" />
              <div className="text-xs">
                <p className="text-[#555D66]">Segmento e Plano</p>
                <p className="font-semibold text-[#0B304B]">{client.segment}</p>
                <p className="text-[11px] font-semibold text-[#F47A16] mt-0.5">
                  Plano {client.plan || 'Básico'}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#0B304B] mt-0.5 shrink-0" />
              <div className="text-xs">
                <p className="text-[#555D66]">Localidade</p>
                <p className="font-semibold text-[#0B304B]">
                  {client.city}/{client.state}
                </p>
                {client.address && <p className="text-[11px] text-[#555D66]">{client.address}</p>}
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Phone className="w-4 h-4 text-[#0B304B] mt-0.5 shrink-0" />
              <div className="text-xs">
                <p className="text-[#555D66]">Contato</p>
                <p className="font-semibold text-[#0B304B]">{client.contact_name}</p>
                <p className="text-[11px] text-[#555D66]">{client.contact_phone}</p>
              </div>
            </div>
          </div>

          {/* Abas estilo referência Datacaixa */}
          <div className="flex flex-wrap gap-2 border-b border-[#E5E7EB] pb-3">
            {[
              { key: 'implementations', label: `Implantações (${implementations.length})`, icon: ClipboardCheck },
              { key: 'trainings', label: `Treinamentos (${trainings.length})`, icon: GraduationCap },
              { key: 'appointments', label: `Agenda (${appointments.length})`, icon: CalendarDays },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#0B304B] text-white'
                      : 'bg-white text-[#555D66] hover:bg-[#F5F6F8] hover:text-[#0B304B]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {tab === 'implementations' && (
            <div className="space-y-3">
              {implementations.length === 0 ? (
                <p className="text-sm text-[#555D66] text-center py-6">
                  Nenhuma implantação registrada para este estabelecimento.
                </p>
              ) : (
                implementations.map((imp) => (
                  <div
                    key={imp.id}
                    className="rounded-lg border border-[#E5E7EB] p-4 hover:border-[#0B304B]/30 transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#0B304B]">
                          {formatDateBR(imp.implementation_date)} ({imp.start_time} - {imp.end_time})
                        </span>
                        <span className="text-xs text-[#555D66]">
                          • {formatDuration(imp.duration_minutes)}
                        </span>
                      </div>
                      <StatusBadge status={imp.status} />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-[#555D66]">
                      <span className="inline-flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5" />
                        {imp.implementer_name}
                      </span>
                      <span className="capitalize">Atendimento: {imp.attendance_type}</span>
                      <span>Treinamento: {imp.training_done ? 'Sim' : 'Não'}</span>
                    </div>
                    {imp.operation_description && (
                      <p className="mt-2 text-xs text-[#0B304B] bg-[#F5F6F8] rounded p-2.5">
                        {imp.operation_description}
                      </p>
                    )}
                    {imp.has_pending_issues && imp.pending_description && (
                      <p className="mt-2 text-xs text-[#C25E0A] bg-orange-50 border border-orange-200 rounded p-2.5">
                        <strong>Pendência:</strong> {imp.pending_description}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'trainings' && (
            <div className="space-y-3">
              {trainings.length === 0 ? (
                <p className="text-sm text-[#555D66] text-center py-6">
                  Nenhum treinamento registrado ainda.
                </p>
              ) : (
                trainings.map((t) => {
                  const audience = Array.isArray(t.training_audience)
                    ? t.training_audience
                    : JSON.parse(t.training_audience || '[]');
                  const modules = Array.isArray(t.modules_presented)
                    ? t.modules_presented
                    : JSON.parse(t.modules_presented || '[]');
                  return (
                    <div key={t.id} className="rounded-lg border border-[#E5E7EB] p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#0B304B]">
                          {formatDateBR(t.implementation_date)} • {t.implementer_name}
                        </span>
                        <span className="text-[#555D66]">
                          {t.trained_people_count} pessoa(s) treinada(s)
                        </span>
                      </div>
                      <p className="text-xs text-[#555D66]">
                        <strong>Participantes:</strong> {audience.join(', ') || 'Não informado'}
                        {t.training_audience_other ? ` (${t.training_audience_other})` : ''}
                      </p>
                      {modules.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {modules.map((m) => (
                            <span
                              key={m}
                              className="px-2 py-0.5 rounded bg-[#F5F6F8] border border-[#E5E7EB] text-[11px] text-[#0B304B]"
                            >
                              {m}
                            </span>
                          ))}
                        </div>
                      )}
                      {t.training_description && (
                        <p className="text-xs text-[#0B304B]">{t.training_description}</p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === 'appointments' && (
            <div className="space-y-3">
              {appointments.length === 0 ? (
                <p className="text-sm text-[#555D66] text-center py-6">
                  Nenhum agendamento vinculado a este cliente.
                </p>
              ) : (
                appointments.map((apt) => (
                  <div
                    key={apt.id}
                    className="rounded-lg border border-[#E5E7EB] p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#0B304B]">{apt.title}</p>
                      <p className="text-xs text-[#555D66] mt-0.5">
                        {formatDateBR(apt.appointment_date)} • {apt.start_time} às {apt.end_time} •{' '}
                        {apt.implementer_name} ({apt.attendance_type})
                      </p>
                    </div>
                    <StatusBadge status={apt.status} />
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
