import { Link } from 'react-router-dom';
import { 
  Truck, 
  BarChart3, 
  Users, 
  Shield, 
  FileText, 
  ArrowRight,
  CheckCircle2,
  Utensils,
  ShoppingCart,
  TrendingUp
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const features = [
  {
    icon: Utensils,
    title: 'Recipe Management',
    description: 'Create, organize, and share recipes across all your locations with detailed nutritional analysis and cost tracking.',
  },
  {
    icon: Truck,
    title: 'Supplier Management',
    description: 'Manage approved suppliers, track deliveries, and maintain a centralized product catalog with real-time pricing.',
  },
  {
    icon: ShoppingCart,
    title: 'Order Tracking',
    description: 'Create and track orders with suppliers, manage delivery notes, and streamline your procurement process.',
  },
  {
    icon: TrendingUp,
    title: 'Cost Analysis',
    description: 'Analyze recipe costs, track price trends, and generate profitability reports to optimize your menu pricing.',
  },
  {
    icon: Users,
    title: 'Multi-Location Support',
    description: 'Manage multiple locations with role-based access control and centralized oversight across your operations.',
  },
  {
    icon: BarChart3,
    title: 'Comprehensive Reporting',
    description: 'Generate detailed reports on costs, supplier performance, and operational metrics for data-driven decisions.',
  },
];

const stats = [
  { value: '15-20%', label: 'Potential Cost Savings' },
  { value: '99%', label: 'System Uptime' },
  { value: '1000+', label: 'Concurrent Users' },
  { value: '24/7', label: 'Support Available' },
];

export default function HomePage() {
  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-[#2E7D32] to-[#1B5E20] text-white overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-20"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-32">
          <div className="max-w-3xl">
            <div className="flex items-center gap-3 mb-6">
              <img 
                src="/logo.png" 
                alt="Zintli" 
                className="h-12 w-auto"
              />
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
              Intelligent Recipe & Supplier Management
            </h1>
            <p className="text-lg md:text-xl text-white/90 mb-8 max-w-2xl">
              Streamline your food service operations with powerful recipe management, 
              supplier tracking, and cost analysis. Built for multi-location operations 
              that demand efficiency and precision.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link to="/login">
                <Button 
                  size="lg" 
                  className="bg-white text-[#2E7D32] hover:bg-zinc-100 font-semibold px-8"
                >
                  Access Admin Portal
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <a href="#features">
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="border-white text-white hover:bg-white/10 px-8"
                >
                  Learn More
                </Button>
              </a>
            </div>
          </div>
        </div>
        
        {/* Decorative gradient blur */}
        <div className="absolute top-0 right-0 -translate-y-1/4 translate-x-1/4 w-96 h-96 bg-[#FF6F00] rounded-full filter blur-[128px] opacity-20"></div>
      </section>

      {/* Stats Section */}
      <section className="bg-zinc-50 py-16 border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-[#2E7D32] mb-2">
                  {stat.value}
                </div>
                <div className="text-sm text-zinc-600 font-medium">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-zinc-900 mb-4">
              Everything You Need to Run Your Kitchen
            </h2>
            <p className="text-lg text-zinc-600">
              Comprehensive tools designed specifically for food service operations, 
              from recipe creation to supplier management and cost optimization.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div 
                key={index} 
                className="group p-6 rounded-2xl border border-zinc-200 hover:border-[#2E7D32]/30 hover:shadow-lg transition-all duration-300"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#2E7D32]/10 text-[#2E7D32] mb-4 group-hover:bg-[#2E7D32] group-hover:text-white transition-colors">
                  <feature.icon className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-semibold text-zinc-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-zinc-600 text-sm leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Compliance Section */}
      <section className="py-24 bg-zinc-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-zinc-900 mb-6">
                Built for Compliance & Security
              </h2>
              <p className="text-lg text-zinc-600 mb-8">
                Zintli is designed with enterprise-grade security and compliance in mind. 
                We prioritize your data protection and regulatory requirements.
              </p>
              
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-[#2E7D32] mt-0.5 shrink-0" />
                  <div>
                    <h4 className="font-semibold text-zinc-900">GDPR Compliant</h4>
                    <p className="text-sm text-zinc-600">Full compliance with European data protection regulations</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-[#2E7D32] mt-0.5 shrink-0" />
                  <div>
                    <h4 className="font-semibold text-zinc-900">End-to-End Encryption</h4>
                    <p className="text-sm text-zinc-600">All data transmission and storage is encrypted</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-[#2E7D32] mt-0.5 shrink-0" />
                  <div>
                    <h4 className="font-semibold text-zinc-900">Audit Logging</h4>
                    <p className="text-sm text-zinc-600">Complete audit trail for all user actions and system changes</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-[#2E7D32] mt-0.5 shrink-0" />
                  <div>
                    <h4 className="font-semibold text-zinc-900">Data Backup & Recovery</h4>
                    <p className="text-sm text-zinc-600">Robust disaster recovery capabilities and automated backups</p>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap gap-4">
                <Link to="/privacy" className="inline-flex items-center gap-2 text-[#2E7D32] hover:text-[#1B5E20] font-medium">
                  <Shield className="h-4 w-4" />
                  Privacy Policy
                </Link>
                <Link to="/terms" className="inline-flex items-center gap-2 text-[#2E7D32] hover:text-[#1B5E20] font-medium">
                  <FileText className="h-4 w-4" />
                  Terms & Conditions
                </Link>
              </div>
            </div>

            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-br from-[#2E7D32]/10 to-[#FF6F00]/10 rounded-3xl transform rotate-3"></div>
              <div className="relative bg-white rounded-2xl shadow-xl p-8 border border-zinc-200">
                <div className="flex items-center gap-3 mb-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#2E7D32] text-white">
                    <Shield className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-zinc-900">Security First</h3>
                    <p className="text-sm text-zinc-500">Your data is protected</p>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-zinc-50 rounded-lg">
                    <span className="text-sm font-medium text-zinc-700">SSL/TLS Encryption</span>
                    <CheckCircle2 className="h-5 w-5 text-[#4CAF50]" />
                  </div>
                  <div className="flex items-center justify-between p-4 bg-zinc-50 rounded-lg">
                    <span className="text-sm font-medium text-zinc-700">Role-Based Access</span>
                    <CheckCircle2 className="h-5 w-5 text-[#4CAF50]" />
                  </div>
                  <div className="flex items-center justify-between p-4 bg-zinc-50 rounded-lg">
                    <span className="text-sm font-medium text-zinc-700">Regular Security Audits</span>
                    <CheckCircle2 className="h-5 w-5 text-[#4CAF50]" />
                  </div>
                  <div className="flex items-center justify-between p-4 bg-zinc-50 rounded-lg">
                    <span className="text-sm font-medium text-zinc-700">99% Uptime SLA</span>
                    <CheckCircle2 className="h-5 w-5 text-[#4CAF50]" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-[#2E7D32] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Ready to Transform Your Operations?
          </h2>
          <p className="text-lg text-white/90 mb-8 max-w-2xl mx-auto">
            Join food service professionals who are already using Zintli to streamline 
            their recipe management, supplier tracking, and cost optimization.
          </p>
          <Link to="/login">
            <Button 
              size="lg" 
              className="bg-white text-[#2E7D32] hover:bg-zinc-100 font-semibold px-8"
            >
              Access Admin Portal
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}