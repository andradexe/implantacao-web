export function DatacaixaLogo({ variant = 'header', className = '' }) {
  if (variant === 'full') {
    return (
      <div className={`flex flex-col items-center select-none ${className}`}>
        <img
          src="/datacaixa-logo.png"
          alt="Datacaixa Tecnologia"
          className="h-24 w-auto object-contain"
        />
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2 select-none ${className}`}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M36 6H18C11.3726 6 6 11.3726 6 18V46C6 52.6274 11.3726 58 18 58H46C52.6274 58 58 52.6274 58 46V28H47V44C47 45.6569 45.6569 47 44 47H20C18.3431 47 17 45.6569 17 44V20C17 18.3431 18.3431 17 20 17H36V6Z"
          fill="#0B304B"
        />
        <rect x="25" y="25" width="14" height="14" rx="1.5" fill="#F47A16" />
        <path d="M44 6H51C54.866 6 58 9.13401 58 13V20H44V6Z" fill="#F47A16" />
      </svg>
      <span className="text-[20px] font-bold tracking-tight text-[#0B304B] leading-none">
        Datacaixa
      </span>
    </div>
  );
}
