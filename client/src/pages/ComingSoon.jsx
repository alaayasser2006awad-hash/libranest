// Temporary page. Each one is replaced by the real page in the next steps of Phase 6.
export default function ComingSoon({ title, step }) {
  return (
    <div className="container">
      <div className="page-header">
        <h1>{title}</h1>
      </div>
      <p className="empty-state">This page is built in step {step} of Phase 6.</p>
    </div>
  );
}
