import { zodResolver } from "@hookform/resolvers/zod";
import { Clock, Eye, EyeOff, MailCheck, ShieldCheck } from "lucide-react";
import { forwardRef, useEffect, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";

import { HOME_FOR, hasConsented, recordConsent } from "@/components/AppShell";
import { Disclaimer, describeError } from "@/components/feedback";
import { Button, Card, FieldError, Input, Label, Select } from "@/components/ui/primitives";
import { useAuth } from "@/hooks/useAuth";
import { useApi } from "@/lib/services";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

// Same rule as the server: at least 8 characters with a letter and a number.
const newPassword = z.string().min(8, "Use at least 8 characters.").max(128)
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), "Use at least one letter and one number.");

export const signupSchema = z.object({
  full_name: z.string().trim().min(2, "Enter your full name."),
  email: z.string().trim().email("Enter a valid email address."),
  password: newPassword,
  requested_role: z.enum(["health_worker", "specialist"]),
});

export const resetSchema = z.object({
  password: newPassword,
  confirm: z.string(),
}).refine((v) => v.password === v.confirm, { path: ["confirm"], message: "The passwords do not match." });

function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-4 py-8">
      <div className="flex flex-col items-center gap-2 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground"><Eye aria-hidden /></span>
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="text-sm text-muted-foreground">Retinal screening and referral support for primary health centres</p>
      </div>
      {children}
      <Disclaimer />
    </main>
  );
}

// forwardRef so React Hook Form's register() ref reaches the real <input>.
const PasswordInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid: boolean }>(
  ({ id, invalid, ...props }, ref) => {
    const [visible, setVisible] = useState(false);
    return (
      <div className="relative">
        <Input ref={ref} id={id} type={visible ? "text" : "password"} aria-invalid={invalid} className="pr-12" {...props} />
        <button type="button" onClick={() => setVisible((v) => !v)} aria-label={visible ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground">
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    );
  },
);
PasswordInput.displayName = "PasswordInput";

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });
  const { errors, isSubmitting } = form.formState;

  if (user) return <Navigate to={HOME_FOR[user.role]} replace />;

  const onSubmit = form.handleSubmit(async ({ email, password }) => {
    setServerError(null);
    try {
      const me = await login(email, password);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(hasConsented() ? from ?? HOME_FOR[me.role] : "/consent", { replace: true });
    } catch (error) {
      setServerError(describeError(error));
    }
  });

  return (
    <AuthLayout title="Sign in">
      <Card className="p-4">
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="username" aria-invalid={!!errors.email}
              aria-describedby="email-error" {...form.register("email")} />
            <FieldError id="email-error" message={errors.email?.message} />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="password">Password</Label>
            <PasswordInput id="password" autoComplete="current-password" invalid={!!errors.password}
              aria-describedby="password-error" {...form.register("password")} />
            <FieldError id="password-error" message={errors.password?.message} />
          </div>
          {serverError && <p role="alert" className="text-sm text-destructive">{serverError}</p>}
          <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Signing in..." : "Sign in"}</Button>
          <Link to="/forgot-password" className="text-center text-sm text-primary underline">Forgot password?</Link>
        </form>
      </Card>
      <p className="text-center text-sm">New health worker? <Link to="/signup" className="font-medium text-primary underline">Create an account</Link></p>
      <p className="text-center text-sm"><Link to="/privacy" className="text-primary underline">Privacy and terms of use</Link></p>
    </AuthLayout>
  );
}

