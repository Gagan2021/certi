export function WeaknessPreview() {
  return (
    <svg
      viewBox="0 0 400 300"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full"
    >
      {/* Background */}
      <rect width="400" height="300" fill="#fff7ed" rx="8" />
      
      {/* Heatmap grid */}
      <rect x="20" y="20" width="360" height="240" fill="white" rx="6" stroke="#fed7aa" strokeWidth="2" />
      
      {/* Heatmap cells */}
      <rect x="40" y="40" width="60" height="50" fill="#fef3c7" rx="4" stroke="#fbbf24" strokeWidth="1" />
      <text x="70" y="72" textAnchor="middle" fill="#92400e" fontSize="12" fontWeight="600">45%</text>
      
      <rect x="120" y="40" width="60" height="50" fill="#fed7aa" rx="4" stroke="#f97316" strokeWidth="1" />
      <text x="150" y="72" textAnchor="middle" fill="#9a3412" fontSize="12" fontWeight="600">30%</text>
      
      <rect x="200" y="40" width="60" height="50" fill="#fef3c7" rx="4" stroke="#fbbf24" strokeWidth="1" />
      <text x="230" y="72" textAnchor="middle" fill="#92400e" fontSize="12" fontWeight="600">55%</text>
      
      <rect x="280" y="40" width="60" height="50" fill="#fed7aa" rx="4" stroke="#f97316" strokeWidth="1" />
      <text x="310" y="72" textAnchor="middle" fill="#9a3412" fontSize="12" fontWeight="600">25%</text>
      
      <rect x="40" y="110" width="60" height="50" fill="#dcfce7" rx="4" stroke="#22c55e" strokeWidth="1" />
      <text x="70" y="142" textAnchor="middle" fill="#166534" fontSize="12" fontWeight="600">85%</text>
      
      <rect x="120" y="110" width="60" height="50" fill="#fed7aa" rx="4" stroke="#f97316" strokeWidth="1" />
      <text x="150" y="142" textAnchor="middle" fill="#9a3412" fontSize="12" fontWeight="600">35%</text>
      
      <rect x="200" y="110" width="60" height="50" fill="#fef3c7" rx="4" stroke="#fbbf24" strokeWidth="1" />
      <text x="230" y="142" textAnchor="middle" fill="#92400e" fontSize="12" fontWeight="600">50%</text>
      
      <rect x="280" y="110" width="60" height="50" fill="#dcfce7" rx="4" stroke="#22c55e" strokeWidth="1" />
      <text x="310" y="142" textAnchor="middle" fill="#166534" fontSize="12" fontWeight="600">90%</text>
      
      {/* Legend */}
      <rect x="40" y="190" width="15" height="15" fill="#dcfce7" stroke="#22c55e" strokeWidth="1" />
      <text x="60" y="202" fill="#64748b" fontSize="11">Strong</text>
      
      <rect x="120" y="190" width="15" height="15" fill="#fef3c7" stroke="#fbbf24" strokeWidth="1" />
      <text x="140" y="202" fill="#64748b" fontSize="11">Moderate</text>
      
      <rect x="200" y="190" width="15" height="15" fill="#fed7aa" stroke="#f97316" strokeWidth="1" />
      <text x="220" y="202" fill="#64748b" fontSize="11">Weak</text>
    </svg>
  );
}

