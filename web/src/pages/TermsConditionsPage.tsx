import { FileText, AlertCircle, Mail, CheckCircle2 } from 'lucide-react';

const sections = [
  {
    id: 'acceptance',
    title: '1. Acceptance of Terms',
    content: `By accessing or using the Zintli platform ("Service"), you agree to be bound by these Terms and Conditions ("Terms"). If you do not agree to these Terms, you must not use the Service.

These Terms constitute a legally binding agreement between you ("User," "you," or "your") and Zintli ("we," "us," or "our") regarding your use of the Service. By creating an account, accessing, or using the Service in any manner, you acknowledge that you have read, understood, and agree to be bound by these Terms.

If you are using the Service on behalf of an organization, you represent and warrant that you have the authority to bind that organization to these Terms, and "you" and "your" will refer to that organization.`
  },
  {
    id: 'definitions',
    title: '2. Definitions',
    content: `**"Service"** refers to the Zintli recipe and supplier management platform, including all features, functionality, and content provided through zintli.app and related applications.

**"User"** refers to any individual or entity that accesses or uses the Service, including administrators, managers, chefs, and procurement staff.

**"Organization"** refers to the business entity (restaurant, food service company, etc.) that has registered for the Service.

**"Content"** refers to all data, information, text, images, and materials uploaded, stored, or transmitted through the Service, including recipes, supplier information, and order data.

**"Account"** refers to the registered user profile that allows access to the Service.

**"Subscription"** refers to the paid or trial access to the Service granted to an Organization.`
  },
  {
    id: 'account-registration',
    title: '3. Account Registration and Security',
    content: `**3.1 Account Creation**
To use the Service, you must create an account by providing accurate, current, and complete information. You agree to update your information to keep it accurate and complete.

**3.2 Account Security**
You are responsible for:
- Maintaining the confidentiality of your account credentials
- All activities that occur under your account
- Notifying us immediately of any unauthorized access or security breach
- Ensuring that your account is used in compliance with these Terms

**3.3 Account Eligibility**
You must be at least 18 years old and have the legal capacity to enter into these Terms. The Service is intended for business use by food service professionals and organizations.

**3.4 Multi-User Accounts**
Organizations may create multiple user accounts for their staff. The Organization is responsible for:
- Managing user access and permissions
- Ensuring users comply with these Terms
- All actions taken by users under the Organization's account`
  },
  {
    id: 'service-usage',
    title: '4. Service Usage and Restrictions',
    content: `**4.1 Permitted Use**
You may use the Service to:
- Manage recipes, ingredients, and nutritional information
- Track suppliers and manage procurement processes
- Create and monitor orders and deliveries
- Analyze costs and generate reports
- Manage multi-location operations

**4.2 Prohibited Activities**
You agree not to:
- Use the Service for any illegal or unauthorized purpose
- Attempt to gain unauthorized access to any part of the Service
- Interfere with or disrupt the Service or servers
- Transmit any viruses, malware, or harmful code
- Scrape, crawl, or use automated methods to access the Service
- Resell, sublicense, or commercially exploit the Service without authorization
- Use the Service to store or transmit infringing, defamatory, or unlawful content
- Attempt to reverse engineer or extract source code from the Service

**4.3 Usage Limits**
We may establish limits on storage, API calls, or other usage metrics. Excessive usage that impacts Service performance may result in temporary restrictions.`
  },
  {
    id: 'content',
    title: '5. Content and Data',
    content: `**5.1 Your Content**
You retain all rights to the Content you upload to the Service. By uploading Content, you grant us a license to use, store, and process that Content solely for the purpose of providing and improving the Service.

**5.2 Content Responsibility**
You are solely responsible for:
- The accuracy and legality of your Content
- Ensuring you have the right to upload and share Content
- Complying with all applicable laws regarding data protection and privacy
- Not uploading Content that infringes on third-party rights

**5.3 Data Ownership**
- You retain ownership of all data you input into the Service
- We do not claim ownership of your business data, recipes, or supplier information
- Upon termination, you may export your data in a standard format

**5.4 Content Monitoring**
We reserve the right to review and remove any Content that violates these Terms or applicable laws, though we are not obligated to monitor Content.

**5.5 Backup Responsibility**
While we implement backup procedures, you are responsible for maintaining copies of critical business data. We recommend regular exports of important information.`
  },
  {
    id: 'payment',
    title: '6. Payment and Subscription Terms',
    content: `**6.1 Subscription Fees**
Access to certain features requires a paid subscription. Fees are specified at the time of purchase and may be updated with notice.

**6.2 Billing**
- Subscriptions are billed in advance on a monthly or annual basis
- Payment is due on the billing date
- Failed payments may result in service suspension
- All fees are exclusive of taxes unless stated otherwise

**6.3 Cancellation**
- You may cancel your subscription at any time
- Cancellation takes effect at the end of the current billing period
- No refunds for partial months or unused time
- Data retention after cancellation is subject to our Privacy Policy

**6.4 Changes to Pricing**
We may change subscription fees with 30 days' advance notice. Continued use after changes constitutes acceptance of new pricing.

**6.5 Free Trials**
- Free trials are limited to one per Organization
- We may require payment information to start a trial
- Trials automatically convert to paid subscriptions unless cancelled
- Features available during trial may be limited`
  },
  {
    id: 'intellectual-property',
    title: '7. Intellectual Property',
    content: `**7.1 Our Intellectual Property**
The Service, including all software, designs, logos, trademarks, and content provided by us, is protected by intellectual property laws. You are granted a limited, non-exclusive, non-transferable license to use the Service in accordance with these Terms.

**7.2 Restrictions**
You may not:
- Copy, modify, or create derivative works of the Service
- Remove copyright or proprietary notices
- Use our trademarks without written permission
- Frame or mirror any part of the Service without authorization

**7.3 Feedback**
Any feedback, suggestions, or ideas you provide may be used by us without restriction or compensation to you.`
  },
  {
    id: 'third-party',
    title: '8. Third-Party Services and Integrations',
    content: `**8.1 Third-Party Links**
The Service may contain links to third-party websites or services. We are not responsible for the content, policies, or practices of any third-party services.

**8.2 Integrations**
We may offer integrations with third-party services. Use of these integrations is subject to the third party's terms and policies. We do not warrant the availability or functionality of third-party integrations.

**8.3 API Usage**
If you access our API, you agree to:
- Comply with our API documentation and usage guidelines
- Not exceed rate limits or usage quotas
- Maintain security of API keys and credentials
- Not use the API in ways that could harm the Service or other users`
  },
  {
    id: 'disclaimers',
    title: '9. Disclaimers and Limitations of Liability',
    content: `**9.1 Service Provided "As Is"**
The Service is provided on an "as is" and "as available" basis without warranties of any kind, either express or implied. We do not guarantee that the Service will be uninterrupted, secure, or error-free.

**9.2 No Professional Advice**
The Service provides tools for recipe management and cost analysis but does not constitute professional financial, legal, or culinary advice. You are responsible for verifying the accuracy of calculations and complying with applicable regulations.

**9.3 Limitation of Liability**
To the maximum extent permitted by law:
- We are not liable for indirect, incidental, special, consequential, or punitive damages
- Our total liability for any claim shall not exceed the amount you paid for the Service in the 12 months preceding the claim
- We are not liable for damages resulting from your use of or inability to use the Service
- We are not liable for the accuracy of data you input or export

**9.4 Indemnification**
You agree to indemnify and hold us harmless from any claims, damages, or expenses arising from:
- Your use of the Service
- Your violation of these Terms
- Your Content or data
- Your violation of any third-party rights

**9.5 Force Majeure**
We are not liable for any failure or delay in performance due to circumstances beyond our reasonable control, including natural disasters, acts of government, or internet service disruptions.`
  },
  {
    id: 'termination',
    title: '10. Termination',
    content: `**10.1 Termination by You**
You may terminate your account at any time by following the account deletion process or contacting support. Termination takes effect immediately for free accounts or at the end of the billing period for paid subscriptions.

**10.2 Termination by Us**
We may suspend or terminate your account if:
- You violate these Terms
- You engage in fraudulent or illegal activities
- Your payment fails and is not resolved
- You misuse the Service in ways that harm other users or the platform
- Required by law or government request

**10.3 Effects of Termination**
Upon termination:
- Your access to the Service will cease
- We may delete your data in accordance with our Privacy Policy
- You remain liable for any amounts due
- Provisions regarding intellectual property, indemnification, and limitations of liability survive termination

**10.4 Data Retention**
After termination, we may retain certain data as required by law or for legitimate business purposes, such as fraud prevention or financial record-keeping.`
  },
  {
    id: 'governing-law',
    title: '11. Governing Law and Dispute Resolution',
    content: `**11.1 Governing Law**
These Terms are governed by and construed in accordance with the laws of [Jurisdiction], without regard to conflict of law principles.

**11.2 Dispute Resolution**
Any dispute arising from these Terms shall first be attempted to be resolved through good faith negotiation. If unresolved, disputes shall be settled through binding arbitration in accordance with [Arbitration Rules] or through the courts of [Jurisdiction].

**11.3 Class Action Waiver**
You agree that any proceedings will be conducted only on an individual basis and not in a class, consolidated, or representative action.

**11.4 Injunctive Relief**
Notwithstanding the above, either party may seek injunctive relief in court to prevent irreparable harm.`
  },
  {
    id: 'general',
    title: '12. General Provisions',
    content: `**12.1 Entire Agreement**
These Terms, together with our Privacy Policy, constitute the entire agreement between you and Zintli regarding the Service.

**12.2 Severability**
If any provision of these Terms is found to be unenforceable, the remaining provisions will continue in full force and effect.

**12.3 Waiver**
Our failure to enforce any right or provision of these Terms does not constitute a waiver of that right or provision.

**12.4 Assignment**
You may not assign or transfer these Terms without our prior written consent. We may assign these Terms in connection with a merger, acquisition, or sale of assets.

**12.5 Notices**
We may provide notices via email, posting on the Service, or other reasonable means. You are responsible for maintaining current contact information.

**12.6 Changes to Terms**
We may modify these Terms at any time. Material changes will be notified at least 30 days in advance. Continued use after changes constitutes acceptance.`
  },
  {
    id: 'contact',
    title: '13. Contact Information',
    content: `If you have any questions about these Terms, please contact us:

**Legal Department**
- Email: legal@zintli.app
- Address: Zintli Legal, [Business Address]

**Customer Support**
- Email: support@zintli.app
- For technical assistance and general inquiries

We strive to respond to all inquiries within 2 business days.`
  }
];

