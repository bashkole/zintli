import { Link, NavLink, Outlet } from 'react-router-dom';
import { Shield, FileText, Mail, Menu, X, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';

const navItems = [
  { to: '/', label: 'Home' },
  { to: '/privacy', label: 'Privacy Policy' },
  { to: '/terms', label: 'Terms & Conditions' },
  { to: '/contact', label: 'Contact' },
];

export default function PublicLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white border-b border-zinc-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-3 group">
              <img 
                src="/logo.png" 
                alt="Zintli" 
                className="h-10 w-auto"
              />
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-8">
              {navItems.map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    'text-sm font-medium transition-colors ' +
                    (isActive
                      ? 'text-[#2E7D32]'
                      : 'text-zinc-600 hover:text-[#2E7D32]')
                  }
                >
                  {label}
                </NavLink>
              ))}
              <Link to="/login">
                <Button
                  className="bg-[#2E7D32] hover:bg-[#1B5E20] text-white"
                >
                  Admin Login
                </Button>
              </Link>
            </nav>

            {/* Mobile Menu Button */}
            <button
              className="md:hidden p-2 rounded-md text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>

          {/* Mobile Navigation */}
          {mobileMenuOpen && (
            <nav className="md:hidden py-4 border-t border-zinc-200">
              {navItems.map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    'block py-3 px-2 text-sm font-medium transition-colors ' +
                    (isActive
                      ? 'text-[#2E7D32] bg-zinc-50'
                      : 'text-zinc-600 hover:text-[#2E7D32] hover:bg-zinc-50')
                  }
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {label}
                </NavLink>
              ))}
              <div className="mt-4 px-2">
                <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                  <Button className="w-full bg-[#2E7D32] hover:bg-[#1B5E20] text-white">
                    Admin Login
                  </Button>
                </Link>
              </div>
            </nav>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-zinc-900 text-zinc-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Brand */}
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center gap-3 mb-4">
                <img 
                  src="/logo.png" 
                  alt="Zintli" 
                  className="h-10 w-auto"
                />
              </div>
              <p className="text-sm text-zinc-400 max-w-sm">
                Intelligent recipe and supplier management for modern food service operations.
                Streamline your kitchen operations with powerful cost analysis and multi-location support.
              </p>
            </div>

            {/* Legal Links */}
            <div>
              <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
                Legal
              </h3>
              <ul className="space-y-3">
                <li>
                  <Link to="/privacy" className="text-sm hover:text-white transition-colors flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="text-sm hover:text-white transition-colors flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Terms & Conditions
                  </Link>
                </li>
                <li>
                  <Link to="/delete-account" className="text-sm hover:text-white transition-colors flex items-center gap-2">
                    <Trash2 className="h-4 w-4" />
                    Delete Account
                  </Link>
                </li>
              </ul>
            </div>

            {/* Contact */}
            <div>
              <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
                Contact
              </h3>
              <ul className="space-y-3">
                <li>
                  <a href="mailto:support@zintli.app" className="text-sm hover:text-white transition-colors flex items-center gap-2">
                    <Mail className="h-4 w-4" />
                    support@zintli.app
                  </a>
                </li>
                <li>
                  <Link to="/contact" className="text-sm hover:text-white transition-colors">
                    Contact Form
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t border-zinc-800 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-zinc-500">
              © {new Date().getFullYear()} Zintli. All rights reserved.
            </p>
            <Link to="/login" className="text-sm text-zinc-500 hover:text-white transition-colors">
              Admin Login →
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}