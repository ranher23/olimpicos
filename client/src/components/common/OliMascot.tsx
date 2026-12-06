interface OliMascotProps {
  size?: number;
  mood?: 'happy' | 'celebrate' | 'thinking';
}

export function OliMascot({ size = 56, mood = 'happy' }: OliMascotProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Oli mascota de Olímpicos"
    >
      {/* Olympic laurel glow */}
      <circle cx="60" cy="62" r="46" fill="#DCFCE7" />
      {/* Body */}
      <ellipse cx="60" cy="70" rx="34" ry="36" fill="#22C55E" />
      <ellipse cx="60" cy="78" rx="22" ry="22" fill="#86EFAC" />
      {/* Ears */}
      <path d="M32 45L26 24L47 36Z" fill="#16A34A" />
      <path d="M88 45L94 24L73 36Z" fill="#16A34A" />
      {/* Golden Olympic Headband */}
      <path d="M29 44C40 35 80 35 91 44" stroke="#F59E0B" strokeWidth="7" strokeLinecap="round" />
      <circle cx="60" cy="38" r="6" fill="#FBBF24" stroke="#B45309" strokeWidth="2" />
      {/* Eyes */}
      <circle cx="46" cy="59" r="11" fill="#FFFFFF" />
      <circle cx="74" cy="59" r="11" fill="#FFFFFF" />
      {mood === 'celebrate' ? (
        <>
          <path d="M40 59C43 54 49 54 52 59" stroke="#0F172A" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M68 59C71 54 77 54 80 59" stroke="#0F172A" strokeWidth="3.5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx={mood === 'thinking' ? 48 : 46} cy="59" r="5" fill="#0F172A" />
          <circle cx={mood === 'thinking' ? 76 : 74} cy="59" r="5" fill="#0F172A" />
          <circle cx="48" cy="57" r="2" fill="#FFFFFF" />
          <circle cx="76" cy="57" r="2" fill="#FFFFFF" />
        </>
      )}
      {/* Beak */}
      <path d="M54 67L60 76L66 67Z" fill="#F59E0B" />
      {/* Mini Torch on right wing */}
      <path d="M93 64L100 84" stroke="#92400E" strokeWidth="5" strokeLinecap="round" />
      <path d="M90 57C90 50 96 46 99 54C102 58 97 65 93 65C89 65 90 61 90 57Z" fill="#FB923C" />
      <circle cx="94" cy="59" r="3" fill="#FEF08A" />
      {/* Feet */}
      <ellipse cx="48" cy="105" rx="7" ry="4" fill="#F59E0B" />
      <ellipse cx="72" cy="105" rx="7" ry="4" fill="#F59E0B" />
    </svg>
  );
}
