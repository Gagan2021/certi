export function MCQPreview() {
  return (
    <svg
      viewBox="0 0 400 300"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full"
    >
      {/* Background */}
      <rect width="400" height="300" fill="#f8fafc" rx="8" />
      
      {/* Question card */}
      <rect x="20" y="20" width="360" height="180" fill="white" rx="6" stroke="#e2e8f0" strokeWidth="2" />
      
      {/* Question text lines */}
      <rect x="40" y="40" width="200" height="8" fill="#cbd5e1" rx="4" />
      <rect x="40" y="55" width="180" height="8" fill="#cbd5e1" rx="4" />
      <rect x="40" y="70" width="160" height="8" fill="#cbd5e1" rx="4" />
      
      {/* Options */}
      <rect x="40" y="100" width="320" height="20" fill="#f1f5f9" rx="4" stroke="#cbd5e1" strokeWidth="1" />
      <circle cx="50" cy="110" r="4" fill="#3b82f6" />
      
      <rect x="40" y="130" width="320" height="20" fill="#f1f5f9" rx="4" stroke="#cbd5e1" strokeWidth="1" />
      <circle cx="50" cy="140" r="4" fill="#e2e8f0" />
      
      <rect x="40" y="160" width="320" height="20" fill="#f1f5f9" rx="4" stroke="#cbd5e1" strokeWidth="1" />
      <circle cx="50" cy="170" r="4" fill="#e2e8f0" />
      
      {/* Progress indicator */}
      <rect x="20" y="220" width="360" height="8" fill="#e2e8f0" rx="4" />
      <rect x="20" y="220" width="180" height="8" fill="#10b981" rx="4" />
      
      {/* Question counter */}
      <text x="200" y="250" textAnchor="middle" fill="#64748b" fontSize="14" fontWeight="500">
        Question 5 of 10
      </text>
    </svg>
  );
}

