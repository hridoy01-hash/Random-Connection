import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Activity, ArrowLeft, Ban, CircleAlert, KeyRound, LogOut, Mail, MessageCircle, RefreshCw, ShieldCheck, Users, X } from "lucide-react";
import { api, getErrorMessage } from "../services/api.js";

function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("admin@gmail.com");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      await api.post("/admin/auth/login", { email, password });
      navigate("/admin", { replace: true });
    } catch (loginError) {
      setError(getErrorMessage(loginError));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#0b2031] px-4 py-10">
      <form onSubmit={submit} className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900"><ArrowLeft size={15} /> Back to site</Link>
        <span className="mt-8 grid h-12 w-12 place-items-center rounded-2xl bg-[#e6f7f8] text-[#009db8]"><ShieldCheck size={23} /></span>
        <p className="mt-6 text-xs font-bold uppercase tracking-[.2em] text-[#009db8]">Private area</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Admin sign in</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">Sign in with your admin account credentials.</p>
        {error && <p role="alert" className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
        <label className="mt-6 block text-sm font-medium">Email
          <input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-[#00a9c8]" />
        </label>
        <label className="mt-4 block text-sm font-medium">Password
          <input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-[#00a9c8]" />
        </label>
        <div className="mt-3 text-right"><Link to="/admin/forgot-password" className="text-sm font-medium text-[#008aa3] hover:underline">Forgot password?</Link></div>
        <button disabled={loading} className="mt-6 w-full rounded-xl bg-[#0b2031] px-4 py-3.5 font-semibold text-white hover:bg-[#123b52] disabled:opacity-60">{loading ? "Signing in…" : "Sign in securely"}</button>
      </form>
    </main>
  );
}

function AdminForgotPassword() {
  const [email, setEmail] = useState("admin@gmail.com");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/admin/auth/forgot-password", { email });
      setSent(true);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#0b2031] px-4 py-10">
      <form onSubmit={submit} className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
        <Link to="/admin/login" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900"><ArrowLeft size={15} /> Back to sign in</Link>
        <span className="mt-8 grid h-12 w-12 place-items-center rounded-2xl bg-[#e6f7f8] text-[#009db8]"><Mail size={21} /></span>
        <p className="mt-6 text-xs font-bold uppercase tracking-[.2em] text-[#009db8]">Account recovery</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Reset your password</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">We’ll email a single-use reset link to the admin account address. The link expires in 15 minutes.</p>
        {error && <p role="alert" className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
        {sent ? (
          <p role="status" className="mt-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-800">If an admin account exists for that email, a reset link has been sent. Check your inbox.</p>
        ) : (
          <>
            <label className="mt-6 block text-sm font-medium">Admin email
              <input type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-[#00a9c8]" />
            </label>
            <button disabled={loading} className="mt-6 w-full rounded-xl bg-[#0b2031] px-4 py-3.5 font-semibold text-white hover:bg-[#123b52] disabled:opacity-60">{loading ? "Sending link…" : "Email reset link"}</button>
          </>
        )}
      </form>
    </main>
  );
}

function AdminResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (password !== confirmation) {
      setError("The passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const response = await api.post("/admin/auth/reset-password", { token, newPassword: password });
      setMessage(response.data.data.message);
      setPassword("");
      setConfirmation("");
    } catch (resetError) {
      setError(getErrorMessage(resetError));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#0b2031] px-4 py-10">
      <form onSubmit={submit} className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
        <Link to="/admin/login" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900"><ArrowLeft size={15} /> Back to sign in</Link>
        <span className="mt-8 grid h-12 w-12 place-items-center rounded-2xl bg-[#e6f7f8] text-[#009db8]"><KeyRound size={21} /></span>
        <p className="mt-6 text-xs font-bold uppercase tracking-[.2em] text-[#009db8]">Secure account</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Choose a new password</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">Use at least 12 characters. Reset links can only be used once.</p>
        {error && <p role="alert" className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
        {message && <p role="status" className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</p>}
        {!token ? (
          <p className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">This reset link is incomplete. Request a new one to continue.</p>
        ) : !message && (
          <>
            <label className="mt-6 block text-sm font-medium">New password
              <input type="password" autoComplete="new-password" minLength={12} maxLength={200} required value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-[#00a9c8]" />
            </label>
            <label className="mt-4 block text-sm font-medium">Confirm new password
              <input type="password" autoComplete="new-password" minLength={12} maxLength={200} required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-[#00a9c8]" />
            </label>
            <button disabled={loading} className="mt-6 w-full rounded-xl bg-[#0b2031] px-4 py-3.5 font-semibold text-white hover:bg-[#123b52] disabled:opacity-60">{loading ? "Updating password…" : "Update password"}</button>
          </>
        )}
        {message && <Link to="/admin/login" className="mt-6 block text-center text-sm font-semibold text-[#008aa3] hover:underline">Continue to sign in</Link>}
      </form>
    </main>
  );
}

function AdminDashboard() {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState(null);
  const [reports, setReports] = useState([]);
  const [admin, setAdmin] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profile, setProfile] = useState({ currentPassword: "", newEmail: "", newPassword: "" });
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");

  async function loadData() {
    setBusy(true);
    setError("");
    try {
      const [dashboardResponse, reportsResponse, adminResponse] = await Promise.all([
        api.get("/admin/dashboard"),
        api.get("/admin/reports?limit=20"),
        api.get("/admin/auth/me")
      ]);
      setDashboard(dashboardResponse.data.data);
      setReports(reportsResponse.data.data.reports);
      setAdmin(adminResponse.data.data.admin);
    } catch (loadError) {
      if (loadError.response?.status === 401) navigate("/admin/login", { replace: true });
      else setError(getErrorMessage(loadError));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => { loadData(); }, []);

  async function review(reportId, status) {
    try {
      await api.patch(`/admin/reports/${reportId}`, { status, moderatorNote: "" });
      await loadData();
    } catch (reviewError) {
      setError(getErrorMessage(reviewError));
    }
  }

  async function logout() {
    await api.post("/admin/auth/logout");
    navigate("/admin/login", { replace: true });
  }

  async function updateProfile(event) {
    event.preventDefault();
    setProfileError("");
    setProfileMessage("");
    const changes = {
      currentPassword: profile.currentPassword,
      ...(profile.newEmail.trim() ? { newEmail: profile.newEmail.trim() } : {}),
      ...(profile.newPassword ? { newPassword: profile.newPassword } : {})
    };
    try {
      const response = await api.patch("/admin/auth/profile", changes);
      setAdmin(response.data.data.admin);
      setProfile({ currentPassword: "", newEmail: "", newPassword: "" });
      setProfileMessage("Account updated. Other admin sessions were signed out.");
    } catch (updateError) {
      setProfileError(getErrorMessage(updateError));
    }
  }

  const metricCards = dashboard ? [
    ["Online sessions", dashboard.metrics.onlineUsers, Users],
    ["Waiting to match", dashboard.metrics.waitingUsers, Activity],
    ["Active rooms", dashboard.metrics.activeRooms, MessageCircle],
    ["Pending reports", dashboard.metrics.pendingReports, CircleAlert],
    ["Conversations", dashboard.metrics.totalRooms, MessageCircle],
    ["Restricted sessions", dashboard.metrics.bannedUsers, Ban]
  ] : [];

  return (
    <main className="min-h-screen bg-[#f4f7f8] text-slate-900">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 sm:px-8">
        <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#0b2031] text-[#50d6e8]"><ShieldCheck size={19} /></span><div><h1 className="font-semibold">Safety dashboard</h1><p className="text-xs text-slate-400">Moderator workspace</p></div></div>
        <div className="flex items-center gap-2"><button onClick={loadData} disabled={busy} className="rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50" title="Refresh"><RefreshCw size={17} className={busy ? "animate-spin" : ""} /></button><button onClick={() => { setProfileOpen(true); setProfileError(""); setProfileMessage(""); }} className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"><KeyRound size={16} /><span className="hidden sm:inline">Account</span></button><button onClick={logout} className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"><LogOut size={16} /><span className="hidden sm:inline">Sign out</span></button></div>
      </header>
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <div><p className="text-xs font-bold uppercase tracking-[.2em] text-[#009db8]">Overview</p><h2 className="mt-2 text-3xl font-semibold tracking-tight">Welcome back</h2><p className="mt-2 text-sm text-slate-500">Current service status and conversations needing attention.</p></div>
        {error && <div role="alert" className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {metricCards.map(([label, value, Icon]) => <article key={label} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center justify-between"><p className="text-sm text-slate-500">{label}</p><Icon size={18} className="text-[#00a9c8]" /></div><p className="mt-3 text-3xl font-semibold">{value}</p></article>)}
        </div>
        <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h3 className="font-semibold">Recent safety reports</h3><p className="mt-1 text-xs text-slate-400">Limited report evidence is visible to moderators.</p></div><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">{dashboard?.metrics.pendingReports ?? 0} pending</span></div>
          {!reports.length ? <div className="px-5 py-12 text-center text-sm text-slate-400">{busy ? "Loading reports…" : "No reports to review."}</div> : <div className="divide-y divide-slate-100">
            {reports.map((report) => <article key={report._id} className="p-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-600">{report.reason.replaceAll("-", " ")}</span><span className="text-xs text-slate-400">{new Date(report.createdAt).toLocaleString()}</span><span className="text-xs text-slate-400">· {report.status}</span></div>
                  {report.description && <p className="mt-3 text-sm text-slate-700">{report.description}</p>}
                  {report.evidence?.length > 0 && <div className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3">{report.evidence.map((item, index) => <p key={`${report._id}-${index}`} className="text-sm leading-6 text-slate-600">“{item.content}”</p>)}</div>}
                  <p className="mt-2 break-all text-[11px] text-slate-400">Report {report._id} · Room {report.roomId}</p>
                </div>
                {report.status === "pending" && <div className="flex shrink-0 gap-2"><button onClick={() => review(report._id, "dismissed")} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Dismiss</button><button onClick={() => review(report._id, "reviewed")} className="rounded-lg bg-[#0b2031] px-3 py-2 text-xs font-semibold text-white hover:bg-[#123b52]">Mark reviewed</button></div>}
              </div>
            </article>)}
          </div>}
        </section>
        <p className="mt-5 text-xs leading-5 text-slate-400">This initial dashboard provides session/room counts and report review. Use moderation decisions carefully; reports alone are not proof of misconduct.</p>
      </div>
      {profileOpen && <div className="fixed inset-0 z-30 grid place-items-center bg-slate-950/40 p-4">
        <form onSubmit={updateProfile} className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl sm:p-8" role="dialog" aria-modal="true" aria-labelledby="profile-title">
          <div className="flex items-start justify-between gap-4">
            <div><p className="text-xs font-bold uppercase tracking-[.2em] text-[#009db8]">Admin account</p><h2 id="profile-title" className="mt-2 text-2xl font-semibold">Email & password</h2><p className="mt-2 text-sm text-slate-500">Signed in as {admin?.email}</p></div>
            <button type="button" onClick={() => setProfileOpen(false)} aria-label="Close account settings" className="rounded-full p-2 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
          </div>
          {profileError && <p role="alert" className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{profileError}</p>}
          {profileMessage && <p role="status" className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{profileMessage}</p>}
          <label className="mt-6 block text-sm font-medium">Current password
            <input required type="password" autoComplete="current-password" value={profile.currentPassword} onChange={(event) => setProfile((current) => ({ ...current, currentPassword: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-[#00a9c8]" />
          </label>
          <label className="mt-4 block text-sm font-medium"><span className="inline-flex items-center gap-2"><Mail size={15} /> New email <span className="font-normal text-slate-400">optional</span></span>
            <input type="email" autoComplete="email" value={profile.newEmail} onChange={(event) => setProfile((current) => ({ ...current, newEmail: event.target.value }))} placeholder={admin?.email || "name@example.com"} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-[#00a9c8]" />
          </label>
          <label className="mt-4 block text-sm font-medium"><span className="inline-flex items-center gap-2"><KeyRound size={15} /> New password <span className="font-normal text-slate-400">optional</span></span>
            <input type="password" autoComplete="new-password" minLength={12} maxLength={200} value={profile.newPassword} onChange={(event) => setProfile((current) => ({ ...current, newPassword: event.target.value }))} placeholder="At least 12 characters" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-[#00a9c8]" />
          </label>
          <p className="mt-3 text-xs leading-5 text-slate-400">Enter your current password to confirm. Changing credentials signs out other admin sessions.</p>
          <button type="submit" disabled={!profile.newEmail.trim() && !profile.newPassword} className="mt-5 w-full rounded-xl bg-[#0b2031] px-4 py-3.5 font-semibold text-white hover:bg-[#123b52] disabled:cursor-not-allowed disabled:opacity-50">Save account changes</button>
        </form>
      </div>}
    </main>
  );
}

export default function AdminPage() {
  const location = useLocation();
  if (location.pathname.endsWith("/login")) return <AdminLogin />;
  if (location.pathname.endsWith("/forgot-password")) return <AdminForgotPassword />;
  if (location.pathname.endsWith("/reset-password")) return <AdminResetPassword />;
  return <AdminDashboard />;
}
