import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, LogOut, Menu, Settings, User, Calendar, AlertTriangle } from 'lucide-react';
import { DatacaixaLogo } from '../ui/DatacaixaLogo';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';
import { formatDateBR } from '../../utils/formatters';

export function Header({ onToggleSidebar }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    api
      .get('/notifications')
      .then((res) => {
        if (mounted) setNotifications(res.notifications || []);
      })
      .catch(() => {});

    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      mounted = false;
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const initials = (user?.name || 'DT')
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <header className="fixed top-0 inset-x-0 z-40 h-14 bg-white border-b border-[#E5E7EB] shadow-header px-4 lg:px-6 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="lg:hidden p-2 -ml-2 rounded-md text-[#0B304B] hover:bg-[#F5F6F8]"
          aria-label="Abrir menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex items-center gap-3 focus:outline-none"
        >
          <DatacaixaLogo variant="header" />
          <span className="hidden sm:inline-block h-5 w-px bg-[#D9DDE2]" />
          <span className="hidden sm:inline-block text-[13px] font-medium text-[#555D66]">
            Gestão de Implantações
          </span>
        </button>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        {/* Boxed identifier inspired by "Empresa Ativa" in reference */}
        <div className="hidden sm:block relative border border-[#D9DDE2] rounded-md px-3 py-1.5 min-w-[165px]">
          <span className="absolute -top-2 left-2.5 bg-white px-1 text-[10px] font-medium text-[#64748B] leading-none">
            Implantador Conectado
          </span>
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: user?.color_hex || '#0B304B' }}
            />
            <span className="text-xs font-semibold text-[#0B304B] truncate max-w-[140px]">
              {user?.name}
            </span>
          </div>
        </div>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((v) => !v);
              setProfileOpen(false);
            }}
            className="relative p-2 rounded-full text-[#555D66] hover:bg-[#F5F6F8] hover:text-[#0B304B] transition-colors"
            aria-label="Notificações"
          >
            <Bell className="w-5 h-5" />
            {notifications.length > 0 && (
              <span className="absolute top-0.5 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#F47A16] text-white text-[10px] font-bold flex items-center justify-center">
                {notifications.length}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl border border-[#E5E7EB] shadow-xl overflow-hidden z-50">
              <div className="px-4 py-3 border-b border-[#F1F3F5] flex items-center justify-between">
                <span className="text-xs font-semibold text-[#0B304B]">
                  Alertas e Próximos Compromissos
                </span>
                <span className="text-[11px] text-[#555D66]">{notifications.length} item(ns)</span>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-[#F1F3F5]">
                {notifications.length === 0 ? (
                  <div className="p-4 text-center text-xs text-[#555D66]">
                    Nenhuma pendência ou compromisso próximo.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate(n.link);
                      }}
                      className="w-full text-left px-4 py-3 hover:bg-[#F5F6F8] transition-colors flex items-start gap-2.5"
                    >
                      {n.type === 'appointment' ? (
                        <Calendar className="w-4 h-4 text-[#0B304B] mt-0.5 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-[#F47A16] mt-0.5 shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#0B304B] truncate">{n.title}</p>
                        <p className="text-[11px] text-[#555D66] line-clamp-2 mt-0.5">
                          {n.description}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-1">{formatDateBR(n.date)}</p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((v) => !v);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2 rounded-full p-1 hover:bg-[#F5F6F8] transition-colors"
          >
            <div className="relative">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold"
                style={{ backgroundColor: user?.color_hex || '#0B304B' }}
              >
                {initials}
              </div>
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" />
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[#555D66] hidden sm:block" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-[#E5E7EB] shadow-xl py-1.5 z-50">
              <div className="px-4 py-2.5 border-b border-[#F1F3F5]">
                <p className="text-xs font-semibold text-[#0B304B] truncate">{user?.name}</p>
                <p className="text-[11px] text-[#555D66] truncate">{user?.email}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  navigate('/configuracoes');
                }}
                className="w-full px-4 py-2 text-left text-xs text-[#0B304B] hover:bg-[#F5F6F8] flex items-center gap-2"
              >
                <User className="w-3.5 h-3.5 text-[#555D66]" />
                Meu Perfil
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  navigate('/configuracoes');
                }}
                className="w-full px-4 py-2 text-left text-xs text-[#0B304B] hover:bg-[#F5F6F8] flex items-center gap-2"
              >
                <Settings className="w-3.5 h-3.5 text-[#555D66]" />
                Configurações
              </button>
              <div className="my-1 border-t border-[#F1F3F5]" />
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  logout();
                  navigate('/login');
                }}
                className="w-full px-4 py-2 text-left text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2 font-medium"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sair do Sistema
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
