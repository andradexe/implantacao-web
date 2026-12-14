export const SEGMENTS = [
  'AÇAITERIA / SORVETERIA',
  'AÇOUGUE',
  'ADEGA',
  'BAR',
  'CAFETERIA',
  'COMÉRCIO EM GERAL',
  'CONTABILIDADE',
  'DISTRIBUIDORA DE GÁS',
  'DOCERIA',
  'FOOD TRUCK',
  'HOTELARIA',
  'INFORMÁTICA',
  'LANCHONETE',
  'LOJA DE CELULAR',
  'MATERIAL DE CONSTRUÇÃO',
  'MERCADO',
  'PADARIA',
  'PASTELARIA',
  'PEIXARIA',
  'PERFUMARIA',
  'PET SHOP',
  'PIZZARIA',
  'PRESTAÇÃO DE SERVIÇO',
  'RESTAURANTE',
  'ROUPAS E ACESSÓRIOS',
  'TABACARIA',
  'TEMAKERIA',
];

export const UF_LIST = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
  'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN',
  'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

export const PLANS = ['Básico', 'Profissional', 'Empresarial', 'Corporativo'];

export const PLAN_BADGE_CLASSES = {
  Básico: 'bg-slate-100 text-slate-700 border-slate-200',
  Profissional: 'bg-sky-50 text-sky-700 border-sky-200',
  Empresarial: 'bg-orange-50 text-[#C25E0A] border-orange-200',
  Corporativo: 'bg-[#0B304B]/10 text-[#0B304B] border-[#0B304B]/25',
};

export const DATACAIXA_MODULE_GROUPS = [
  {
    key: 'PDV',
    title: 'PDV',
    items: [
      'Controle de caixa',
      'Venda balcão',
      'Mesas',
      'Comandas',
      'Pedidos',
      'Delivery',
      'Cadastro de grupos/produtos',
      'Cadastro de clientes/fornecedores',
      'Complementos',
      'Estoque',
      'NFC-e',
      'Balança',
      'Relatórios',
    ],
  },
  {
    key: 'Gestão',
    title: 'Gestão',
    items: [
      'Cadastro de clientes/fornecedores',
      'Cadastro de grupos/produtos',
      'Estoque',
      'Orçamento de venda',
      'Pedidos de venda',
      'Faturamento de contrato',
      'Ordem de serviço',
      'NF-e',
      'NFS-e',
      'Baixar XML',
    ],
  },
  {
    key: 'Outros',
    title: 'Outros',
    items: ['KDS', 'Datacaixa Garçom', 'Pededaki', 'Sincronização WEB', 'TEF'],
  },
];

export const DATACAIXA_MODULES = DATACAIXA_MODULE_GROUPS.flatMap((g) =>
  g.items.map((item) => `${g.key}: ${item}`)
);

export const STATUS_META = {
  agendado: {
    label: 'Agendado',
    bg: 'bg-sky-50',
    text: 'text-sky-700',
    border: 'border-sky-200',
    dot: 'bg-sky-600',
  },
  em_andamento: {
    label: 'Em andamento',
    bg: 'bg-blue-50',
    text: 'text-[#0B304B]',
    border: 'border-blue-200',
    dot: 'bg-[#0B304B]',
  },
  concluido: {
    label: 'Concluído',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    dot: 'bg-emerald-600',
  },
  pendente: {
    label: 'Pendente',
    bg: 'bg-orange-50',
    text: 'text-[#C25E0A]',
    border: 'border-orange-200',
    dot: 'bg-[#F47A16]',
  },
  remarcado: {
    label: 'Remarcado',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
  },
  cancelado: {
    label: 'Cancelado',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
    dot: 'bg-rose-600',
  },
  indisponivel: {
    label: 'Não iniciado',
    bg: 'bg-slate-100',
    text: 'text-slate-600',
    border: 'border-slate-200',
    dot: 'bg-slate-400',
  },
};

export function formatDateBR(isoDate) {
  if (!isoDate) return '-';
  const [y, m, d] = isoDate.slice(0, 10).split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

export function formatDateTimeBR(isoDateTime) {
  if (!isoDateTime) return '-';
  const [datePart, timePart] = isoDateTime.split(' ');
  return timePart ? `${formatDateBR(datePart)} ${timePart.slice(0, 5)}` : formatDateBR(datePart);
}

export function formatDuration(minutes) {
  const mins = Number(minutes || 0);
  if (!mins) return '0 min';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}min`;
}

export function formatMonthLabel(ym) {
  if (!ym || !ym.includes('-')) return ym;
  const [y, m] = ym.split('-');
  const names = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  return `${names[Number(m) - 1] || m}/${y.slice(2)}`;
}

export function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
