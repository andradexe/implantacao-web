import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { FloatingInput, FloatingSelect, FloatingTextarea } from '../ui/FloatingField';
import { Button } from '../ui/Button';
import { isValidCnpj, maskCnpj, maskPhone } from '../../utils/cnpj';
import { PLANS, SEGMENTS, UF_LIST } from '../../utils/formatters';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';

const EMPTY_CLIENT = {
  cnpj: '',
  razao_social: '',
  nome_fantasia: '',
  segment: 'RESTAURANTE',
  plan: 'Básico',
  city: '',
  state: 'SP',
  address: '',
  contact_name: '',
  contact_phone: '',
  contact_email: '',
  notes: '',
};

export function ClientModal({ open, onClose, client, onSaved }) {
  const { showToast } = useToast();
  const [form, setForm] = useState(EMPTY_CLIENT);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (client) {
      setForm({
        cnpj: maskCnpj(client.cnpj || ''),
        razao_social: client.razao_social || '',
        nome_fantasia: client.nome_fantasia || '',
        segment: client.segment || 'RESTAURANTE',
        plan: client.plan || 'Básico',
        city: client.city || '',
        state: client.state || 'SP',
        address: client.address || '',
        contact_name: client.contact_name || '',
        contact_phone: maskPhone(client.contact_phone || ''),
        contact_email: client.contact_email || '',
        notes: client.notes || '',
      });
    } else {
      setForm(EMPTY_CLIENT);
    }
  }, [open, client]);

  function validate() {
    const next = {};
    if (!isValidCnpj(form.cnpj)) next.cnpj = 'CNPJ inválido. Verifique os 14 dígitos.';
    if (!form.razao_social.trim()) next.razao_social = 'Informe a razão social.';
    if (!form.nome_fantasia.trim()) next.nome_fantasia = 'Informe o nome fantasia.';
    if (!form.city.trim()) next.city = 'Informe a cidade.';
    if (!form.state.trim()) next.state = 'UF obrigatória.';
    if (!form.contact_name.trim()) next.contact_name = 'Informe o contato responsável.';
    if (!form.contact_phone.trim()) next.contact_phone = 'Informe o telefone.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const res = client
        ? await api.put(`/clients/${client.id}`, form)
        : await api.post('/clients', form);
      showToast(client ? 'Cliente atualizado com sucesso!' : 'Cliente cadastrado com sucesso!');
      onSaved?.(res.client);
      onClose();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={client ? 'Editar Estabelecimento' : 'Novo Cliente'}
      subtitle="O CNPJ funciona como identificador único para evitar cadastros duplicados."
      maxWidth="max-w-2xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={saving}>
            {saving ? 'Salvando...' : client ? 'Salvar Alterações' : 'Cadastrar Cliente'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FloatingInput
            label="CNPJ"
            required
            value={form.cnpj}
            onChange={(e) => setForm({ ...form, cnpj: maskCnpj(e.target.value) })}
            placeholder="00.000.000/0000-00"
            error={errors.cnpj}
          />
          <FloatingSelect
            label="Segmento do Estabelecimento"
            required
            value={form.segment}
            onChange={(e) => setForm({ ...form, segment: e.target.value })}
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
            value={form.plan}
            onChange={(e) => setForm({ ...form, plan: e.target.value })}
          >
            {PLANS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </FloatingSelect>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FloatingInput
            label="Razão Social"
            required
            value={form.razao_social}
            onChange={(e) => setForm({ ...form, razao_social: e.target.value })}
            error={errors.razao_social}
          />
          <FloatingInput
            label="Nome Fantasia"
            required
            value={form.nome_fantasia}
            onChange={(e) => setForm({ ...form, nome_fantasia: e.target.value })}
            error={errors.nome_fantasia}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FloatingInput
            label="Cidade"
            required
            className="sm:col-span-2"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            error={errors.city}
          />
          <FloatingSelect
            label="UF"
            required
            value={form.state}
            onChange={(e) => setForm({ ...form, state: e.target.value })}
            error={errors.state}
          >
            {UF_LIST.map((uf) => (
              <option key={uf} value={uf}>
                {uf}
              </option>
            ))}
          </FloatingSelect>
        </div>

        <FloatingInput
          label="Endereço Completo"
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
          placeholder="Rua, número, bairro"
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FloatingInput
            label="Contato Responsável"
            required
            value={form.contact_name}
            onChange={(e) => setForm({ ...form, contact_name: e.target.value })}
            error={errors.contact_name}
          />
          <FloatingInput
            label="Telefone / WhatsApp"
            required
            value={form.contact_phone}
            onChange={(e) => setForm({ ...form, contact_phone: maskPhone(e.target.value) })}
            placeholder="(00) 00000-0000"
            error={errors.contact_phone}
          />
          <FloatingInput
            label="E-mail"
            type="email"
            value={form.contact_email}
            onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
          />
        </div>

        <FloatingTextarea
          label="Observações do Estabelecimento"
          rows={2}
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          placeholder="Detalhes técnicos, estrutura de caixas, equipamentos..."
        />
      </form>
    </Modal>
  );
}
