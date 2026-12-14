import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, LogIn, ShieldCheck } from 'lucide-react';
import { DatacaixaLogo } from '../components/ui/DatacaixaLogo';
import { FloatingInput } from '../components/ui/FloatingField';
import { Button } from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

const QUICK_USERS = [
  { label: 'Vinicius Andrade', login: 'vinicius' },
  { label: 'Rafael', login: 'rafael' },
  { label: 'Luis (Supervisor)', login: 'luis' },
];

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('Informe usuário ou e-mail e senha.');
      return;
    }

    setSubmitting(true);
    try {
      const loggedUser = await login(identifier.trim(), password);
      showToast(`Bem-vindo(a), ${loggedUser.name}!`);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Falha ao autenticar.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F6F8] flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-[430px]">
        <div className="bg-white rounded-xl border border-[#E5E7EB] shadow-card p-7 sm:p-8">
          <div className="flex flex-col items-center text-center mb-7">
            <DatacaixaLogo variant="full" />
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#F5F6F8] border border-[#E5E7EB] px-3 py-1 text-xs font-medium text-[#0B304B]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#F47A16]" />
              Gestão de Implantações e Agenda
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <FloatingInput
              label="Usuário ou E-mail"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="ex: vinicius ou vinicius@datacaixa.com.br"
              autoComplete="username"
            />

            <div className="relative">
              <FloatingInput
                label="Senha"
                required
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Digite sua senha"
                autoComplete="current-password"
                inputClassName="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3 top-3 text-slate-400 hover:text-[#0B304B]"
                tabIndex={-1}
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {error && (
              <div className="rounded-md bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700 font-medium">
                {error}
              </div>
            )}

            <Button type="submit" disabled={submitting} className="w-full h-11">
              <LogIn className="w-4 h-4" />
              {submitting ? 'Autenticando...' : 'Entrar no Sistema'}
            </Button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#F1F3F5]">
            <p className="text-[11px] font-medium text-[#555D66] flex items-center gap-1.5 mb-2.5">
              <Lock className="w-3.5 h-3.5 text-[#F47A16]" />
              Acesso inicial da equipe (senha padrão: <code className="font-semibold text-[#0B304B]">datacaixa123</code>):
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_USERS.map((item) => (
                <button
                  key={item.login}
                  type="button"
                  onClick={() => {
                    setIdentifier(item.login);
                    setPassword('datacaixa123');
                    setError('');
                  }}
                  className="px-2.5 py-1 rounded-md border border-[#D9DDE2] bg-[#F5F6F8] hover:border-[#0B304B] text-[11px] font-medium text-[#0B304B] transition-colors"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="mt-5 text-center text-xs text-[#555D66]">
          Datacaixa Tecnologia • Sistema Interno da Equipe de Implantação
        </p>
      </div>
    </div>
  );
}
