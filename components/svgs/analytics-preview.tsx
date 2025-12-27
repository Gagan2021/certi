export function AnalyticsPreview() {
  return (
    <svg
      viewBox="0 0 400 300"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full"
    >
      {/* Background */}
      <rect width="400" height="300" fill="#f0fdf4" rx="8" />
      
      {/* Chart container */}
      <rect x="20" y="20" width="360" height="240" fill="white" rx="6" stroke="#d1fae5" strokeWidth="2" />
      
      {/* Chart bars */}
      <rect x="60" y="180" width="40" height="60" fill="#10b981" rx="4" />
      <rect x="120" y="140" width="40" height="100" fill="#10b981" rx="4" />
      <rect x="180" y="100" width="40" height="140" fill="#3b82f6" rx="4" />
      <rect x="240" y="120" width="40" height="120" fill="#3b82f6" rx="4" />
      <rect x="300" y="80" width="40" height="160" fill="#10b981" rx="4" />
      
      {/* Y-axis labels */}
      <text x="30" y="60" fill="#64748b" fontSize="10">100%</text>
      <text x="30" y="120" fill="#64748b" fontSize="10">50%</text>
      <text x="30" y="200" fill="#64748b" fontSize="10">0%</text>
      
      {/* X-axis labels */}
      <text x="80" y="270" textAnchor="middle" fill="#64748b" fontSize="10">Topic 1</text>
      <text x="140" y="270" textAnchor="middle" fill="#64748b" fontSize="10">Topic 2</text>
      <text x="200" y="270" textAnchor="middle" fill="#64748b" fontSize="10">Topic 3</text>
      <text x="260" y="270" textAnchor="middle" fill="#64748b" fontSize="10">Topic 4</text>
      <text x="320" y="270" textAnchor="middle" fill="#64748b" fontSize="10">Topic 5</text>
    </svg>
  );
}

