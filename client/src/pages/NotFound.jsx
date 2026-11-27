import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container page-gap">
      <h1>Page not found</h1>
      <p>The page you are looking for is not in our catalog.</p>
      <p>
        <Link to="/" className="btn btn-primary">Go to the home page</Link>
      </p>
    </div>
  );
}