export function SignupPage() {
  const { user, register } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const form = useForm<z.infer<typeof signupSchema>>({
    resolver: zodResolver(signupSchema),
    defaultValues: { full_name: "", email: "", password: "", requested_role: "health_worker" },
  });
  const { errors, isSubmitting } = form.formState;

  if (user) return <Navigate to={HOME_FOR[user.role]} replace />;

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    try {
      await register(values);
      setSubmitted(true);
    } catch (error) {
      setServerError(describeError(error));
    }
  });

  if (submitted) {
    return (
      <AuthLayout title="Account created">
        <Card className="flex flex-col gap-3 p-4 text-sm" role="status">
          <p className="flex items-center gap-2 font-medium"><Clock aria-hidden className="h-5 w-5 text-primary" />Waiting for administrator approval</p>
          <p>Your request is <strong>pending</strong>. An administrator will confirm who you are, then
            approve or reject it (they may also grant a different role). You cannot sign in until it is approved.</p>
          <Link to="/login" className="font-medium text-primary underline">Back to sign in</Link>
        </Card>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Create account">
      <Card className="p-4">
        <p className="mb-3 text-sm text-muted-foreground">
          For health facility staff only. Signing up sends a request: an administrator approves it before your first
          sign-in, and the role you ask for grants nothing until then. Patients do not need an account: the health
          worker registers them and gives them a patient code.
        </p>
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <Label htmlFor="full_name">Full name</Label>
            <Input id="full_name" autoComplete="name" aria-invalid={!!errors.full_name} aria-describedby="name-error" {...form.register("full_name")} />
            <FieldError id="name-error" message={errors.full_name?.message} />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} aria-describedby="email-error" {...form.register("email")} />
            <FieldError id="email-error" message={errors.email?.message} />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="password">Password</Label>
            <PasswordInput id="password" autoComplete="new-password" invalid={!!errors.password} aria-describedby="password-error" {...form.register("password")} />
            <FieldError id="password-error" message={errors.password?.message} />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="requested_role">I am requesting access as</Label>
            <Select id="requested_role" {...form.register("requested_role")}>
              <option value="health_worker">Health worker</option>
              <option value="specialist">Specialist</option>
            </Select>
          </div>
          {serverError && <p role="alert" className="text-sm text-destructive">{serverError}</p>}
          <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Creating account..." : "Create account"}</Button>
        </form>
      </Card>
      <p className="text-center text-sm">Already registered? <Link to="/login" className="font-medium text-primary underline">Sign in</Link></p>
      <p className="text-center text-xs text-muted-foreground">
        By creating an account you agree to the <Link to="/privacy" className="text-primary underline">privacy policy and terms of use</Link>.
      </p>
    </AuthLayout>
  );
}

export const PRIVACY_VERSION = "1.1";
export const PRIVACY_UPDATED = "2026-11-16";

