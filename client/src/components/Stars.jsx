// Read-only star rating (value from 0 to 5)
export default function Stars({ value }) {
  const rounded = Math.round(value || 0);
  return (
    <span className="stars" role="img" aria-label={value ? `${value} out of 5 stars` : 'No ratings yet'}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={n <= rounded ? 'star on' : 'star'}>★</span>
      ))}
    </span>
  );
}
