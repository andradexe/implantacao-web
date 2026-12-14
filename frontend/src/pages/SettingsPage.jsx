import { useEffect, useState } from 'react';
import { KeyRound, Plus, Shield, UserCheck, Users } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { FloatingInput, FloatingSelect } from '../components/ui/FloatingField';
import { Modal } from '../components/ui/Modal';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { api } from '../services/api';
import { maskPhone } from '../utils/cnpj';

const COLOR_OPTIONS = [
  { label: 'Azul Escuro', value: '#0B304B' },
  { label: 'Laranja', value: '#F47A16' },
  { label: 'Verde', value: '#0D9488' },
  { label: 'Azul', value: '#2563EB' },
  { label: 'Roxo', value: '#6366F1' },
];

export function SettingsPage() {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    color_hex: user?.color_hex || '#0B304B',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPass, setSavingPass] = useState(false);

  const [team, setTeam] = useState([]);
  const [newUserModal, setNewUserModal] = useState(false);
  const [newUser, setNewUser] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    role: 'implantador',
    color_hex: '#2563EB',
    phone: '',
  });

  useEffect(() => {
    loadTeam();
  }, []);

  async function loadTeam() {
    try {
      const res = await api.get('/users?includeInactive=true');
      setTeam(res.users || []);
    } catch {
      // ignored
    }
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.put(`/users/${user.id}`, profile);
      updateUser(res.user);
      await loadTeam();
      showToast('Perfil atualizado com sucesso!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      showToast('A confirmação da nova senha não confere.', 'error');
      return;
    }
    setSavingPass(true);
    try {
      await api.put('/auth/password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast('Senha alterada com sucesso!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingPass(false);
    }
  }

  async function handleCreateUser(e) {
    e.preventDefault();
    try {
      await api.post('/users', newUser);
      showToast('Novo membro adicionado à equipe!');
      setNewUserModal(false);
      setNewUser({
        name: '',
        username: '',
        email: '',
        password: '',
        role: 'implantador',
        color_hex: '#2563EB',
        phone: '',
      });
      loadTeam();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function toggleUserActive(member) {
    try {
      await api.put(`/users/${member.id}`, { is_active: !member.is_active });
      showToast(member.is_active ? 'Usuário desativado.' : 'Usuário reativado.');
      loadTeam();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-lg text-[#555D66]">
          Sistema / <span className="font-bold text-[#0B304B]">Configurações</span>
        </p>
        <p className="text-xs text-[#555D66] mt-0.5">
          Gerencie seu perfil de implantador, senha e equipe cadastrada.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card title="Meu Perfil de Implantador" icon={UserCheck}>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <FloatingInput
              label="Nome Completo"
              required
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
            />
            <FloatingInput
              label="E-mail Corporativo"
              type="email"
              required
              value={profile.email}
              onChange={(e) => setProfile({ ...profile, email: e.target.value })}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FloatingInput
                label="Telefone / WhatsApp"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: maskPhone(e.target.value) })}
              />
              <FloatingSelect
                label="Cor na Agenda"
                value={profile.color_hex}
                onChange={(e) => setProfile({ ...profile, color_hex: e.target.value })}
              >
                {COLOR_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </FloatingSelect>
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={savingProfile}>
                {savingProfile ? 'Salvando...' : 'Salvar Perfil'}
              </Button>
            </div>
          </form>
        </Card>

        <Card title="Alterar Senha de Acesso" icon={KeyRound}>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <FloatingInput
              label="Senha Atual"
              type="password"
              required
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
            />
            <FloatingInput
              label="Nova Senha (mín. 6 caracteres)"
              type="password"
              required
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
            />
            <FloatingInput
              label="Confirmar Nova Senha"
              type="password"
              required
              value={passwords.confirmPassword}
              onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
            />
            <div className="flex justify-end">
              <Button type="submit" variant="secondary" disabled={savingPass}>
                {savingPass ? 'Alterando...' : 'Atualizar Senha'}
              </Button>
            </div>
          </form>
        </Card>
      </div>

      <Card
        title="Equipe de Implantação"
        subtitle="Estrutura preparada para múltiplos implantadores e níveis de permissão"
        icon={Users}
        action={
          user?.role === 'supervisor' && (
            <Button size="sm" onClick={() => setNewUserModal(true)}>
              <Plus className="w-4 h-4" />
              Adicionar Implantador
            </Button>
          )
        }
      >
        <div className="overflow-x-auto rounded-lg border border-[#E5E7EB]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-[11px] font-semibold uppercase tracking-wider text-[#555D66]">
                <th className="py-3 px-4">Profissional</th>
                <th className="py-3 px-4">Usuário</th>
                <th className="py-3 px-4">E-mail</th>
                <th className="py-3 px-4">Perfil</th>
                <th className="py-3 px-4">Status</th>
                {user?.role === 'supervisor' && <th className="py-3 px-4 text-right">Ações</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F3F5] text-sm">
              {team.map((m) => (
                <tr key={m.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: m.color_hex }}
                      />
                      <span className="font-semibold text-[#0B304B]">{m.name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs text-[#555D66]">{m.username}</td>
                  <td className="py-3 px-4 text-xs text-[#555D66]">{m.email}</td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F6F8] border border-[#E5E7EB] px-2.5 py-0.5 text-[11px] font-medium text-[#0B304B] capitalize">
                      <Shield className="w-3 h-3 text-[#F47A16]" />
                      {m.role}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        m.is_active
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-500 border border-slate-200'
                      }`}
                    >
                      {m.is_active ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  {user?.role === 'supervisor' && (
                    <td className="py-3 px-4 text-right">
                      {m.id !== user.id && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => toggleUserActive(m)}
                        >
                          {m.is_active ? 'Desativar' : 'Ativar'}
                        </Button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={newUserModal}
        onClose={() => setNewUserModal(false)}
        title="Novo Implantador"
        subtitle="Cadastre um novo implantador, supervisor ou gestor no sistema."
        footer={
          <>
            <Button variant="outline" onClick={() => setNewUserModal(false)}>
              Cancelar
            </Button>
            <Button onClick={handleCreateUser}>Cadastrar Usuário</Button>
          </>
        }
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FloatingInput
              label="Nome Completo"
              required
              value={newUser.name}
              onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
            />
            <FloatingInput
              label="Usuário de Login"
              required
              value={newUser.username}
              onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FloatingInput
              label="E-mail"
              type="email"
              required
              value={newUser.email}
              onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
            />
            <FloatingInput
              label="Senha Inicial"
              type="password"
              required
              value={newUser.password}
              onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FloatingSelect
              label="Nível de Permissão"
              value={newUser.role}
              onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
            >
              <option value="implantador">Implantador</option>
              <option value="supervisor">Supervisor</option>
              <option value="gestor">Gestor</option>
            </FloatingSelect>
            <FloatingSelect
              label="Cor na Agenda"
              value={newUser.color_hex}
              onChange={(e) => setNewUser({ ...newUser, color_hex: e.target.value })}
            >
              {COLOR_OPTIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </FloatingSelect>
            <FloatingInput
              label="Telefone"
              value={newUser.phone}
              onChange={(e) => setNewUser({ ...newUser, phone: maskPhone(e.target.value) })}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