// Every factual sentence is checked against the code in docs/privacy_promises_check.md; change both together.
const PRIVACY_SECTIONS: { id: string; title: string; body: ReactNode }[] = [
  { id: "what-it-is", title: "What this app is", body: <>
    <p>A screening and referral support tool for health facility staff. It first checks that the photo is usable and
      shows the back of an eye. Then trained models look at it and the app suggests whether a specialist should see it.</p>
    <p>It does <strong>not</strong> give a diagnosis. It has not been clinically validated.</p>
    <p>Cases sent for review wait in a queue until a specialist reviews them. Some cases, such as borderline results, are
      sent automatically. Others are sent when the health worker taps "Ask a specialist".</p></> },
  { id: "patients", title: "What is stored about patients", body: <>
    <p>Patients are identified by a <strong>patient code</strong> that the app creates, not by a name. There is no field
      for patient names, phone numbers or ID numbers.</p>
    <p>A patient record holds the code, who registered the patient and when, and optionally year of birth, sex and
      whether the patient has diabetes.</p>
    <p>Each screening stores the eye photo, which eye it is, when it was taken, who took it, the consent confirmation,
      photo quality scores, the model results and any specialist review.</p>
    <p>Notes, questions and reasons are saved exactly as typed. Do not type patient names in them.</p></> },
  { id: "consent", title: "Consent for every screening", body: <>
    <p>Before each screening the health worker must tick a box to confirm that the patient agreed to the photo and the
      screening. The server refuses a screening without it, including screenings saved offline.</p>
    <p>The app cannot check that the patient really agreed. It relies on the health worker.</p></> },
  { id: "accounts", title: "Staff accounts", body: <>
    <p>An account holds your name, email, the role you asked for, the role you were given, the account status and the
      date it was created. If an administrator sets them, it also holds your facility and specialties. If a request is
      rejected, the reason is stored.</p>
    <p>Your password is never stored. Only an <strong>Argon2id hash</strong> of it is kept.</p>
    <p>Signing up only sends a request. An administrator approves or rejects it before you can sign in. The app itself
      does not check anyone's identity or qualifications.</p>
    <p>Your email is your sign-in name. It is also used for password reset links and to tell you the administrator's
      decision. If the server has no email service set up, these messages are saved in a folder on the server instead
      of being sent.</p></> },
  { id: "access", title: "Who can see what", body: <>
    <p>Access depends on your role and is checked by the server, not only on screen.</p>
    <p>Health workers see only the patients they registered and their own screenings.</p>
    <p>Specialists see every case sent for specialist review, with its photo and patient record. They do not see other
      screenings.</p>
    <p>Administrators manage staff accounts, so they see staff names and emails. For screenings they see counts only:
      no photos, patient codes or individual results.</p></> },
  { id: "audit", title: "Audit log", body: <>
    <p>The app records who did what and when: sign-ins, failed sign-ins, screenings, reviews and account changes.</p>
    <p>Each entry holds the account id, the action, the type and id of the record involved, and the time. It never holds
      photos, names or patient details.</p></> },
  { id: "sign-in-limits", title: "Sign-in limits and network addresses", body: <>
    <p>To slow down password guessing, the server counts failed sign-ins for each email and network (IP) address. After
      5 failures, that email cannot sign in from that address for up to 15 minutes. Sign-ups are limited to 5 per
      network address per hour.</p>
    <p>These counts are kept only in the server's memory. They are not saved in the database and are cleared when the
      server restarts.</p>
    <p>Like most web servers, the server's console log shows the network address and the page address of each request.
      How long that log is kept depends on how the server is run.</p></> },
  { id: "other-companies", title: "Other companies", body: <>
    <p>The app does not load fonts, scripts or analytics from other companies. It only talks to its own server.</p></> },
  { id: "offline", title: "Offline use", body: <>
    <p>Photos taken while offline are saved in this browser on this device. They are sent when the connection returns.</p>
    <p>They stay in the browser after they are sent. The app does not delete them, and signing out does not remove
      them. To remove them, clear this site's data in the browser settings.</p></> },
  { id: "retention", title: "How long data is kept", body: <>
    <p>Nothing is deleted automatically. Automatic deletion and time limits are not built.</p>
    <p>Patients, screenings, results, reviews, accounts and the audit log are kept with no time limit. The app cannot
      delete a patient or an account. An account can only be deactivated.</p></> },
  { id: "removal", title: "Removing a screening", body: <>
    <p>A health worker can remove a screening they made, with a reason. The photo is deleted from the server and the
      screening disappears from every list.</p>
    <p>The record, its results, its review history and the audit entry are kept. A copy saved in this browser for
      offline use is not deleted.</p></> },
  { id: "models", title: "Limits of the models", body: <>
    <p>The models were trained and tested on public photo collections, not on photos from clinics like this one or from
      phone camera lenses.</p>
    <p>Glaucoma: on the test photos only about 1 in 10 glaucoma flags was a real case. Most glaucoma flags are false
      alarms.</p>
    <p>The 1 to 5 severity band is shown for diabetic retinopathy only. It is an estimate from the model score, not a
      clinical grade.</p></> },
  { id: "terms", title: "Terms of use", body: <>
    <p>This app is a student capstone project. It is provided as is, without any warranty.</p>
    <p>Use it only as a screening aid. Follow your local referral guidance. Do not use it as a medical device or to make
      a diagnosis.</p>
    <p>By creating an account you agree to these terms and to the data handling described on this page.</p></> },
];

/** Privacy policy and terms of use. Public, so it can be read before signing up. */
export function PrivacyPage() {
  const { hash } = useLocation();
  // Content renders after the browser's own jump, so deep links such as /privacy#terms scroll here.
  useEffect(() => { if (hash) document.getElementById(hash.slice(1))?.scrollIntoView(); }, [hash]);

  return (
    <AuthLayout title="Privacy and terms of use">
      <p className="text-center text-sm text-muted-foreground">Version {PRIVACY_VERSION} · Last updated {PRIVACY_UPDATED}</p>
      <Card className="p-4 text-sm">
        <nav aria-labelledby="on-this-page">
          <h2 id="on-this-page" className="mb-2 font-semibold">On this page</h2>
          <ol className="list-decimal space-y-1 pl-5">
            {PRIVACY_SECTIONS.map((s) => (
              <li key={s.id}><a href={`#${s.id}`} className="text-primary underline">{s.title}</a></li>
            ))}
          </ol>
        </nav>
      </Card>
      <Card className="flex flex-col gap-5 p-4 text-sm">
        {PRIVACY_SECTIONS.map((s) => (
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="flex scroll-mt-4 flex-col gap-2">
            <h2 id={`${s.id}-title`} className="text-base font-semibold">{s.title}</h2>
            {s.body}
          </section>
        ))}
      </Card>
      <p className="text-center text-sm"><Link to="/" className="font-medium text-primary underline">Back to the app</Link></p>
    </AuthLayout>
  );
}

export function ForgotPasswordPage() {
  const api = useApi();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<{ email: string }>({ resolver: zodResolver(loginSchema.pick({ email: true })), defaultValues: { email: "" } });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async ({ email }) => {
    setServerError(null);
    try {
      await api.auth.forgotPassword(email);
      setSentTo(email);
    } catch (error) {
      setServerError(describeError(error));
    }
  });

  return (
    <AuthLayout title="Reset password">
      <Card className="p-4">
        {sentTo ? (
          <div role="status" className="flex flex-col gap-2 text-sm">
            <p className="flex items-center gap-2 font-medium"><MailCheck aria-hidden className="h-5 w-5 text-primary" />Check your email</p>
            <p>If an account exists for <strong>{sentTo}</strong>, we have sent a link to choose a new password.
              The link works once and expires in 30 minutes.</p>
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">Enter the email you signed up with. We will send you a link to choose a new password.</p>
            <div className="flex flex-col gap-1">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" autoComplete="username" aria-invalid={!!errors.email}
                aria-describedby="email-error" {...form.register("email")} />
              <FieldError id="email-error" message={errors.email?.message} />
            </div>
            {serverError && <p role="alert" className="text-sm text-destructive">{serverError}</p>}
            <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Sending..." : "Send reset link"}</Button>
          </form>
        )}
      </Card>
      <p className="text-center text-sm"><Link to="/login" className="font-medium text-primary underline">Back to sign in</Link></p>
    </AuthLayout>
  );
}

