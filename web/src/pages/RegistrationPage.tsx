import { useState, useEffect, useCallback } from "react"
import { Link } from "react-router-dom"
import { authApi } from "@/api/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const DEBOUNCE_MS = 400
const MIN_NAME_LENGTH = 2

export default function RegistrationPage() {
  const [organizationName, setOrganizationName] = useState("")
  const [email, setEmail] = useState("")
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [nameStatus, setNameStatus] = useState<"idle" | "checking" | "available" | "taken" | "too_short" | "error">("idle")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<{ generatedPassword: string; email: string } | null>(null)

  const checkName = useCallback(async (name: string) => {
    const trimmed = name.trim()
    if (trimmed.length < MIN_NAME_LENGTH) {
      setNameStatus("too_short")
      return
    }
    setNameStatus("checking")
    try {
      const result = await authApi.checkOrganizationNameAvailable(trimmed)
      const available = result?.available === true
      setNameStatus(available ? "available" : "taken")
    } catch {
      setNameStatus("error")
    }
  }, [])

  useEffect(() => {
    if (!organizationName.trim()) {
      setNameStatus("idle")
      return
    }
    if (organizationName.trim().length < MIN_NAME_LENGTH) {
      setNameStatus("too_short")
      return
    }
    const t = setTimeout(() => checkName(organizationName), DEBOUNCE_MS)
    return () => clearTimeout(t)
  }, [organizationName, checkName])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const canSubmit = nameStatus === "available" || (nameStatus === "error" && organizationName.trim().length >= MIN_NAME_LENGTH)
    if (!canSubmit) {
      if (nameStatus === "taken") setError("This organization name is already taken.")
      else if (nameStatus === "too_short" || organizationName.trim().length < MIN_NAME_LENGTH)
        setError(`Organization name must be at least ${MIN_NAME_LENGTH} characters.`)
      else setError("Please choose an available organization name.")
      return
    }
    setSubmitting(true)
    try {
      const data = await authApi.signup({
        organizationName: organizationName.trim(),
        email: email.trim(),
        firstName: firstName.trim() || undefined,
        lastName: lastName.trim() || undefined,
      })
      setSuccess({
        generatedPassword: data.generatedPassword,
        email: data.user?.email ?? email,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed")
    } finally {
      setSubmitting(false)
    }
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-2xl">Account created</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Your organization and account have been created. A verification email was sent to{" "}
              <strong>{success.email}</strong>.
            </p>
            <div className="rounded-md bg-muted border p-4 space-y-2">
              <Label className="text-xs text-muted-foreground">Your generated password (save it now)</Label>
              <div className="flex items-center gap-2">
                <Input
                  readOnly
                  value={success.generatedPassword}
                  className="font-mono"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => navigator.clipboard.writeText(success.generatedPassword)}
                >
                  Copy
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                You will need this password to sign in. We recommend changing it after your first login.
              </p>
            </div>
            <Button asChild className="w-full">
              <Link to="/login">Go to sign in</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Register your organization</CardTitle>
          <p className="text-sm text-muted-foreground">
            Create an organization and admin account. A password will be generated for you.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-md bg-destructive/10 border border-destructive/50 text-destructive px-4 py-3 text-sm">
                {error}
              </div>
            )}
            <div>
              <Label htmlFor="organizationName">Organization name</Label>
              <Input
                id="organizationName"
                type="text"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="My Company"
                required
                minLength={MIN_NAME_LENGTH}
                autoComplete="organization"
                className="mt-1"
              />
              {nameStatus === "checking" && (
                <p className="text-xs text-muted-foreground mt-1">Checking availability...</p>
              )}
              {nameStatus === "available" && (
                <p className="text-xs text-green-600 mt-1">This name is available.</p>
              )}
              {nameStatus === "taken" && (
                <p className="text-xs text-destructive mt-1">This organization name is already taken.</p>
              )}
              {nameStatus === "too_short" && organizationName.trim().length > 0 && (
                <p className="text-xs text-muted-foreground mt-1">Enter at least {MIN_NAME_LENGTH} characters.</p>
              )}
              {nameStatus === "error" && (
                <p className="text-xs text-amber-600 dark:text-amber-500 mt-1">
                  Could not check availability.{" "}
                  <button
                    type="button"
                    onClick={() => checkName(organizationName)}
                    className="underline font-medium hover:no-underline"
                  >
                    Try again
                  </button>
                  {" "}You can still try to create an account; we will check again on submit.
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                className="mt-1"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="firstName">First name</Label>
                <Input
                  id="firstName"
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  autoComplete="given-name"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="lastName">Last name</Label>
                <Input
                  id="lastName"
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  autoComplete="family-name"
                  className="mt-1"
                />
              </div>
            </div>
            <Button
              type="submit"
              disabled={
                submitting ||
                (nameStatus !== "available" && nameStatus !== "error") ||
                organizationName.trim().length < MIN_NAME_LENGTH
              }
              className="w-full"
            >
              {submitting ? "Creating account..." : "Create account"}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link to="/login" className="text-primary underline hover:no-underline">
                Sign in
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