export default function TermsConditionsPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Hero Header */}
      <div className="bg-gradient-to-br from-[#1976D2] to-[#0D47A1] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 mb-4">
            <FileText className="h-8 w-8" />
            <span className="text-lg font-medium text-white/80">Legal</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold">Terms & Conditions</h1>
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
                      className="text-sm text-zinc-600 hover:text-[#1976D2] transition-colors block py-1"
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
              {/* Important Notice */}
              <div className="bg-[#FF9800]/10 border border-[#FF9800]/30 rounded-lg p-6 mb-8">
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-[#FF9800] mt-0.5 shrink-0" />
                  <div>
                    <h3 className="font-semibold text-zinc-900 mb-1">Important Notice</h3>
                    <p className="text-sm text-zinc-600">
                      Please read these Terms and Conditions carefully before using the Zintli platform. 
                      By accessing or using our services, you agree to be bound by these terms. If you 
                      do not agree, please do not use the Service.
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

              {/* Agreement Acceptance */}
              <div className="bg-[#4CAF50]/10 border border-[#4CAF50]/30 rounded-lg p-6 mt-12">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-[#4CAF50] mt-0.5 shrink-0" />
                  <div>
                    <h3 className="font-semibold text-zinc-900 mb-1">Your Agreement</h3>
                    <p className="text-sm text-zinc-600">
                      By using Zintli, you acknowledge that you have read, understood, and agree to be 
                      bound by these Terms and Conditions, as well as our Privacy Policy. If you have 
                      any questions or concerns, please contact us before using the Service.
                    </p>
                  </div>
                </div>
              </div>

              {/* Quick Contact */}
              <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-6 mt-8">
                <div className="flex items-center gap-3 mb-4">
                  <Mail className="h-5 w-5 text-[#1976D2]" />
                  <h3 className="font-semibold text-zinc-900">Questions About Our Terms?</h3>
                </div>
                <p className="text-sm text-zinc-600 mb-4">
                  If you have any questions about these Terms and Conditions or need clarification 
                  on any provision, please contact our legal team.
                </p>
                <a
                  href="mailto:legal@zintli.app"
                  className="inline-flex items-center gap-2 text-[#1976D2] hover:text-[#0D47A1] font-medium text-sm"
                >
                  legal@zintli.app
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}