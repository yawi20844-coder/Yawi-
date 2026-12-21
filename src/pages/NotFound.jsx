import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main className="page">
      <div className="state-box">
        <div className="nf-code">404</div>
        <h1>Page Not Found</h1>
        <p>The page you're looking for doesn't exist or has been moved.</p>
        <Link to="/" className="btn btn-primary">Go to homepage</Link>
      </div>
    </main>
  );
}
