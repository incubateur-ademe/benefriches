const COLORS = [
  "#e0f3fb",
  "#cdeaf8",
  "#b9e3f6",
  "#a8dcf4",
  "#98d6f2",
  "#86cff0",
  "#74c8ee",
  "#62c0eb",
  "#52b9e9",
  "#43b3e6",
  "#38aee4",
  "#29abe2",
];

export default function LoadingSpinnerIcon({ size = 100, className = "" }) {
  const barWidth = size * 0.09;
  const barHeight = size * 0.24;

  return (
    <div
      role="status"
      aria-label="Chargement"
      className={`relative animate-[spin_1s_steps(12,end)_infinite] motion-reduce:animate-none ${className}`}
      style={{ width: size, height: size }}
    >
      {COLORS.map((color, i) => (
        <span key={i} className="absolute inset-0" style={{ transform: `rotate(${i * 30}deg)` }}>
          <i
            className="absolute left-1/2 top-0 -translate-x-1/2 rounded-full"
            style={{
              width: barWidth,
              height: barHeight,
              backgroundColor: color,
            }}
          />
        </span>
      ))}
    </div>
  );
}