export function ResetPasswordPage() {
  const api = useApi();
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<z.infer<typeof resetSchema>>({ resolver: zodResolver(resetSchema), defaultValues: { password: "", confirm: "" } });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async ({ password }) => {
    setServerError(null);
    try {
      await api.auth.resetPassword(token, password);
      setDone(true);
    } catch (error) {
      setServerError(describeError(error));
    }
  });

  return (
    <AuthLayout title="Choose a new password">
      <Card className="p-4">
        {done ? (
          <div role="status" className="flex flex-col gap-2 text-sm">
            <p className="font-medium">Password changed.</p>
            <p>For safety you have been signed out on every device.</p>
            <Link to="/login" className="font-medium text-primary underline">Sign in with your new password</Link>
          </div>
        ) : !token ? (
          <p role="alert" className="text-sm text-destructive">This link is incomplete. Open the link from the email again, or request a new one.</p>
        ) : (
          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <Label htmlFor="password">New password</Label>
              <PasswordInput id="password" autoComplete="new-password" invalid={!!errors.password} aria-describedby="password-error" {...form.register("password")} />
              <FieldError id="password-error" message={errors.password?.message} />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="confirm">Repeat new password</Label>
              <PasswordInput id="confirm" autoComplete="new-password" invalid={!!errors.confirm} aria-describedby="confirm-error" {...form.register("confirm")} />
              <FieldError id="confirm-error" message={errors.confirm?.message} />
            </div>
            {serverError && <p role="alert" className="text-sm text-destructive">{serverError}</p>}
            <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Saving..." : "Save new password"}</Button>
          </form>
        )}
      </Card>
      <p className="text-center text-sm"><Link to="/forgot-password" className="font-medium text-primary underline">Request a new link</Link></p>
    </AuthLayout>
  );
}

export function ConsentPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [checked, setChecked] = useState(false);
  if (!user) return <Navigate to="/login" replace />;

  return (
    <AuthLayout title="Before you start">
      <Card className="flex flex-col gap-3 p-4 text-sm">
        <p className="flex items-center gap-2 font-medium"><ShieldCheck aria-hidden className="h-5 w-5 text-primary" />How to use this tool safely</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>It gives <strong>screening support</strong>, not a diagnosis. A specialist confirms every referral.</li>
          <li>Each condition has its own trained model with known limits (see About). Glaucoma results are weak: most glaucoma flags are false alarms.</li>
          <li>The severity band is an <strong>estimate</strong> from the model score, not a clinical grade.</li>
          <li>Use patient codes, not names. Only capture images with the patient's consent.</li>
          <li>Offline, photos are saved on this device and analysed after they sync.</li>
        </ul>
        <p>What is stored and who can see it: <Link to="/privacy" className="text-primary underline">privacy and terms of use</Link>.</p>
        <label className="flex items-start gap-2">
          <input type="checkbox" className="mt-1 h-4 w-4" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
          I understand and will follow local referral guidance.
        </label>
        <Button disabled={!checked} onClick={() => { recordConsent(); navigate(HOME_FOR[user.role], { replace: true }); }}>Continue</Button>
      </Card>
    </AuthLayout>
  );
}
