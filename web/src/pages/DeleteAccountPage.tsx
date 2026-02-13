import { useState } from 'react';
import { AlertTriangle, Trash2, CheckCircle2, X, Mail, Shield, Clock, Database, Lock, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Link, useSearchParams } from 'react-router-dom';

const consequences = [
  {
    icon: Database,
    title: 'Data Deletion',
    description: 'All your recipes, suppliers, orders, and organization data will be permanently deleted.',
  },
  {
    icon: X,
    title: 'Access Revocation',
    description: 'You will immediately lose access to all Zintli services and features.',
  },
  {
    icon: Mail,
    title: 'Communication Ceases',
    description: 'You will no longer receive any emails or notifications from Zintli.',
  },
  {
    icon: Shield,
    title: 'Irreversible Action',
    description: 'Account deletion cannot be undone. Data recovery is not possible after deletion.',
  },
];

export default function DeleteAccountPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const emailFromUrl = searchParams.get('email');

  const [email, setEmail] = useState(emailFromUrl || '');
  const [confirmation, setConfirmation] = useState('');
  const [reason, setReason] = useState('');
  const [step, setStep] = useState<'request' | 'verify' | 'confirmed'>(token ? 'verify' : 'request');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Handle initial deletion request (sends email with verification link)
  const handleRequestDeletion = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    
    try {
      // TODO: Replace with actual API call
      // await fetch('/api/account/delete-request', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ email, reason })
      // });
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      setStep('verify');
    } catch (err) {
      setError('Failed to send verification email. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Handle final deletion confirmation with token
  const handleConfirmDeletion = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    
    try {
      // TODO: Replace with actual API call
      // await fetch('/api/account/delete-confirm', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ token, email, confirmation })
      // });
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      setStep('confirmed');
    } catch (err) {
      setError('Failed to delete account. The link may have expired. Please request a new one.');
    } finally {
      setLoading(false);
    }
  };

  // Account Successfully Deleted State
  if (step === 'confirmed') {
    return (
      <div className="min-h-screen bg-white">
        <div className="bg-gradient-to-br from-[#2E7D32] to-[#1B5E20] text-white py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 mb-4">
              <CheckCircle2 className="h-8 w-8" />
              <span className="text-lg font-medium text-white/80">Account Deleted</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold">Account Successfully Deleted</h1>
          </div>
        </div>

        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="bg-[#4CAF50]/10 border border-[#4CAF50]/30 rounded-2xl p-8 text-center">
            <div className="flex justify-center mb-6">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#4CAF50] text-white">
                <CheckCircle2 className="h-8 w-8" />
              </div>
            </div>
            <h2 className="text-2xl font-bold text-zinc-900 mb-4">
              Your Account Has Been Deleted
            </h2>
            <p className="text-zinc-600 mb-6 max-w-lg mx-auto">
              Your account and all associated data have been permanently deleted from our systems. 
              You will receive a confirmation email shortly.
            </p>
            <Link to="/">
              <Button className="bg-[#2E7D32] hover:bg-[#1B5E20] text-white">
                Return to Home
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Check Email / Enter Verification Code State
  if (step === 'verify') {
    return (
      <div className="min-h-screen bg-white">
        <div className="bg-gradient-to-br from-[#1976D2] to-[#0D47A1] text-white py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 mb-4">
              <Mail className="h-8 w-8" />
              <span className="text-lg font-medium text-white/80">Email Verification</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold">Verify Your Identity</h1>
          </div>
        </div>

        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="bg-white border border-zinc-200 rounded-2xl shadow-lg p-8">
            {!token ? (
              // Waiting for user to check email
              <div className="text-center">
                <div className="flex justify-center mb-6">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#1976D2]/10 text-[#1976D2]">
                    <Mail className="h-8 w-8" />
                  </div>
                </div>
                <h2 className="text-2xl font-bold text-zinc-900 mb-4">
                  Check Your Email
                </h2>
                <p className="text-zinc-600 mb-6 max-w-lg mx-auto">
                  We've sent a verification link to <strong>{email}</strong>. Please check your 
                  inbox and click the link to confirm account deletion. The link will expire in 24 hours.
                </p>
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6 text-left">
                  <p className="text-sm text-amber-800">
                    <strong>Didn't receive the email?</strong> Check your spam folder or{' '}
                    <button 
                      onClick={() => setStep('request')} 
                      className="text-[#1976D2] hover:underline"
                    >
                      try again
                    </button>.
                  </p>
                </div>
                <button 
                  onClick={() => setStep('request')} 
                  className="text-zinc-500 hover:text-zinc-700 text-sm flex items-center justify-center gap-2 mx-auto"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Go Back
                </button>
              </div>
            ) : (
              // User clicked link from email - show final confirmation form
              <div>
                <div className="flex items-center gap-3 mb-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F44336]/10 text-[#F44336]">
                    <Lock className="h-5 w-5" />
                  </div>
                  <h2 className="text-xl font-bold text-zinc-900">
                    Final Confirmation Required
                  </h2>
                </div>
                
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
                  <p className="text-sm text-red-800">
                    <strong>Warning:</strong> You are about to permanently delete your account. 
                    This action cannot be undone.
                  </p>
                </div>

                {error && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
                    <p className="text-sm text-red-800">{error}</p>
                  </div>
                )}

                <form onSubmit={handleConfirmDeletion} className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="verify-email" className="text-zinc-700">
                      Confirm Email Address <span className="text-[#F44336]">*</span>
                    </Label>
                    <Input
                      id="verify-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="your@email.com"
                      required
                      className="border-zinc-300 focus:border-[#F44336] focus:ring-[#F44336]"
                    />
                    <p className="text-xs text-zinc-500">
                      Enter the email address associated with your account to verify your identity.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="confirmation" className="text-zinc-700">
                      Type "DELETE" to confirm <span className="text-[#F44336]">*</span>
                    </Label>
                    <Input
                      id="confirmation"
                      type="text"
                      value={confirmation}
                      onChange={(e) => setConfirmation(e.target.value)}
                      placeholder="DELETE"
                      required
                      pattern="DELETE"
                      className="border-zinc-300 focus:border-[#F44336] focus:ring-[#F44336] uppercase"
                    />
                    <p className="text-xs text-zinc-500">
                      This action cannot be undone. Please type DELETE in all caps to confirm.
                    </p>
                  </div>

                  <Button
                    type="submit"
                    disabled={loading || confirmation !== 'DELETE'}
                    className="w-full bg-[#F44336] hover:bg-[#D32F2F] text-white"
                    size="lg"
                  >
                    {loading ? (
                      <>
                        <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        Deleting Account...
                      </>
                    ) : (
                      <>
                        <Trash2 className="mr-2 h-4 w-4" />
                        Permanently Delete My Account
                      </>
                    )}
                  </Button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Initial Request Form
  return (
    <div className="min-h-screen bg-white">
      <div className="bg-gradient-to-br from-[#F44336] to-[#D32F2F] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 mb-4">
            <AlertTriangle className="h-8 w-8" />
            <span className="text-lg font-medium text-white/80">Account Management</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold">Delete Your Account</h1>
          <p className="mt-2 text-white/80 max-w-2xl">
            We're sorry to see you go. For security, we'll send you a verification email 
            to confirm this request.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div>
            <h2 className="text-2xl font-bold text-zinc-900 mb-6">
              Before You Delete Your Account
            </h2>
            
            <div className="space-y-6 mb-8">
              {consequences.map((item, index) => (
                <div key={index} className="flex items-start gap-4 p-4 bg-zinc-50 rounded-lg border border-zinc-200">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F44336]/10 text-[#F44336] shrink-0">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-zinc-900 mb-1">{item.title}</h3>
                    <p className="text-sm text-zinc-600">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-lg p-6">
              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
                <div>
                  <h3 className="font-semibold text-amber-900 mb-1">
                    Security Verification Required
                  </h3>
                  <p className="text-sm text-amber-800">
                    To protect your account, we require email verification before deletion. 
                    You'll receive a secure link that expires in 24 hours.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <div className="bg-white border border-zinc-200 rounded-2xl shadow-lg p-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F44336]/10 text-[#F44336]">
                  <Mail className="h-5 w-5" />
                </div>
                <h2 className="text-xl font-bold text-zinc-900">
                  Request Deletion
                </h2>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              )}

              <form onSubmit={handleRequestDeletion} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-zinc-700">
                    Email Address <span className="text-[#F44336]">*</span>
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your@email.com"
                    required
                    className="border-zinc-300 focus:border-[#F44336] focus:ring-[#F44336]"
                  />
                  <p className="text-xs text-zinc-500">
                    Enter the email address associated with your Zintli account.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reason" className="text-zinc-700">
                    Reason for Leaving (Optional)
                  </Label>
                  <textarea
                    id="reason"
                    rows={4}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Please let us know why you're leaving. Your feedback helps us improve."
                    className="w-full px-3 py-2 border border-zinc-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F44336] focus:border-transparent resize-none"
                  />
                </div>

                <div className="pt-4 border-t border-zinc-200">
                  <Button
                    type="submit"
                    disabled={loading || !email}
                    className="w-full bg-[#F44336] hover:bg-[#D32F2F] text-white"
                    size="lg"
                  >
                    {loading ? (
                      <>
                        <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        Sending Verification...
                      </>
                    ) : (
                      <>
                        <Mail className="mr-2 h-4 w-4" />
                        Send Verification Email
                      </>
                    )}
                  </Button>
                </div>

                <p className="text-xs text-zinc-500 text-center">
                  By clicking "Send Verification Email", you consent to receiving an email 
                  with a secure link to confirm account deletion.
                </p>
              </form>
            </div>

            <div className="mt-6 bg-zinc-50 border border-zinc-200 rounded-lg p-6">
              <h3 className="font-semibold text-zinc-900 mb-2">
                Not sure about deleting?
              </h3>
              <p className="text-sm text-zinc-600 mb-4">
                Before you go, consider these alternatives:
              </p>
              <ul className="space-y-2 text-sm text-zinc-600">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#2E7D32]" />
                  <a href="/contact" className="text-[#2E7D32] hover:underline">
                    Contact our support team
                  </a>
                  {' '}for help with any issues
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#2E7D32]" />
                  Temporarily disable your account instead
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#2E7D32]" />
                  Export your data before deletion
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
