import { Link } from 'wouter';

export default function NotFound() {
  return (
    <main className="residence" data-style="modern">
      <div className="masthead" style={{ pointerEvents: 'auto' }}>
        <h1>No room here</h1>
        <p>This address is not on the plan.</p>
        <Link href="/" className="paper-btn mt-6 inline-flex items-center" data-testid="link-home">Return to the model</Link>
      </div>
    </main>
  );
}
