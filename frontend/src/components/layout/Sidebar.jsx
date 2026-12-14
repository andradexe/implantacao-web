import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarDays,
  ClipboardCheck,
  Building2,
  BarChart3,
  Settings,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/agenda', label: 'Agenda', icon: CalendarDays },
  { to: '/implantacoes', label: 'Implantações', icon: ClipboardCheck },
  { to: '/clientes', label: 'Clientes', icon: Building2 },
  { to: '/relatorios', label: 'Relatórios', icon: BarChart3 },
  { to: '/configuracoes', label: 'Configurações', icon: Settings },
];

export function Sidebar({ open, onClose }) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-[#0B304B]/40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-14 bottom-0 left-0 z-40 w-60 bg-white border-r border-[#E5E7EB] flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-3.5 overflow-y-auto">
          <div className="flex items-center justify-between px-2 pb-2 mb-2 border-b border-[#F1F3F5] lg:hidden">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#555D66]">
              Navegação
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded text-slate-400 hover:text-[#0B304B]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-md text-[13.5px] font-medium transition-colors ${
                      isActive
                        ? 'bg-[#0B304B] text-white shadow-sm'
                        : 'text-[#555D66] hover:bg-[#F5F6F8] hover:text-[#0B304B]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={`w-[18px] h-[18px] shrink-0 ${
                          isActive ? 'text-white' : 'text-[#64748B]'
                        }`}
                      />
                      <span>{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>
      </aside>
    </>
  );
}
