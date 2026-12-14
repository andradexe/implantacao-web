export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary: 'bg-[#0B304B] text-white hover:bg-[#072236] focus:ring-[#0B304B]/40',
    accent: 'bg-[#F47A16] text-white hover:bg-[#DE6A0B] focus:ring-[#F47A16]/40',
    secondary:
      'bg-white text-[#0B304B] border border-[#0B304B] hover:bg-[#F5F6F8] focus:ring-[#0B304B]/30',
    outline:
      'bg-white text-[#555D66] border border-[#D9DDE2] hover:bg-[#F5F6F8] hover:text-[#0B304B] focus:ring-slate-300',
    danger: 'bg-rose-600 text-white hover:bg-rose-700 focus:ring-rose-400',
    ghost: 'bg-transparent text-[#555D66] hover:bg-slate-100 hover:text-[#0B304B]',
  };

  const sizes = {
    sm: 'h-8 px-3 text-xs',
    md: 'h-10 px-4 text-sm',
    lg: 'h-11 px-5 text-sm',
  };

  return (
    <button
      type={type}
      className={`${base} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
