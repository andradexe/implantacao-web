import { useCallback, useEffect, useState } from 'react';
import { Building2, Edit3, Eye, Plus, Search } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { FloatingInput, FloatingSelect } from '../components/ui/FloatingField';
import { ClientModal } from '../components/clients/ClientModal';
import { ClientHistoryDrawer } from '../components/clients/ClientHistoryDrawer';
import { api } from '../services/api';
import { formatDateBR, PLAN_BADGE_CLASSES, PLANS, SEGMENTS } from '../utils/formatters';

export function ClientsPage() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [segment, setSegment] = useState('todos');
  const [plan, setPlan] = useState('todos');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [historyClientId, setHistoryClientId] = useState(null);

  const loadClients = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (segment !== 'todos') params.set('segment', segment);
      if (plan !== 'todos') params.set('plan', plan);
      const res = await api.get(`/clients?${params.toString()}`);
      setClients(res.clients || []);
    } finally {
      setLoading(false);
    }
  }, [search, segment, plan]);

  useEffect(() => {
    const timer = setTimeout(loadClients, 220);
    return () => clearTimeout(timer);
  }, [loadClients]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-lg text-[#555D66]">
            Cadastros / <span className="font-bold text-[#0B304B]">Clientes</span>
          </p>
          <p className="text-xs text-[#555D66] mt-0.5">
            Base unificada de estabelecimentos atendidos pela equipe Datacaixa.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingClient(null);
            setModalOpen(true);
          }}
        >
          <Plus className="w-4 h-4" />
          Novo Cliente
        </Button>
      </div>

      <Card>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-5">
          <div className="md:col-span-2 relative">
            <FloatingInput
              label="Pesquisar por Razão Social, Nome Fantasia, CNPJ ou Cidade"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Digite o nome ou CNPJ do estabelecimento..."
              inputClassName="pr-10"
            />
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
          </div>
          <FloatingSelect
            label="Segmento"
            value={segment}
            onChange={(e) => setSegment(e.target.value)}
          >
            <option value="todos">Todos os segmentos</option>
            {SEGMENTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </FloatingSelect>
          <FloatingSelect
            label="Plano"
            value={plan}
            onChange={(e) => setPlan(e.target.value)}
          >
            <option value="todos">Todos os planos</option>
            {PLANS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </FloatingSelect>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[#E5E7EB]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-[11px] font-semibold uppercase tracking-wider text-[#555D66]">
                <th className="py-3 px-4">Estabelecimento</th>
                <th className="py-3 px-4">CNPJ</th>
                <th className="py-3 px-4">Segmento</th>
                <th className="py-3 px-4">Plano</th>
                <th className="py-3 px-4">Cidade/UF</th>
                <th className="py-3 px-4">Contato</th>
                <th className="py-3 px-4 text-center">Implantações/Treinamentos</th>
                <th className="py-3 px-4 text-center">Agendados</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F3F5] text-sm">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-sm text-[#555D66]">
                    Carregando estabelecimentos...
                  </td>
                </tr>
              ) : clients.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center">
                    <Building2 className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-medium text-[#0B304B]">Nenhum cliente encontrado</p>
                    <p className="text-xs text-[#555D66] mt-0.5">
                      Ajuste os filtros ou cadastre um novo estabelecimento.
                    </p>
                  </td>
                </tr>
              ) : (
                clients.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#0B304B]">{c.nome_fantasia}</p>
                      <p className="text-xs text-[#555D66] truncate max-w-[230px]">
                        {c.razao_social}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-[#0B304B] whitespace-nowrap">
                      {c.cnpj_formatted}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#555D66]">{c.segment}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
                          PLAN_BADGE_CLASSES[c.plan] || PLAN_BADGE_CLASSES['Básico']
                        }`}
                      >
                        {c.plan || 'Básico'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#555D66] whitespace-nowrap">
                      {c.city}/{c.state}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <p className="font-medium text-[#0B304B]">{c.contact_name}</p>
                      <p className="text-[#555D66]">{c.contact_phone}</p>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center justify-center min-w-[26px] h-6 px-2 rounded-full bg-[#F5F6F8] text-xs font-semibold text-[#0B304B]">
                        {c.implementations_count}
                      </span>
                      {c.last_implementation_date && (
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          Últ: {formatDateBR(c.last_implementation_date)}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex items-center justify-center min-w-[26px] h-6 px-2 rounded-full text-xs font-semibold ${
                          c.upcoming_appointments_count > 0
                            ? 'bg-orange-50 text-[#F47A16]'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {c.upcoming_appointments_count}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setHistoryClientId(c.id)}
                          title="Visualizar histórico"
                          className="p-1.5 rounded-md text-[#0B304B] hover:bg-slate-100"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingClient(c);
                            setModalOpen(true);
                          }}
                          title="Editar cliente"
                          className="p-1.5 rounded-md text-[#555D66] hover:text-[#0B304B] hover:bg-slate-100"
                        >
                          <Edit3 className="w-4 h-4" />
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

      <ClientModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        client={editingClient}
        onSaved={loadClients}
      />

      <ClientHistoryDrawer
        open={Boolean(historyClientId)}
        onClose={() => setHistoryClientId(null)}
        clientId={historyClientId}
      />
    </div>
  );
}
