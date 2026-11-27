import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Catalog from './pages/Catalog';
import BookDetails from './pages/BookDetails';
import ComingSoon from './pages/ComingSoon';
import NotFound from './pages/NotFound';

const STAFF = ['librarian', 'admin'];

export default function App() {
  return (
    <div className="app">
      <Navbar />
      <main className="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Public pages */}
          <Route path="/books" element={<Catalog />} />
          <Route path="/books/:id" element={<BookDetails />} />

          {/* Member pages (step 6C) */}
          <Route
            path="/my-loans"
            element={<ProtectedRoute><ComingSoon title="My loans" step="6C" /></ProtectedRoute>}
          />
          <Route
            path="/my-reservations"
            element={<ProtectedRoute><ComingSoon title="My reservations" step="6C" /></ProtectedRoute>}
          />
          <Route
            path="/my-fines"
            element={<ProtectedRoute><ComingSoon title="My fines" step="6C" /></ProtectedRoute>}
          />
          <Route
            path="/wishlist"
            element={<ProtectedRoute><ComingSoon title="My wishlist" step="6C" /></ProtectedRoute>}
          />

          {/* Staff desk (step 6D) */}
          <Route
            path="/staff"
            element={<ProtectedRoute roles={STAFF}><ComingSoon title="Staff desk" step="6D" /></ProtectedRoute>}
          />

          {/* Administration (step 6E) */}
          <Route
            path="/admin"
            element={<ProtectedRoute roles={['admin']}><ComingSoon title="Administration" step="6E" /></ProtectedRoute>}
          />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
