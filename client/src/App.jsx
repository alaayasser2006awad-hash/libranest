import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Catalog from './pages/Catalog';
import BookDetails from './pages/BookDetails';
import MyLoans from './pages/MyLoans';
import MyReservations from './pages/MyReservations';
import MyFines from './pages/MyFines';
import Wishlist from './pages/Wishlist';
import StaffDesk from './pages/StaffDesk';
import AdminPage from './pages/AdminPage';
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

          {/* Member pages (login required) */}
          <Route path="/my-loans" element={<ProtectedRoute><MyLoans /></ProtectedRoute>} />
          <Route path="/my-reservations" element={<ProtectedRoute><MyReservations /></ProtectedRoute>} />
          <Route path="/my-fines" element={<ProtectedRoute><MyFines /></ProtectedRoute>} />
          <Route path="/wishlist" element={<ProtectedRoute><Wishlist /></ProtectedRoute>} />

          {/* Staff desk: librarians and admins */}
          <Route path="/staff" element={<ProtectedRoute roles={STAFF}><StaffDesk /></ProtectedRoute>} />

          {/* Administration: admins only */}
          <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminPage /></ProtectedRoute>} />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
