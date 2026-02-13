import { useState } from 'react';
import { Mail, Phone, MapPin, Send, CheckCircle2, MessageSquare, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const contactMethods = [
  {
    icon: Mail,
    title: 'Email Support',
    description: 'For general inquiries and technical support',
    value: 'support@zintli.app',
    href: 'mailto:support@zintli.app',
    color: 'bg-[#2E7D32]',
  },
  {
    icon: MessageSquare,
    title: 'Sales Inquiries',
    description: 'For demo requests and pricing information',
    value: 'sales@zintli.app',
    href: 'mailto:sales@zintli.app',
    color: 'bg-[#1976D2]',
  },
  {
    icon: Phone,
    title: 'Phone Support',
    description: 'Available for Enterprise customers',
    value: '+1 (555) 123-4567',
    href: 'tel:+15551234567',
    color: 'bg-[#FF6F00]',
  },
];

const faqs = [
  {
    question: 'How do I get started with Zintli?',
    answer: 'Getting started is easy! Simply create an account through our admin portal, set up your organization and locations, then begin adding your recipes and suppliers. Our onboarding team is available to help you configure your account.',
  },
  {
    question: 'Is my data secure with Zintli?',
    answer: 'Absolutely. We use end-to-end encryption, regular security audits, and comply with GDPR regulations. Your data is stored in secure EU data centers with robust backup and disaster recovery systems.',
  },
  {
    question: 'Can I import my existing recipes?',
    answer: 'Yes! Zintli supports importing recipes through CSV files and various standard formats. Our team can also assist with bulk imports during your onboarding process.',
  },
  {
    question: 'Do you offer mobile apps?',
    answer: 'Yes, Zintli offers native mobile applications for both iOS and Android, allowing you to manage recipes, suppliers, and orders from anywhere, even offline.',
  },
  {
    question: 'What kind of support do you offer?',
    answer: 'We offer email support for all users, with priority phone support for Enterprise customers. Our typical response time is under 2 hours for critical issues.',
  },
];

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    organization: '',
    subject: '',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // In a real implementation, this would send the form data to your backend
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 5000);
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Hero Header */}
      <div className="bg-gradient-to-br from-[#2E7D32] to-[#1B5E20] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 mb-4">
            <MessageSquare className="h-8 w-8" />
            <span className="text-lg font-medium text-white/80">Contact</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold">Get in Touch</h1>
          <p className="mt-2 text-white/80 max-w-2xl">
            Have questions about Zintli? We're here to help. Reach out to our team 
            for support, sales inquiries, or general questions.
          </p>
        </div>
      </div>

      {/* Contact Methods */}
      <section className="py-16 bg-zinc-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {contactMethods.map((method, index) => (
              <a
                key={index}
                href={method.href}
                className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow border border-zinc-200 group"
              >
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${method.color} text-white mb-4 group-hover:scale-110 transition-transform`}>
                  <method.icon className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-semibold text-zinc-900 mb-1">
                  {method.title}
                </h3>
                <p className="text-sm text-zinc-500 mb-3">
                  {method.description}
                </p>
                <span className="text-[#2E7D32] font-medium">
                  {method.value}
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Form & FAQs */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Contact Form */}
            <div>
              <h2 className="text-2xl font-bold text-zinc-900 mb-6">
                Send us a Message
              </h2>
              
              {submitted ? (
                <div className="bg-[#4CAF50]/10 border border-[#4CAF50]/30 rounded-lg p-6">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-6 w-6 text-[#4CAF50]" />
                    <div>
                      <h3 className="font-semibold text-zinc-900">Message Sent!</h3>
                      <p className="text-sm text-zinc-600">
                        Thank you for contacting us. We'll get back to you within 24 hours.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="John Doe"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email Address</Label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="john@example.com"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="organization">Organization (Optional)</Label>
                    <Input
                      id="organization"
                      value={formData.organization}
                      onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                      placeholder="Your Restaurant or Company"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="subject">Subject</Label>
                    <Input
                      id="subject"
                      value={formData.subject}
                      onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                      placeholder="How can we help?"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="message">Message</Label>
                    <textarea
                      id="message"
                      rows={5}
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder="Tell us more about your inquiry..."
                      className="w-full px-3 py-2 border border-zinc-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#2E7D32] focus:border-transparent resize-none"
                      required
                    />
                  </div>

                  <Button
                    type="submit"
                    className="w-full bg-[#2E7D32] hover:bg-[#1B5E20] text-white"
                    size="lg"
                  >
                    <Send className="mr-2 h-4 w-4" />
                    Send Message
                  </Button>
                </form>
              )}
            </div>

            {/* FAQs */}
            <div>
              <h2 className="text-2xl font-bold text-zinc-900 mb-6">
                Frequently Asked Questions
              </h2>
              <div className="space-y-4">
                {faqs.map((faq, index) => (
                  <div
                    key={index}
                    className="bg-zinc-50 rounded-lg p-4 border border-zinc-200"
                  >
                    <h3 className="font-semibold text-zinc-900 mb-2">
                      {faq.question}
                    </h3>
                    <p className="text-sm text-zinc-600 leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                ))}
              </div>

              {/* Response Time Notice */}
              <div className="mt-8 bg-[#2E7D32]/5 border border-[#2E7D32]/20 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-[#2E7D32] mt-0.5 shrink-0" />
                  <div>
                    <h3 className="font-semibold text-zinc-900 mb-1">
                      Response Times
                    </h3>
                    <p className="text-sm text-zinc-600">
                      We aim to respond to all inquiries within 24 hours during business days. 
                      For Enterprise customers with urgent issues, priority support is available 
                      with response times under 2 hours.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Office Location (Optional) */}
      <section className="py-16 bg-zinc-50 border-t border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <MapPin className="h-5 w-5 text-[#2E7D32]" />
            <span className="text-zinc-600">Headquarters</span>
          </div>
          <p className="text-zinc-900 font-medium">
            Zintli Technologies
          </p>
          <p className="text-zinc-600">
            123 Business District<br />
            City, Country 12345
          </p>
        </div>
      </section>
    </div>
  );
}