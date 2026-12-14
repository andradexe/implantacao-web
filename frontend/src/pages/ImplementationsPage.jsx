import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardCheck, Edit3, Eye, Plus, Search, Trash2 } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/StatusBadge';
import { FloatingInput, FloatingSelect } from '../components/ui/FloatingField';
import { ImplementationDetailModal } from '../components/implementations/ImplementationDetailModal';
import { api } from '../services/api';
import { useToast } from '../contexts/ToastContext';
import { formatDateBR, formatDuration, SEGMENTS } from '../utils/formatters';

export function ImplementationsPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [rows, setRows] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: '',
    implementer_id: 'todos',
    segment: 'todos',
    status: 'todos',
    attendance_type: 'todos',
    start_date: '',
    end_date: '',
  });

  const [detailId, setDetailId] = useState(null);

  useEffect(() => {
    api.get('/users').then((res) => setUsers(res.users || []));
  }, []);

  const loadImplementations = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => {
        if (v && v !== 'todos') params.set(k, v);
      });
      const res = await api.get(`/implementations?${params.toString()}`);
      setRows(res.implementations || []);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const t = setTimeout(loadImplementations, 200);
    return () => clearTimeout(t);
  }, [loadImplementations]);

  async function handleDelete(item) {
    if (!window.confirm(`Deseja realmente excluir o registro de ${item.client_nome_fantasia}?`)) {
      return;
    }
    try {
      await api.delete(`/implementations/${item.id}`);
      showToast('Registro excluído com sucesso.');
      loadImplementations();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-lg text-[#555D66]">
            Operação / <span className="font-bold text-[#0B304B]">Implantações</span>
          </p>
          <p className="text-xs text-[#555D66] mt-0.5">
            Consulte, filtre e registre todas as implantações e treinamentos realizados pela equipe.
          </p>
        </div>

        <Button onClick={() => navigate('/implantacoes/nova')}>
          <Plus className="w-4 h-4" />
          Nova Implantação
        </Button>
      </div>

      <Card>
        {/* Filtros completos */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
          <div className="sm:col-span-2 relative">
            <FloatingInput
              label="Buscar Cliente ou CNPJ"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="Nome fantasia, razão social ou CNPJ..."
              inputClassName="pr-10"
            />
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
          </div>

          <FloatingSelect
            label="Implantador"
            value={filters.implementer_id}
            onChange={(e) => setFilters({ ...filters, implementer_id: e.target.value })}
          >
            <option value="todos">Todos os implantadores</option>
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

          <FloatingSelect
            label="Situação"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          >
            <option value="todos">Todas as situações</option>
            <option value="concluido">Concluído</option>
            <option value="em_andamento">Em andamento</option>
            <option value="pendente">Pendente</option>
            <option value="agendado">Agendado</option>
            <option value="cancelado">Cancelado</option>
          </FloatingSelect>

          <FloatingSelect
            label="Atendimento"
            value={filters.attendance_type}
            onChange={(e) => setFilters({ ...filters, attendance_type: e.target.value })}
          >
            <option value="todos">Presencial e Remoto</option>
            <option value="presencial">Presencial</option>
            <option value="remoto">Remoto</option>
          </FloatingSelect>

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
        </div>

        <div className="overflow-x-auto rounded-lg border border-[#E5E7EB]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-[11px] font-semibold uppercase tracking-wider text-[#555D66]">
                <th className="py-3 px-4">Cliente</th>
                <th className="py-3 px-4">CNPJ</th>
                <th className="py-3 px-4">Data / Duração</th>
                <th className="py-3 px-4">Implantador</th>
                <th className="py-3 px-4">Tipo</th>
                <th className="py-3 px-4">Situação</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F3F5] text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-[#555D66]">
                    Carregando registros...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center">
                    <ClipboardCheck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-medium text-[#0B304B]">
                      Nenhuma implantação encontrada
                    </p>
                    <p className="text-xs text-[#555D66] mt-0.5">
                      Ajuste os filtros ou registre uma nova implantação.
                    </p>
                  </td>
                </tr>
              ) : (
                rows.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setDetailId(item.id)}
                    className="hover:bg-[#F8FAFC] cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#0B304B]">{item.client_nome_fantasia}</p>
                      <p className="text-xs text-[#555D66]">{item.client_segment}</p>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-[#0B304B] whitespace-nowrap">
                      {item.cnpj_formatted}
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      <p className="font-medium text-[#0B304B]">
                        {formatDateBR(item.implementation_date)}
                      </p>
                      <p className="text-[#555D66]">
                        {item.start_time}–{item.end_time} ({formatDuration(item.duration_minutes)})
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      <span className="inline-flex items-center gap-2 font-medium text-[#0B304B]">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: item.implementer_color }}
                        />
                        {item.implementer_name}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs capitalize text-[#555D66]">
                      {item.attendance_type}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={item.status} />
                    </td>
                    <td
                      className="py-3 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setDetailId(item.id)}
                          title="Visualizar detalhes"
                          className="p-1.5 rounded-md text-[#0B304B] hover:bg-slate-100"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/implantacoes/${item.id}/editar`)}
                          title="Editar registro"
                          className="p-1.5 rounded-md text-[#555D66] hover:text-[#0B304B] hover:bg-slate-100"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          title="Excluir registro"
                          className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <ImplementationDetailModal
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        implementationId={detailId}
        onEdit={(imp) => navigate(`/implantacoes/${imp.id}/editar`)}
      />
    </div>
  );
}
