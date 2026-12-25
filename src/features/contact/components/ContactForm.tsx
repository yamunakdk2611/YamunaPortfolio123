'use client';

import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowIcon } from '@/components/ui/Icons';

/** Validation and the API client are only needed to send a message, so they load on first use. */
const loadSender = () => Promise.all([import('../api'), import('../schemas')]);

const EMPTY = { name: '', email: '', subject: '', message: '' };
const fieldClass =
  'w-full rounded-[18px] border border-[color:var(--line-strong)] bg-[color-mix(in_srgb,var(--bg)_70%,transparent)] px-[18px] py-3.5 text-[color:var(--text)] transition-colors focus:border-[color:var(--g2)] focus:outline-none';

export default function ContactForm() {
  const [form, setForm] = useState(EMPTY);
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [website, setWebsite] = useState('');
  const submitLock = useRef(false);
  const submissionId = useRef<string | null>(null);
  const set = (key: keyof typeof EMPTY) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    submissionId.current = null;
    setForm((current) => ({ ...current, [key]: event.target.value }));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitLock.current) return;
    submitLock.current = true;
    submissionId.current ||= window.crypto.randomUUID();
    try {
      const [{ submitContact }, { contactSchema }] = await loadSender();
      const parsed = contactSchema.safeParse({ ...form, website, submissionId: submissionId.current });
      if (!parsed.success) {
        setNote('Enter your name, a valid email, a subject, and a message.');
        return;
      }
      setSending(true);
      setNote('');
      await submitContact(parsed.data);
      setNote('Thank you for your message!');
      setForm(EMPTY);
      submissionId.current = null;
    } catch (error) {
      setNote(error instanceof Error ? error.message : 'We could not send your message. Please try again.');
    } finally {
      setSending(false);
      submitLock.current = false;
    }
  };

  return (
    <form className="grid gap-4 rounded-[28px] border border-[color:var(--line)] bg-[color:var(--card)] p-[clamp(1.4rem,3vw,2.2rem)]" id="form" noValidate onFocus={() => void loadSender().catch(() => undefined)} onSubmit={submit}>
      <label className="absolute size-px overflow-hidden [clip-path:inset(50%)] whitespace-nowrap" aria-hidden="true">
        Website
        <input name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} />
      </label>
      <div className="grid gap-2">
        <label className="text-sm text-[color:var(--muted)]" htmlFor="f-name">Your name</label>
        <input className={fieldClass} id="f-name" autoComplete="name" required value={form.name} onChange={set('name')} />
      </div>
      <div className="grid gap-2">
        <label className="text-sm text-[color:var(--muted)]" htmlFor="f-email">Your email</label>
        <input className={fieldClass} id="f-email" type="email" autoComplete="email" required value={form.email} onChange={set('email')} />
      </div>
      <div className="grid gap-2">
        <label className="text-sm text-[color:var(--muted)]" htmlFor="f-subject">Subject</label>
        <input className={fieldClass} id="f-subject" value={form.subject} onChange={set('subject')} required />
      </div>
      <div className="grid gap-2">
        <label className="text-sm text-[color:var(--muted)]" htmlFor="f-msg">Message</label>
        <textarea className={`${fieldClass} min-h-[140px] resize-y`} id="f-msg" value={form.message} onChange={set('message')} required minLength={5} />
      </div>
      <button className="inline-flex justify-self-start items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[color:var(--g1)] to-[color:var(--g2)] px-7 py-3.5 font-[family-name:var(--display)] font-semibold text-[color:var(--on-grad)] transition hover:-translate-y-px disabled:cursor-not-allowed disabled:opacity-60 [&>svg]:size-4 [&>svg]:shrink-0" type="submit" disabled={sending}>
        {sending ? 'Sending…' : 'Send message'} <ArrowIcon />
      </button>
      <p className="m-0 text-[0.86rem] text-[color:var(--muted)]" id="note" aria-live="polite">
        {note}
      </p>
    </form>
  );
}
