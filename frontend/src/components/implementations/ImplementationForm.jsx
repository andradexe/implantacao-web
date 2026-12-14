import { useEffect, useState } from 'react';
import {
  Building2,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  GraduationCap,
  Layers,
  Save,
  Search,
  X,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { FloatingInput, FloatingSelect, FloatingTextarea } from '../ui/FloatingField';
import { api } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { isValidCnpj, maskCnpj, maskPhone, normalizeDigits } from '../../utils/cnpj';
import { DATACAIXA_MODULE_GROUPS, PLANS, SEGMENTS, todayISO, UF_LIST } from '../../utils/formatters';

const AUDIENCE_OPTIONS = ['Proprietário', 'Gerente', 'Funcionário', 'Outro'];

function YesNoToggle({ label, value, onChange }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-[#555D66]">{label}</span>
      <div className="inline-flex rounded-md border border-[#D9DDE2] bg-[#F5F6F8] p-0.5 w-fit">
        <button
          type="button"
          onClick={() => onChange(true)}
          className={`px-3.5 py-1.5 rounded text-xs font-medium transition-colors ${
            value ? 'bg-[#0B304B] text-white shadow-sm' : 'text-[#555D66] hover:text-[#0B304B]'
          }`}
        >
          Sim
        </button>
        <button
          type="button"
          onClick={() => onChange(false)}
          className={`px-3.5 py-1.5 rounded text-xs font-medium transition-colors ${
            !value ? 'bg-white text-[#0B304B] shadow-sm border border-[#E5E7EB]' : 'text-[#555D66] hover:text-[#0B304B]'
          }`}
        >
          Não
        </button>
      </div>
    </div>
  );
}

export function ImplementationForm({
  initialData = null,
  preselectedClientId = null,
  preselectedAppointment = null,
  onSaved,
  onCancel,
}) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [clients, setClients] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedClientId, setSelectedClientId] = useState('');
  const [clientData, setClientData] = useState({
    cnpj: '',
    razao_social: '',
    nome_fantasia: '',
    segment: 'RESTAURANTE',
    plan: 'Básico',
    city: '',
    state: 'SP',
    contact_name: '',
    contact_phone: '',
  });

  const [form, setForm] = useState({
    implementation_date: todayISO(),
    start_time: '09:00',
    end_time: '11:00',
    implementer_id: user?.id || '',
    attendance_type: 'remoto',
    status: 'concluido',
    operation_description: '',
    training_done: true,
    training_audience: ['Proprietário'],
    training_audience_other: '',
    trained_people_count: 1,
    modules_presented: ['PDV: Controle de caixa'],
    training_description: '',
    training_notes: '',
    client_delayed: false,
    implementer_delayed: false,
    delay_reason: '',
    had_reschedule: false,
    reschedule_count: 1,
    reschedule_reason: '',
    completed: true,
    client_able_to_use: true,
    has_pending_issues: false,
    pending_description: '',
    general_notes: '',
    appointment_id: null,
  });

  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([api.get('/clients'), api.get('/users')]).then(([cRes, uRes]) => {
      setClients(cRes.clients || []);
      setUsers(uRes.users || []);
    });
  }, []);

  useEffect(() => {
    if (initialData) {
      setSelectedClientId(String(initialData.client_id));
      setClientData({
        cnpj: maskCnpj(initialData.client_cnpj || ''),
        razao_social: initialData.client_razao_social || '',
        nome_fantasia: initialData.client_nome_fantasia || '',
        segment: initialData.client_segment || 'RESTAURANTE',
        plan: initialData.client_plan || 'Básico',
        city: initialData.client_city || '',
        state: initialData.client_state || 'SP',
        contact_name: initialData.client_contact_name || '',
        contact_phone: maskPhone(initialData.client_contact_phone || ''),
      });
      setForm({
        implementation_date: initialData.implementation_date || todayISO(),
        start_time: initialData.start_time || '09:00',
        end_time: initialData.end_time || '11:00',
        implementer_id: initialData.implementer_id || user?.id || '',
        attendance_type: initialData.attendance_type || 'remoto',
        status: initialData.status || 'concluido',
        operation_description: initialData.operation_description || '',
        training_done: Boolean(initialData.training_done),
        training_audience: initialData.training_audience || [],
        training_audience_other: initialData.training_audience_other || '',
        trained_people_count: initialData.trained_people_count || 0,
        modules_presented: initialData.modules_presented || [],
        training_description: initialData.training_description || '',
        training_notes: initialData.training_notes || '',
        client_delayed: Boolean(initialData.client_delayed),
        implementer_delayed: Boolean(initialData.implementer_delayed),
        delay_reason: initialData.delay_reason || '',
        had_reschedule: Boolean(initialData.had_reschedule),
        reschedule_count: initialData.reschedule_count || 1,
        reschedule_reason: initialData.reschedule_reason || '',
        completed: Boolean(initialData.completed),
        client_able_to_use: Boolean(initialData.client_able_to_use),
        has_pending_issues: Boolean(initialData.has_pending_issues),
        pending_description: initialData.pending_description || '',
        general_notes: initialData.general_notes || '',
        appointment_id: initialData.appointment_id || null,
      });
    }
  }, [initialData, user?.id]);

  useEffect(() => {
    if (!clients.length) return;
    const targetId = preselectedAppointment?.client_id || preselectedClientId;
    if (targetId && !initialData) {
      const found = clients.find((c) => String(c.id) === String(targetId));
      if (found) applyExistingClient(found);
    }
    if (preselectedAppointment && !initialData) {
      setForm((prev) => ({
        ...prev,
        implementation_date: preselectedAppointment.appointment_date || prev.implementation_date,
        start_time: preselectedAppointment.start_time || prev.start_time,
        end_time: preselectedAppointment.end_time || prev.end_time,
        implementer_id: preselectedAppointment.implementer_id || prev.implementer_id,
        attendance_type: preselectedAppointment.attendance_type || prev.attendance_type,
        operation_description: preselectedAppointment.description || prev.operation_description,
        had_reschedule: Number(preselectedAppointment.reschedule_count || 0) > 0,
        reschedule_count: Math.max(1, Number(preselectedAppointment.reschedule_count || 1)),
        reschedule_reason: preselectedAppointment.reschedule_reason || '',
        appointment_id: preselectedAppointment.id,
      }));
    }
  }, [clients, preselectedClientId, preselectedAppointment, initialData]);

  function applyExistingClient(c) {
    setSelectedClientId(String(c.id));
    setClientData({
      cnpj: maskCnpj(c.cnpj),
      razao_social: c.razao_social,
      nome_fantasia: c.nome_fantasia,
      segment: c.segment,
      plan: c.plan || 'Básico',
      city: c.city,
      state: c.state,
      contact_name: c.contact_name,
      contact_phone: maskPhone(c.contact_phone),
    });
    setErrors((prev) => ({ ...prev, cnpj: undefined }));
  }

  async function handleCnpjChange(raw) {
    const masked = maskCnpj(raw);
    setClientData((prev) => ({ ...prev, cnpj: masked }));
    setSelectedClientId('');

    const digits = normalizeDigits(masked);
    if (digits.length === 14 && isValidCnpj(digits)) {
      const localMatch = clients.find((c) => c.cnpj === digits);
      if (localMatch) {
        applyExistingClient(localMatch);
        showToast(`Cliente localizado pelo CNPJ: ${localMatch.nome_fantasia}`, 'info');
      }
    }
  }

  function toggleArrayItem(field, value) {
    setForm((prev) => {
      const list = prev[field];
      const exists = list.includes(value);
      return {
        ...prev,
        [field]: exists ? list.filter((item) => item !== value) : [...list, value],
      };
    });
  }

  function validate() {
    const next = {};
    if (!selectedClientId) {
      if (!isValidCnpj(clientData.cnpj)) next.cnpj = 'Informe um CNPJ válido (14 dígitos).';
      if (!clientData.razao_social.trim()) next.razao_social = 'Razão social obrigatória.';
      if (!clientData.nome_fantasia.trim()) next.nome_fantasia = 'Nome fantasia obrigatório.';
      if (!clientData.city.trim()) next.city = 'Cidade obrigatória.';
      if (!clientData.contact_name.trim()) next.contact_name = 'Contato obrigatório.';
      if (!clientData.contact_phone.trim()) next.contact_phone = 'Telefone obrigatório.';
    }
    if (!form.implementation_date) next.implementation_date = 'Data obrigatória.';
    if (!form.start_time || !form.end_time || form.end_time <= form.start_time) {
      next.end_time = 'Horário de término deve ser maior que o início.';
    }
    if (!form.implementer_id) next.implementer_id = 'Selecione o implantador.';
    if (form.training_done && form.training_audience.includes('Outro') && !form.training_audience_other.trim()) {
      next.training_audience_other = 'Especifique quem participou do treinamento.';
    }
    if (form.has_pending_issues && !form.pending_description.trim()) {
      next.pending_description = 'Descreva a pendência identificada.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) {
      showToast('Verifique os campos obrigatórios destacados.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        client_id: selectedClientId ? Number(selectedClientId) : undefined,
        client: selectedClientId ? undefined : clientData,
      };

      const res = initialData
        ? await api.put(`/implementations/${initialData.id}`, payload)
        : await api.post('/implementations', payload);

      showToast(
        initialData
          ? 'Implantação atualizada com sucesso!'
          : 'Implantação registrada com sucesso!'
      );
      onSaved?.(res.implementation);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Navegação rápida entre seções (estilo abas Datacaixa) */}
      <div className="flex flex-wrap items-center gap-2 bg-white rounded-[10px] border border-[#E5E7EB] p-2.5 shadow-card sticky top-16 z-20">
        {[
          { id: 'sec-cliente', label: 'A. Cliente', icon: Building2 },
          { id: 'sec-implantacao', label: 'B. Implantação', icon: ClipboardList },
          { id: 'sec-treinamento', label: 'C. Treinamento', icon: GraduationCap },
          { id: 'sec-pontualidade', label: 'D. Pontualidade', icon: Clock },
          { id: 'sec-conclusao', label: 'E. Avaliação e Conclusão', icon: CheckCircle2 },
        ].map((item, idx) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToSection(item.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                idx === 0
                  ? 'bg-[#0B304B] text-white'
                  : 'text-[#555D66] hover:bg-[#F5F6F8] hover:text-[#0B304B]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* A. Identificação do cliente */}
      <div id="sec-cliente" className="scroll-mt-32">
        <Card
          title="A. Identificação do Cliente"
          subtitle="Selecione um estabelecimento já cadastrado ou informe o CNPJ para vincular/cadastrar automaticamente"
          icon={Building2}
        >
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FloatingSelect
                label="Selecionar Cliente Existente (opcional)"
                value={selectedClientId}
                onChange={(e) => {
                  const id = e.target.value;
                  if (!id) {
                    setSelectedClientId('');
                    return;
                  }
                  const found = clients.find((c) => String(c.id) === id);
                  if (found) applyExistingClient(found);
                }}
              >
                <option value="">+ Cadastrar / Buscar por CNPJ abaixo</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome_fantasia} — {c.cnpj_formatted}
                  </option>
                ))}
              </FloatingSelect>

              <div className="relative">
                <FloatingInput
                  label="CNPJ"
                  required
                  value={clientData.cnpj}
                  onChange={(e) => handleCnpjChange(e.target.value)}
                  placeholder="00.000.000/0000-00"
                  error={errors.cnpj}
                  disabled={Boolean(initialData)}
                />
                <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <FloatingInput
                label="Razão Social"
                required
                value={clientData.razao_social}
                onChange={(e) => setClientData({ ...clientData, razao_social: e.target.value })}
                error={errors.razao_social}
                disabled={Boolean(selectedClientId)}
              />
              <FloatingInput
                label="Nome Fantasia"
                required
                value={clientData.nome_fantasia}
                onChange={(e) => setClientData({ ...clientData, nome_fantasia: e.target.value })}
                error={errors.nome_fantasia}
                disabled={Boolean(selectedClientId)}
              />
              <FloatingSelect
                label="Segmento do Estabelecimento"
                required
                value={clientData.segment}
                onChange={(e) => setClientData({ ...clientData, segment: e.target.value })}
                disabled={Boolean(selectedClientId)}
              >
                {SEGMENTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </FloatingSelect>
              <FloatingSelect
                label="Plano"
                required
                value={clientData.plan}
                onChange={(e) => setClientData({ ...clientData, plan: e.target.value })}
                disabled={Boolean(selectedClientId)}
              >
                {PLANS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </FloatingSelect>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <FloatingInput
                label="Cidade"
                required
                value={clientData.city}
                onChange={(e) => setClientData({ ...clientData, city: e.target.value })}
                error={errors.city}
                disabled={Boolean(selectedClientId)}
              />
              <FloatingSelect
                label="UF"
                required
                value={clientData.state}
                onChange={(e) => setClientData({ ...clientData, state: e.target.value })}
                disabled={Boolean(selectedClientId)}
              >
                {UF_LIST.map((uf) => (
                  <option key={uf} value={uf}>
                    {uf}
                  </option>
                ))}
              </FloatingSelect>
              <FloatingInput
                label="Contato Responsável"
                required
                value={clientData.contact_name}
                onChange={(e) => setClientData({ ...clientData, contact_name: e.target.value })}
                error={errors.contact_name}
                disabled={Boolean(selectedClientId)}
              />
              <FloatingInput
                label="Telefone de Contato"
                required
                value={clientData.contact_phone}
                onChange={(e) =>
                  setClientData({ ...clientData, contact_phone: maskPhone(e.target.value) })
                }
                error={errors.contact_phone}
                disabled={Boolean(selectedClientId)}
              />
            </div>
          </div>
        </Card>
      </div>

      {/* B. Informações da implantação */}
      <div id="sec-implantacao" className="scroll-mt-32">
        <Card title="B. Informações da Implantação" icon={ClipboardList}>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <FloatingInput
                label="Data da Implantação"
                type="date"
                required
                value={form.implementation_date}
                onChange={(e) => setForm({ ...form, implementation_date: e.target.value })}
                error={errors.implementation_date}
              />
              <FloatingInput
                label="Horário de Início"
                type="time"
                required
                value={form.start_time}
                onChange={(e) => setForm({ ...form, start_time: e.target.value })}
              />
              <FloatingInput
                label="Horário de Término"
                type="time"
                required
                value={form.end_time}
                onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                error={errors.end_time}
              />
              <FloatingSelect
                label="Implantador Responsável"
                required
                value={form.implementer_id}
                onChange={(e) => setForm({ ...form, implementer_id: e.target.value })}
                error={errors.implementer_id}
              >
                <option value="">Selecione...</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </FloatingSelect>
              <FloatingSelect
                label="Tipo de Atendimento"
                required
                value={form.attendance_type}
                onChange={(e) => setForm({ ...form, attendance_type: e.target.value })}
              >
                <option value="remoto">Remoto</option>
                <option value="presencial">Presencial</option>
              </FloatingSelect>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FloatingSelect
                label="Situação da Implantação"
                required
                value={form.status}
                onChange={(e) => {
                  const nextStatus = e.target.value;
                  setForm({
                    ...form,
                    status: nextStatus,
                    completed: nextStatus === 'concluido',
                  });
                }}
              >
                <option value="agendado">Agendado</option>
                <option value="em_andamento">Em andamento</option>
                <option value="concluido">Concluído</option>
                <option value="pendente">Pendente</option>
                <option value="cancelado">Cancelado</option>
              </FloatingSelect>

              <FloatingTextarea
                label="Descrição Geral da Operação do Cliente"
                className="md:col-span-2"
                rows={2}
                value={form.operation_description}
                onChange={(e) => setForm({ ...form, operation_description: e.target.value })}
                placeholder="Ex: Restaurante com 3 PDVs, Datacaixa Garçom, impressora na cozinha e delivery..."
              />
            </div>
          </div>
        </Card>
      </div>

      {/* C. Treinamento */}
      <div id="sec-treinamento" className="scroll-mt-32">
        <Card title="C. Treinamento Ministrado" icon={GraduationCap}>
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-6">
              <YesNoToggle
                label="Treinamento realizado?"
                value={form.training_done}
                onChange={(val) => setForm({ ...form, training_done: val })}
              />

              {form.training_done && (
                <FloatingInput
                  label="Qtd. Pessoas Treinadas"
                  type="number"
                  min={0}
                  className="w-44"
                  value={form.trained_people_count}
                  onChange={(e) => setForm({ ...form, trained_people_count: Number(e.target.value) })}
                />
              )}
            </div>

            {form.training_done && (
              <>
                <div>
                  <span className="block text-xs font-medium text-[#555D66] mb-2">
                    Com quem o treinamento foi realizado?
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {AUDIENCE_OPTIONS.map((opt) => {
                      const active = form.training_audience.includes(opt);
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => toggleArrayItem('training_audience', opt)}
                          className={`px-3 py-1.5 rounded-md border text-xs font-medium transition-colors ${
                            active
                              ? 'bg-[#0B304B] text-white border-[#0B304B]'
                              : 'bg-white text-[#555D66] border-[#D9DDE2] hover:border-[#0B304B]'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {form.training_audience.includes('Outro') && (
                  <FloatingInput
                    label="Especifique quem participou do treinamento"
                    required
                    value={form.training_audience_other}
                    onChange={(e) =>
                      setForm({ ...form, training_audience_other: e.target.value })
                    }
                    error={errors.training_audience_other}
                    placeholder="Ex: Contador, consultor externo, supervisor..."
                  />
                )}

                <div className="rounded-xl border border-[#D9DDE2] bg-[#F8FAFC] p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5E7EB]">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-[#0B304B] text-white flex items-center justify-center shrink-0">
                        <Layers className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-[#0B304B]">
                          Principais módulos / funcionalidades apresentados
                        </h4>
                        <p className="text-xs text-[#555D66]">
                          Selecione os recursos abordados no treinamento por área do sistema
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center rounded-full bg-orange-50 border border-orange-200 px-3 py-1 text-xs font-semibold text-[#C25E0A]">
                      {form.modules_presented.length} selecionado(s)
                    </span>
                  </div>

                  <div className="space-y-4">
                    {DATACAIXA_MODULE_GROUPS.map((group) => {
                      const selectedCount = group.items.filter((item) =>
                        form.modules_presented.includes(`${group.key}: ${item}`)
                      ).length;

                      return (
                        <div
                          key={group.key}
                          className="rounded-lg border border-[#E5E7EB] bg-white p-4 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-[#0B304B] tracking-tight">
                              {group.title}
                            </span>
                            <span
                              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                                selectedCount > 0
                                  ? 'bg-[#0B304B] text-white'
                                  : 'bg-[#F5F6F8] text-[#555D66]'
                              }`}
                            >
                              {selectedCount} / {group.items.length}
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {group.items.map((item) => {
                              const scopedValue = `${group.key}: ${item}`;
                              const active = form.modules_presented.includes(scopedValue);
                              return (
                                <button
                                  key={scopedValue}
                                  type="button"
                                  onClick={() => toggleArrayItem('modules_presented', scopedValue)}
                                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-[13px] transition-all ${
                                    active
                                      ? 'bg-orange-50 text-[#C25E0A] border-[#F47A16] font-semibold shadow-sm'
                                      : 'bg-[#F5F6F8] text-[#555D66] border-[#D9DDE2] hover:border-[#0B304B] hover:text-[#0B304B] hover:bg-white'
                                  }`}
                                >
                                  {active && <Check className="w-3.5 h-3.5 text-[#F47A16] shrink-0" />}
                                  <span>{item}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FloatingTextarea
                    label="Descrição do Treinamento"
                    rows={3}
                    value={form.training_description}
                    onChange={(e) => setForm({ ...form, training_description: e.target.value })}
                    placeholder="Detalhe os fluxos práticos ensinados durante a sessão..."
                  />
                  <FloatingTextarea
                    label="Observações Relevantes do Treinamento"
                    rows={3}
                    value={form.training_notes}
                    onChange={(e) => setForm({ ...form, training_notes: e.target.value })}
                    placeholder="Dificuldades da equipe, pontos que exigem acompanhamento..."
                  />
                </div>
              </>
            )}
          </div>
        </Card>
      </div>

      {/* D. Pontualidade e remarcações */}
      <div id="sec-pontualidade" className="scroll-mt-32">
        <Card title="D. Pontualidade e Remarcações" icon={Clock}>
          <div className="space-y-4">
            <div className="flex flex-wrap gap-8">
              <YesNoToggle
                label="O cliente atrasou?"
                value={form.client_delayed}
                onChange={(val) => setForm({ ...form, client_delayed: val })}
              />
              <YesNoToggle
                label="Houve atraso por parte do implantador?"
                value={form.implementer_delayed}
                onChange={(val) => setForm({ ...form, implementer_delayed: val })}
              />
              <YesNoToggle
                label="Houve remarcação?"
                value={form.had_reschedule}
                onChange={(val) => setForm({ ...form, had_reschedule: val })}
              />
            </div>

            {(form.client_delayed || form.implementer_delayed) && (
              <FloatingInput
                label="Motivo do Atraso"
                value={form.delay_reason}
                onChange={(e) => setForm({ ...form, delay_reason: e.target.value })}
                placeholder="Descreva o motivo e duração aproximada do atraso..."
              />
            )}

            {form.had_reschedule && (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <FloatingInput
                  label="Qtd. de Remarcações"
                  type="number"
                  min={1}
                  value={form.reschedule_count}
                  onChange={(e) => setForm({ ...form, reschedule_count: Number(e.target.value) })}
                />
                <FloatingInput
                  label="Motivo da Remarcação"
                  className="sm:col-span-3"
                  value={form.reschedule_reason}
                  onChange={(e) => setForm({ ...form, reschedule_reason: e.target.value })}
                  placeholder="Ex: Falta de certificado digital, internet indisponível, solicitação do cliente..."
                />
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* E. Avaliação e conclusão */}
      <div id="sec-conclusao" className="scroll-mt-32">
        <Card title="E. Avaliação e Conclusão" icon={CheckCircle2}>
          <div className="space-y-4">
            <div className="flex flex-wrap gap-8">
              <YesNoToggle
                label="Implantação concluída?"
                value={form.completed}
                onChange={(val) =>
                  setForm({
                    ...form,
                    completed: val,
                    status: val ? 'concluido' : form.has_pending_issues ? 'pendente' : 'em_andamento',
                  })
                }
              />
              <YesNoToggle
                label="Ficou alguma pendência?"
                value={form.has_pending_issues}
                onChange={(val) =>
                  setForm({
                    ...form,
                    has_pending_issues: val,
                    status: val && !form.completed ? 'pendente' : form.status,
                  })
                }
              />
            </div>

            {form.has_pending_issues && (
              <FloatingTextarea
                label="Descrição das Pendências"
                required
                rows={2}
                value={form.pending_description}
                onChange={(e) => setForm({ ...form, pending_description: e.target.value })}
                error={errors.pending_description}
                placeholder="Informe o que falta configurar ou aguardar do cliente/contabilidade..."
              />
            )}

            <FloatingTextarea
              label="Observações Gerais do Implantador"
              rows={3}
              value={form.general_notes}
              onChange={(e) => setForm({ ...form, general_notes: e.target.value })}
              placeholder="Anotações importantes para o histórico deste atendimento..."
            />
          </div>
        </Card>
      </div>

      {/* Barra de ações final */}
      <div className="flex items-center justify-end gap-3 bg-white rounded-[10px] border border-[#E5E7EB] px-5 py-4 shadow-card">
        <Button variant="outline" onClick={onCancel} disabled={saving}>
          <X className="w-4 h-4" />
          Cancelar
        </Button>
        <Button type="submit" disabled={saving}>
          <Save className="w-4 h-4" />
          {saving ? 'Salvando Registro...' : initialData ? 'Salvar Alterações' : 'Registrar Implantação'}
        </Button>
      </div>
    </form>
  );
}
