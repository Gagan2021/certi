export function HeroIllustration() {
  return (
    <svg
      viewBox="0 0 600 400"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full"
    >
      {/* Background gradient */}
      <defs>
        <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.1" />
        </linearGradient>
      </defs>
      <rect width="600" height="400" fill="url(#grad1)" rx="12" />
      
      {/* Dashboard mockup */}
      <rect x="50" y="50" width="500" height="300" rx="8" fill="white" stroke="#e5e7eb" strokeWidth="2" />
      
      {/* Chart bars */}
      <rect x="80" y="200" width="40" height="100" fill="#3b82f6" rx="4" />
      <rect x="140" y="160" width="40" height="140" fill="#3b82f6" rx="4" />
      <rect x="200" y="120" width="40" height="180" fill="#10b981" rx="4" />
      <rect x="260" y="140" width="40" height="160" fill="#10b981" rx="4" />
      <rect x="320" y="100" width="40" height="200" fill="#10b981" rx="4" />
      
      {/* Question card */}
      <rect x="400" y="80" width="120" height="80" rx="6" fill="#f3f4f6" stroke="#d1d5db" strokeWidth="1" />
      <circle cx="420" cy="100" r="3" fill="#3b82f6" />
      <rect x="430" y="98" width="80" height="4" rx="2" fill="#9ca3af" />
      <rect x="420" y="110" width="70" height="3" rx="1.5" fill="#d1d5db" />
      <rect x="420" y="118" width="60" height="3" rx="1.5" fill="#d1d5db" />
      
      {/* Stats circles */}
      <circle cx="450" cy="220" r="30" fill="#fef3c7" stroke="#fbbf24" strokeWidth="2" />
      <text x="450" y="228" textAnchor="middle" fill="#92400e" fontSize="16" fontWeight="bold">85%</text>
      
      <circle cx="520" cy="220" r="30" fill="#dbeafe" stroke="#3b82f6" strokeWidth="2" />
      <text x="520" y="228" textAnchor="middle" fill="#1e40af" fontSize="16" fontWeight="bold">92%</text>
      
      {/* Progress indicator */}
      <rect x="80" y="280" width="400" height="8" rx="4" fill="#e5e7eb" />
      <rect x="80" y="280" width="320" height="8" rx="4" fill="#10b981" />
    </svg>
  );
}

