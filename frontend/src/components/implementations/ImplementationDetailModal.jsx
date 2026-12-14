import { useEffect, useState } from 'react';
import { Edit3, History } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';
import { api } from '../../services/api';
import { formatDateBR, formatDateTimeBR, formatDuration } from '../../utils/formatters';

export function ImplementationDetailModal({ open, onClose, implementationId, onEdit }) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);

  useEffect(() => {
    if (!open || !implementationId) return;
    setLoading(true);
    api
      .get(`/implementations/${implementationId}`)
      .then((res) => setData(res))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [open, implementationId]);

  const imp = data?.implementation;
  const history = data?.history || [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={imp ? imp.client_nome_fantasia : 'Detalhes da Implantação'}
      subtitle={imp ? `${imp.client_razao_social} • CNPJ ${imp.cnpj_formatted}` : ''}
      maxWidth="max-w-3xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Fechar
          </Button>
          {imp && (
            <Button
              onClick={() => {
                onClose();
                onEdit?.(imp);
              }}
            >
              <Edit3 className="w-4 h-4" />
              Editar Registro
            </Button>
          )}
        </>
      }
    >
      {loading || !imp ? (
        <div className="py-12 text-center text-sm text-[#555D66]">Carregando detalhes...</div>
      ) : (
        <div className="space-y-5 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F5F6F8] border border-[#E5E7EB] rounded-lg p-4">
            <div className="space-y-1">
              <p className="text-xs text-[#555D66]">Data e Horário</p>
              <p className="font-semibold text-[#0B304B]">
                {formatDateBR(imp.implementation_date)} • {imp.start_time} às {imp.end_time} (
                {formatDuration(imp.duration_minutes)})
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-[#555D66]">Implantador</p>
              <div className="flex items-center gap-2 font-semibold text-[#0B304B]">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: imp.implementer_color }}
                />
                {imp.implementer_name}
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-[#555D66]">Situação</p>
              <StatusBadge status={imp.status} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-lg border border-[#E5E7EB] p-4 space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#555D66]">
                Operação & Atendimento
              </h4>
              <p className="text-xs">
                <strong>Segmento:</strong> {imp.client_segment} ({imp.client_city}/{imp.client_state})
              </p>
              <p className="text-xs">
                <strong>Plano:</strong> {imp.client_plan || 'Básico'}
              </p>
              <p className="text-xs capitalize">
                <strong>Atendimento:</strong> {imp.attendance_type}
              </p>
              <p className="text-xs">
                <strong>Contato:</strong> {imp.client_contact_name} ({imp.client_contact_phone})
              </p>
              {imp.operation_description && (
                <p className="text-xs text-[#0B304B] pt-1">{imp.operation_description}</p>
              )}
            </div>

            <div className="rounded-lg border border-[#E5E7EB] p-4 space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#555D66]">
                Treinamento
              </h4>
              <p className="text-xs">
                <strong>Realizado:</strong> {imp.training_done ? 'Sim' : 'Não'}
                {imp.training_done ? ` (${imp.trained_people_count} pessoas)` : ''}
              </p>
              {imp.training_done && (
                <>
                  <p className="text-xs">
                    <strong>Público:</strong> {(imp.training_audience || []).join(', ') || '-'}
                    {imp.training_audience_other ? ` (${imp.training_audience_other})` : ''}
                  </p>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {(imp.modules_presented || []).map((m) => (
                      <span
                        key={m}
                        className="px-2 py-0.5 rounded bg-[#F5F6F8] border border-[#E5E7EB] text-[11px] text-[#0B304B]"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                  {imp.training_description && (
                    <p className="text-xs text-[#555D66] pt-1">{imp.training_description}</p>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-lg border border-[#E5E7EB] p-4 space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#555D66]">
                Pontualidade e Remarcações
              </h4>
              <p className="text-xs">
                <strong>Atraso do cliente:</strong> {imp.client_delayed ? 'Sim' : 'Não'} •{' '}
                <strong>Atraso do implantador:</strong> {imp.implementer_delayed ? 'Sim' : 'Não'}
              </p>
              {imp.delay_reason && (
                <p className="text-xs text-[#555D66]">
                  <strong>Motivo atraso:</strong> {imp.delay_reason}
                </p>
              )}
              <p className="text-xs">
                <strong>Remarcações:</strong>{' '}
                {imp.had_reschedule ? `Sim (${imp.reschedule_count}x)` : 'Não'}
              </p>
              {imp.reschedule_reason && (
                <p className="text-xs text-[#555D66]">
                  <strong>Motivo remarcação:</strong> {imp.reschedule_reason}
                </p>
              )}
            </div>

            <div className="rounded-lg border border-[#E5E7EB] p-4 space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#555D66]">
                Avaliação Final
              </h4>
              <p className="text-xs">
                <strong>Concluída:</strong> {imp.completed ? 'Sim' : 'Não'}
              </p>
              <p className="text-xs">
                <strong>Pendências:</strong> {imp.has_pending_issues ? 'Sim' : 'Não'}
              </p>
              {imp.pending_description && (
                <p className="text-xs text-[#C25E0A] bg-orange-50 border border-orange-200 rounded p-2">
                  {imp.pending_description}
                </p>
              )}
              {imp.general_notes && (
                <p className="text-xs text-[#555D66]">{imp.general_notes}</p>
              )}
            </div>
          </div>

          {history.length > 0 && (
            <div className="rounded-lg border border-[#E5E7EB] p-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#555D66] flex items-center gap-1.5 mb-2.5">
                <History className="w-3.5 h-3.5" />
                Histórico do Registro
              </h4>
              <div className="space-y-1.5">
                {history.map((h) => (
                  <div key={h.id} className="text-xs text-[#555D66] flex items-center justify-between gap-2">
                    <span>
                      <strong className="text-[#0B304B] capitalize">{h.action}:</strong> {h.summary}{' '}
                      ({h.changed_by_name || 'Sistema'})
                    </span>
                    <span className="text-[11px] text-slate-400 shrink-0">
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
  );
}
