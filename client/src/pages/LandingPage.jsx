import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowDown, ArrowRight, Check, ChevronDown, HeartHandshake, LockKeyhole,
  MessageCircle, ShieldCheck, Sparkles, Users, X
} from "lucide-react";

const faqs = [
  ["Is it really anonymous?", "You can start without an account or profile. We use a short-lived private session to connect you, and never show your session reference to other chatters."],
  ["Are conversations saved?", "Normal chat messages are kept only in temporary server memory while a room is active. If you send a report, a small amount of recent message evidence may be retained for moderator review."],
  ["How do I end a conversation?", "Use Next to leave this chat and look for someone new, or Leave to disconnect. You can also block or report a person from inside the chat."],
  ["Who can use the service?", "This service is intended for adults 18 and older. You must confirm that you are an adult before starting a conversation."]
];

export default function LandingPage() {
  const navigate = useNavigate();
  const [openFaq, setOpenFaq] = useState(0);
  const [eligibilityOpen, setEligibilityOpen] = useState(false);
  const [adultConfirmed, setAdultConfirmed] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);

  function continueToChat(event) {
    event.preventDefault();
    if (!adultConfirmed || !termsAccepted) return;
    sessionStorage.setItem("adult-confirmed", "true");
    setEligibilityOpen(false);
    navigate("/chat");
  }

  return (
    <div className="min-h-screen overflow-hidden bg-[#f7fafc] text-slate-900">
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <a href="#" className="flex items-center gap-3 font-bold tracking-tight">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#0b2031] text-[#50d6e8]">
            <MessageCircle size={21} />
          </span>
          <span className="text-lg">OtherSide<span className="text-[#00a9c8]">.</span></span>
        </a>
        <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
          <a href="#how" className="hover:text-slate-950">How it works</a>
          <a href="#safety" className="hover:text-slate-950">Safety</a>
          <a href="#faq" className="hover:text-slate-950">FAQ</a>
        </nav>
        <button onClick={() => setEligibilityOpen(true)} className="rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#00a9c8]">
          Start chatting <ArrowRight className="ml-1 inline" size={15} />
        </button>
      </header>

      <main>
        <section className="relative mx-auto grid min-h-[670px] max-w-7xl items-center gap-12 px-5 pb-20 pt-10 sm:px-8 lg:grid-cols-[1.05fr_.95fr] lg:pb-28">
          <div className="hero-grid absolute inset-x-0 top-0 -z-0 h-[470px] opacity-70" />
          <div className="relative z-10 max-w-2xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/80 px-3.5 py-2 text-xs font-semibold text-emerald-800 shadow-sm">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              A little less scrolling. A real conversation.
            </div>
            <h1 className="text-5xl font-semibold leading-[1.05] tracking-[-0.055em] sm:text-7xl">
              Talk to someone new.<br />
              <span className="font-serif font-normal italic text-[#009db8]">Stay anonymous.</span>
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-slate-600">
              Meet a stranger, share a thought, and see where a conversation goes. No profile, no account—just two people and a moment.
            </p>
            <div id="start" className="enter-up mt-8 max-w-md rounded-2xl border border-slate-200 bg-white p-4 shadow-lg shadow-slate-900/[0.04]">
              <button
                onClick={() => setEligibilityOpen(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00a9c8] px-5 py-3.5 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#008da7] hover:shadow-lg hover:shadow-cyan-900/15"
              >
                Start a conversation <ArrowRight size={17} />
              </button>
              <p className="mt-3 text-center text-xs text-slate-400">No signup · No profile · Leave whenever you like</p>
            </div>
            <div className="mt-7 flex items-center gap-3 text-sm text-slate-500">
              <div className="flex -space-x-2">
                {["bg-[#c6e8dd]", "bg-[#f5d6c6]", "bg-[#d6d9fa]"].map((color) => (
                  <span key={color} className={`grid h-8 w-8 place-items-center rounded-full border-2 border-[#f7fafc] ${color}`}>
                    <Users size={14} className="text-slate-600" />
                  </span>
                ))}
              </div>
              <span>Small talk is optional. Curiosity isn’t.</span>
            </div>
          </div>

          <div className="relative z-10 mx-auto w-full max-w-[500px]">
            <div className="absolute -left-7 top-16 h-48 w-48 rounded-full bg-cyan-200/50 blur-3xl" />
            <div className="absolute -right-3 bottom-10 h-48 w-48 rounded-full bg-lime-200/60 blur-3xl" />
            <div className="float-slow relative rounded-[2rem] border border-white/80 bg-white/75 p-4 shadow-[0_35px_90px_-40px_rgba(15,35,55,.35)] backdrop-blur-xl sm:p-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-[#e6f4f4] text-[#168a94]"><Sparkles size={20} /></span>
                  <div><p className="font-semibold">A new connection</p><p className="mt-0.5 text-xs text-slate-400">Just the two of you</p></div>
                </div>
                <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700"><i className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> here now</span>
              </div>
              <div className="space-y-4 py-6">
                <div className="max-w-[82%] rounded-2xl rounded-tl-md bg-slate-100 px-4 py-3 text-sm leading-6 text-slate-700">If you could have coffee anywhere in the world, where would you go?</div>
                <div className="ml-auto max-w-[82%] rounded-2xl rounded-tr-md bg-[#dff7f8] px-4 py-3 text-sm leading-6 text-slate-700">A tiny cafe in Kyoto, on a rainy afternoon. You?</div>
                <div className="max-w-[82%] rounded-2xl rounded-tl-md bg-slate-100 px-4 py-3 text-sm leading-6 text-slate-700">That sounds perfect. I’d bring a book and forget to read it.</div>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-400">
                <span className="flex-1">Say something kind...</span>
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#0b2031] text-white"><ArrowRight size={15} /></span>
              </div>
              <div className="absolute -right-5 top-32 hidden rounded-2xl border border-white bg-white p-3 shadow-xl sm:block">
                <ShieldCheck className="text-emerald-500" size={21} />
              </div>
              <div className="absolute -left-6 bottom-24 hidden rounded-2xl border border-white bg-white p-3 shadow-xl sm:block">
                <HeartHandshake className="text-[#00a9c8]" size={21} />
              </div>
            </div>
            <p className="relative mt-5 text-center text-xs text-slate-400">Illustration only · Real conversations are never scripted</p>
          </div>
        </section>

        <section id="how" className="bg-white py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-[.2em] text-[#009db8]">A simpler way to meet</p>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-5xl">Three steps. No awkward setup.</h2>
            </div>
            <div className="mt-14 grid gap-5 md:grid-cols-3">
              {[
                [LockKeyhole, "Show up as yourself", "Start a temporary anonymous session. No account, bio, or personal details required."],
                [Sparkles, "Meet someone unexpected", "We pair you one-to-one with another person who is ready to talk."],
                [MessageCircle, "Talk, then move on", "Send a message, say goodbye, or find someone new whenever it feels right."]
              ].map(([Icon, title, copy], index) => (
                <article key={title} className="rounded-3xl border border-slate-100 bg-[#f8fafb] p-7">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-[#009db8] shadow-sm"><Icon size={22} /></span>
                  <p className="mt-6 text-xs font-bold uppercase tracking-widest text-slate-400">0{index + 1}</p>
                  <h3 className="mt-2 text-xl font-semibold">{title}</h3>
                  <p className="mt-3 leading-7 text-slate-600">{copy}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="safety" className="bg-[#0b2031] py-20 text-white">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 md:grid-cols-[.8fr_1.2fr] md:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.2em] text-[#69d8e6]">Privacy by default</p>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-5xl">A good conversation needs boundaries.</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                "No public profile or account",
                "Messages are not kept as chat history",
                "Block or report from any conversation",
                "Leave instantly, with no explanation"
              ].map((text) => <p key={text} className="flex gap-3 rounded-2xl border border-white/10 bg-white/[.04] p-4 text-sm leading-6 text-slate-200"><Check size={18} className="mt-1 shrink-0 text-[#75d9a6]" />{text}</p>)}
              <p className="sm:col-span-2 text-xs leading-5 text-slate-400">Do not share passwords, payment information, your address, or other identifying details. Reports may retain limited evidence for safety review. This service is for adults 18+; age confirmation is self-declared.</p>
            </div>
          </div>
        </section>

        <section id="faq" className="bg-white py-24">
          <div className="mx-auto max-w-3xl px-5 sm:px-8">
            <p className="text-center text-xs font-bold uppercase tracking-[.2em] text-[#009db8]">A few answers</p>
            <h2 className="mt-3 text-center text-3xl font-semibold tracking-tight sm:text-4xl">Before you say hello</h2>
            <div className="mt-10 divide-y divide-slate-200">
              {faqs.map(([question, answer], index) => (
                <button key={question} onClick={() => setOpenFaq(openFaq === index ? -1 : index)} className="block w-full py-5 text-left">
                  <span className="flex items-center justify-between gap-5 font-semibold">{question}<ChevronDown size={18} className={`shrink-0 transition ${openFaq === index ? "rotate-180 text-[#009db8]" : "text-slate-400"}`} /></span>
                  {openFaq === index && <span className="mt-3 block max-w-2xl text-sm leading-7 text-slate-600">{answer}</span>}
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t border-slate-200 bg-[#f7fafc] px-5 py-7 text-sm text-slate-500">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} OtherSide. A little more human, one hello at a time.</p>
          <div className="flex gap-5"><a href="#safety" className="hover:text-slate-900">Safety</a><a href="#faq" className="hover:text-slate-900">Privacy & FAQ</a><a href="/admin/login" className="hover:text-slate-900">Admin</a></div>
        </div>
      </footer>
      {eligibilityOpen && <div className="modal-backdrop fixed inset-0 z-40 grid place-items-center overflow-y-auto p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setEligibilityOpen(false); }}>
        <form onSubmit={continueToChat} className="modal-panel relative my-auto w-full max-w-lg rounded-[2rem] border border-white/70 bg-white p-6 shadow-2xl shadow-slate-950/25 sm:p-8" role="dialog" aria-modal="true" aria-labelledby="eligibility-title">
          <button type="button" onClick={() => setEligibilityOpen(false)} aria-label="Close confirmation" className="absolute right-5 top-5 rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><X size={18} /></button>
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[#e6f7f8] text-[#009db8]"><ShieldCheck size={26} /></div>
          <p className="mt-6 text-xs font-bold uppercase tracking-[.2em] text-[#009db8]">A quick check-in</p>
          <h2 id="eligibility-title" className="mt-2 text-3xl font-semibold tracking-tight">Before you meet someone new</h2>
          <p className="mt-3 text-sm leading-6 text-slate-500">This space is for adults. Please confirm your age and agree to keep conversations respectful and safe.</p>
          <div className="mt-6 space-y-3">
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 p-4 text-sm leading-6 text-slate-700 transition hover:border-[#8bdce5]">
              <input autoFocus type="checkbox" checked={adultConfirmed} onChange={(event) => setAdultConfirmed(event.target.checked)} className="mt-1 accent-[#00a9c8]" />
              <span>I confirm that I am <strong>18 years of age or older</strong>.</span>
            </label>
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 p-4 text-sm leading-6 text-slate-700 transition hover:border-[#8bdce5]">
              <input type="checkbox" checked={termsAccepted} onChange={(event) => setTermsAccepted(event.target.checked)} className="mt-1 accent-[#00a9c8]" />
              <span>I agree to use the service respectfully, not share harmful or illegal content, and follow the <a href="#safety" onClick={() => setEligibilityOpen(false)} className="font-semibold text-[#008da7] underline underline-offset-2">safety guidelines</a>.</span>
            </label>
          </div>
          <button type="submit" disabled={!adultConfirmed || !termsAccepted} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0b2031] px-5 py-3.5 font-semibold text-white transition hover:bg-[#123b52] disabled:cursor-not-allowed disabled:bg-slate-300">
            Continue to chat <ArrowRight size={17} />
          </button>
          <p className="mt-4 text-center text-xs text-slate-400">Your confirmation is stored only in this browser session.</p>
        </form>
      </div>}
      <a href="#how" aria-label="Scroll to how it works" className="sr-only"><ArrowDown /></a>
    </div>
  );
}
