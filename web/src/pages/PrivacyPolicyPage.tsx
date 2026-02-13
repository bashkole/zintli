import { Shield, Lock, Mail } from 'lucide-react';

const sections = [
  {
    id: 'introduction',
    title: '1. Introduction',
    content: `Welcome to Zintli ("we," "our," or "us"). We are committed to protecting your privacy and ensuring the security of your personal information. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our recipe and supplier management platform.

This Privacy Policy applies to all users of the Zintli platform, including restaurant operators, chefs, procurement teams, and administrators. By using our services, you consent to the data practices described in this policy.`
  },
  {
    id: 'information-we-collect',
    title: '2. Information We Collect',
    content: `We collect several types of information to provide and improve our services:

**2.1 Personal Information**
- Account information: name, email address, phone number, job title
- Organization details: company name, business address, tax identification numbers
- Authentication credentials: encrypted passwords and security tokens
- User preferences and settings

**2.2 Operational Data**
- Recipe data: ingredients, quantities, nutritional information, costs
- Supplier information: contact details, product catalogs, pricing
- Order data: purchase orders, delivery notes, invoices
- Location information: site addresses, operational hours
- User activity logs: login times, actions performed, system usage

**2.3 Technical Information**
- Device information: IP address, browser type, operating system
- Usage data: feature usage, performance metrics, error logs
- Cookies and similar tracking technologies

**2.4 Uploaded Data**
- CSV files containing sales data, stock takes, or other business data
- Documents, images, or other files you upload to the platform`
  },
  {
    id: 'how-we-use',
    title: '3. How We Use Your Information',
    content: `We use the collected information for the following purposes:

**3.1 Service Provision**
- Creating and managing user accounts
- Providing recipe management and nutritional analysis
- Processing supplier and order management functions
- Generating cost analysis and reporting
- Enabling multi-location operations and role-based access

**3.2 Platform Improvement**
- Analyzing usage patterns to improve functionality
- Developing new features based on user needs
- Optimizing performance and reliability
- Conducting research and analytics

**3.3 Communication**
- Sending important service notifications
- Providing customer support
- Sending marketing communications (with your consent)
- Delivering security alerts and updates

**3.4 Security and Compliance**
- Protecting against unauthorized access
- Detecting and preventing fraud
- Complying with legal obligations
- Maintaining audit trails for compliance purposes`
  },
  {
    id: 'data-sharing',
    title: '4. Data Sharing and Disclosure',
    content: `We may share your information in the following circumstances:

**4.1 Within Your Organization**
- Data is shared according to role-based access controls you configure
- Location managers can access data for their assigned locations
- Organization administrators have broader access based on permissions

**4.2 Service Providers**
We engage trusted third-party service providers to assist with:
- Cloud hosting and infrastructure
- Data analytics and processing
- Customer support services
- Email and communication services

These providers are contractually bound to protect your data and use it only for specified purposes.

**4.3 Legal Requirements**
We may disclose information when required by law, such as:
- Court orders or legal processes
- Government requests
- Protection of our rights, property, or safety
- Prevention of fraud or illegal activities

**4.4 Business Transfers**
In the event of a merger, acquisition, or sale of assets, user information may be transferred as part of the business transaction.`

  },
  {
    id: 'data-security',
    title: '5. Data Security',
    content: `We implement comprehensive security measures to protect your data:

**5.1 Technical Safeguards**
- End-to-end encryption for data transmission (TLS 1.3)
- Encryption at rest using industry-standard algorithms
- Regular security audits and vulnerability assessments
- Intrusion detection and prevention systems
- Multi-factor authentication support

**5.2 Organizational Measures**
- Role-based access control (RBAC)
- Regular security training for staff
- Incident response procedures
- Data backup and disaster recovery plans
- Third-party security certifications

**5.3 Data Retention**
We retain your data for as long as your account is active or as needed to provide services. Upon account deletion:
- Active data is retained for 30 days to allow for recovery
- After 30 days, data is securely deleted or anonymized
- Some data may be retained longer for legal or compliance purposes

**5.4 Breach Notification**
In the event of a data breach affecting your personal information, we will notify you within 72 hours in accordance with applicable data protection laws.`
  },
  {
    id: 'your-rights',
    title: '6. Your Data Protection Rights',
    content: `Depending on your location, you may have the following rights:

**6.1 Access and Portability**
- Request access to your personal information
- Receive a copy of your data in a portable format
- Understand how we process your information

**6.2 Correction and Deletion**
- Request correction of inaccurate information
- Request deletion of your personal data
- Object to certain types of processing

**6.3 Restriction and Objection**
- Restrict processing of your data
- Object to automated decision-making
- Withdraw consent where processing is based on consent

**6.4 Exercise Your Rights**
To exercise these rights, please contact us at privacy@zintli.app. We will respond within 30 days of receiving your request.

**6.5 Account Deletion**
You have the right to request deletion of your account and associated data. To initiate account deletion, please visit our [Delete Account](/delete-account) page or contact privacy@zintli.app.`
  },
  {
    id: 'cookies',
    title: '7. Cookies and Tracking Technologies',
    content: `We use cookies and similar technologies to enhance your experience:

**7.1 Types of Cookies**
- **Essential cookies**: Required for basic platform functionality
- **Performance cookies**: Help us understand how users interact with our platform
- **Functional cookies**: Remember your preferences and settings
- **Analytics cookies**: Help us improve our services

**7.2 Cookie Management**
You can manage cookie preferences through your browser settings. Note that disabling certain cookies may affect platform functionality.

**7.3 Third-Party Analytics**
We use analytics tools that may set cookies to collect information about platform usage. This data helps us understand user behavior and improve our services.`
  },
  {
    id: 'international',
    title: '8. International Data Transfers',
    content: `**8.1 Data Location**
Your data is primarily stored in secure data centers within the European Union. We implement appropriate safeguards for any data transfers outside the EU.

**8.2 GDPR Compliance**
For users in the European Economic Area (EEA), we comply with the General Data Protection Regulation (GDPR):
- We process data lawfully, fairly, and transparently
- We collect data for specified, explicit, and legitimate purposes
- We minimize data collection to what is necessary
- We ensure data accuracy and keep it up to date
- We limit storage to necessary time periods
- We ensure appropriate security measures
- We demonstrate accountability for data processing

**8.3 Standard Contractual Clauses**
When transferring data internationally, we use Standard Contractual Clauses approved by the European Commission to ensure adequate protection.`
  },
  {
    id: 'children',
    title: '9. Children\'s Privacy',
    content: `Zintli is designed for business use and is not intended for children under 16 years of age. We do not knowingly collect personal information from children. If you believe we have inadvertently collected information from a child, please contact us immediately at privacy@zintli.app, and we will take steps to delete such information.`
  },
  {
    id: 'changes',
    title: '10. Changes to This Privacy Policy',
    content: `We may update this Privacy Policy from time to time to reflect changes in our practices or legal requirements. We will notify you of any material changes by:
- Posting the updated policy on our platform
- Sending an email notification to registered users
- Displaying a prominent notice upon login

The "Last Updated" date at the top of this policy indicates when it was last revised. We encourage you to review this policy periodically.`
  },
  {
    id: 'contact',
    title: '11. Contact Us',
    content: `If you have any questions, concerns, or requests regarding this Privacy Policy or our data practices, please contact us:

**Data Protection Officer**
- Email: privacy@zintli.app
- Address: Zintli Data Protection, [Business Address]

**Support**
- Email: support@zintli.app
- For technical issues or general inquiries

We are committed to resolving any privacy concerns you may have.`
  }
];

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Hero Header */}
      <div className="bg-gradient-to-br from-[#2E7D32] to-[#1B5E20] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 mb-4">
            <Shield className="h-8 w-8" />
            <span className="text-lg font-medium text-white/80">Legal</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold">Privacy Policy</h1>
          <p className="mt-2 text-white/80">Last Updated: February 11, 2026</p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Table of Contents */}
          <aside className="hidden lg:block">
            <nav className="sticky top-24">
              <h3 className="text-sm font-semibold text-zinc-500 uppercase tracking-wider mb-4">
                Contents
              </h3>
              <ul className="space-y-2">
                {sections.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="text-sm text-zinc-600 hover:text-[#2E7D32] transition-colors block py-1"
                    >
                      {section.title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>

          {/* Main Content */}
          <div className="lg:col-span-3">
            <div className="prose prose-zinc max-w-none">
              <div className="bg-[#2E7D32]/5 border border-[#2E7D32]/20 rounded-lg p-6 mb-8">
                <div className="flex items-start gap-3">
                  <Lock className="h-5 w-5 text-[#2E7D32] mt-0.5 shrink-0" />
                  <div>
                    <h3 className="font-semibold text-zinc-900 mb-1">Your Privacy Matters</h3>
                    <p className="text-sm text-zinc-600">
                      Zintli is committed to protecting your personal information and ensuring 
                      transparency about how we handle your data. This policy explains our practices 
                      in clear, straightforward language.
                    </p>
                  </div>
                </div>
              </div>

              {sections.map((section) => (
                <section key={section.id} id={section.id} className="mb-12 scroll-mt-24">
                  <h2 className="text-xl font-bold text-zinc-900 mb-4">{section.title}</h2>
                  <div className="text-zinc-600 leading-relaxed whitespace-pre-line">
                    {section.content}
                  </div>
                </section>
              ))}

              {/* Quick Contact */}
              <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-6 mt-12">
                <div className="flex items-center gap-3 mb-4">
                  <Mail className="h-5 w-5 text-[#2E7D32]" />
                  <h3 className="font-semibold text-zinc-900">Questions About Privacy?</h3>
                </div>
                <p className="text-sm text-zinc-600 mb-4">
                  If you have any questions about this Privacy Policy or how we handle your data, 
                  please don't hesitate to contact our Data Protection Officer.
                </p>
                <a
                  href="mailto:privacy@zintli.app"
                  className="inline-flex items-center gap-2 text-[#2E7D32] hover:text-[#1B5E20] font-medium text-sm"
                >
                  privacy@zintli.app
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}