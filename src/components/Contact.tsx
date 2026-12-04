import { useEffect, useRef, useState, FormEvent } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Mail,
  MessageCircle,
  MapPin,
  Phone,
  User,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowUpRight,
} from 'lucide-react';
import { personalProfile, servicesData } from '../data/portfolioData';
import { useSpatialWorld } from '../context/SpatialWorldContext';
import SpatialCard3D from './SpatialCard3D';

gsap.registerPlugin(ScrollTrigger);

interface ContactProps {
  preselectedService: string;
}

export default function Contact({ preselectedService }: ContactProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [service, setService] = useState(servicesData[0].title);
  const [details, setDetails] = useState('');
  const [invalidField, setInvalidField] = useState<'fullName' | 'email' | 'details' | null>(null);

  const sectionRef = useRef<HTMLElement | null>(null);
  const nameRef = useRef<HTMLInputElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);
  const detailsRef = useRef<HTMLTextAreaElement | null>(null);
  const { prefersReducedMotion } = useSpatialWorld();

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from('[data-contact-reveal]', {
        y: 18,
        opacity: 0,
        duration: 0.65,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: el,
          start: 'top 80%',
          once: true,
        },
      });
    }, el);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{
    type: 'success' | 'error';
    message: string;
    referenceId?: string;
  } | null>(null);

  useEffect(() => {
    if (preselectedService) {
      const matched = servicesData.find(
        (s) => s.title === preselectedService || s.relatedCategory === preselectedService
      );
      setService(matched ? matched.title : 'General Enquiry');
    }
  }, [preselectedService]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitStatus(null);
    setInvalidField(null);

    if (fullName.trim().length < 2) {
      setInvalidField('fullName');
      setSubmitStatus({ type: 'error', message: 'Please enter your full name.' });
      nameRef.current?.focus();
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailRegex.test(email.trim())) {
      setInvalidField('email');
      setSubmitStatus({ type: 'error', message: 'Please enter a valid email address.' });
      emailRef.current?.focus();
      return;
    }

    if (details.trim().length < 10) {
      setInvalidField('details');
      setSubmitStatus({
        type: 'error',
        message: 'Please share a brief overview of your project (at least 10 characters).',
      });
      detailsRef.current?.focus();
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          service,
          details: details.trim(),
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.ok) {
        setSubmitStatus({
          type: 'error',
          message:
            typeof data?.message === 'string'
              ? data.message
              : 'Submission failed. Please message Bilal directly on WhatsApp or email.',
        });
        return;
      }

      setSubmitStatus({
        type: 'success',
        message: data.message,
        referenceId: data.referenceId,
      });
      setFullName('');
      setEmail('');
      setDetails('');
    } catch {
      setSubmitStatus({
        type: 'error',
        message:
          'Unable to reach the submission server. Please use Contact on WhatsApp or Send an Email directly.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      ref={sectionRef}
      id="contact"
      className="pointer-events-none border-b border-[#A8C2D1]/18 bg-transparent py-28 text-[#F3F9FF] lg:py-36"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Column: Direct Contact Details & Primary Channels */}
          <div
            data-contact-reveal
            data-interactive-surface="true"
            className="ice-hardware-panel pointer-events-auto flex flex-col justify-between rounded-2xl p-6 sm:p-8 lg:col-span-5"
          >
            <div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-semibold text-[#8EB8CC] tabular-nums">07</span>
                <span className="h-px w-8 bg-[#A8C2D1]/55" aria-hidden="true" />
                <span className="text-xs font-semibold text-[#A8C2D1]">Contact</span>
              </div>
              <h2 className="mt-4 font-display text-3xl leading-[1.06] font-extrabold tracking-[-0.025em] text-[#F3F9FF] sm:text-4xl lg:text-[2.95rem]">
                Let&apos;s Create Something Meaningful.
              </h2>
              <p className="mt-5 text-[15px] leading-[1.7] text-[#C8DCEB] sm:text-base">
                Have a project in mind or looking for creative and digital marketing support? I&apos;d love to hear about your ideas.
              </p>

              {/* Direct Action Buttons */}
              <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:flex-col">
                <a
                  href={personalProfile.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-lg bg-[#8EB8CC] px-6 py-3 text-sm font-bold text-[#0E1620] whitespace-nowrap shadow-md transition-all duration-150 hover:bg-[#F3F9FF] active:scale-[0.98]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Contact on WhatsApp</span>
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>

                <a
                  href={personalProfile.phoneHref}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-lg border border-[#A8C2D1]/45 bg-[#1B2A3A]/80 px-6 py-3 text-sm font-semibold text-[#F3F9FF] whitespace-nowrap shadow-sm transition-colors duration-150 hover:border-[#8EB8CC] hover:bg-[#162230]"
                >
                  <Phone className="h-4 w-4 text-[#8EB8CC]" />
                  <span className="font-mono tabular-nums">Call {personalProfile.phoneDisplay}</span>
                </a>

                <a
                  href={`mailto:${personalProfile.email}`}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-lg border border-[#A8C2D1]/35 bg-[#101923]/75 px-6 py-3 text-sm font-semibold text-[#F3F9FF] whitespace-nowrap transition-colors duration-150 hover:border-[#8EB8CC] hover:text-[#8EB8CC]"
                >
                  <Mail className="h-4 w-4 text-[#A8C2D1]" />
                  <span>Send an Email</span>
                </a>
              </div>
            </div>

            {/* Direct Info List */}
            <dl className="mt-10 space-y-4 border-t border-[#A8C2D1]/22 pt-8 text-sm">
              <div className="flex items-center gap-3.5">
                <User className="h-4 w-4 shrink-0 text-[#8EB8CC]" />
                <dt className="sr-only">Name</dt>
                <dd className="font-semibold text-[#F3F9FF]">{personalProfile.name}</dd>
              </div>
              <div className="flex items-center gap-3.5">
                <Mail className="h-4 w-4 shrink-0 text-[#8EB8CC]" />
                <dt className="sr-only">Email</dt>
                <dd>
                  <a
                    href={`mailto:${personalProfile.email}`}
                    className="text-[#C8DCEB] transition-colors hover:text-[#8EB8CC]"
                  >
                    {personalProfile.email}
                  </a>
                </dd>
              </div>
              <div className="flex items-center gap-3.5">
                <Phone className="h-4 w-4 shrink-0 text-[#8EB8CC]" />
                <dt className="sr-only">Phone</dt>
                <dd>
                  <a
                    href={personalProfile.phoneHref}
                    className="font-mono text-[#C8DCEB] tabular-nums transition-colors hover:text-[#8EB8CC]"
                  >
                    {personalProfile.phoneDisplay}
                  </a>
                </dd>
              </div>
              <div className="flex items-center gap-3.5">
                <MapPin className="h-4 w-4 shrink-0 text-[#8EB8CC]" />
                <dt className="sr-only">Location</dt>
                <dd className="text-[#C8DCEB]">{personalProfile.location}</dd>
              </div>
            </dl>
          </div>

          {/* Right Column: Validated Project Enquiry Form */}
          <div data-contact-reveal className="pointer-events-auto lg:col-span-7">
            <SpatialCard3D maxTilt={2.2} glowRadius={380} className="rounded-2xl">
              <form
                onSubmit={handleSubmit}
                noValidate
                className="rounded-2xl border border-[#8EB8CC]/35 bg-[#101923]/84 p-7 text-[#F3F9FF] shadow-[0_14px_40px_rgba(4,12,26,0.46)] sm:p-9 lg:p-11"
              >
                <h3 className="font-display text-2xl font-bold tracking-tight text-[#F3F9FF]">
                  Project Enquiry Form
                </h3>
                <p className="mt-2 text-sm text-[#C8DCEB]">
                  Share your requirements and I will respond with next steps and a custom quote.
                </p>

                <div className="mt-8 space-y-5">
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-xs font-semibold text-[#F3F9FF]"
                      >
                        Full Name
                      </label>
                      <input
                        ref={nameRef}
                        id="contact-name"
                        type="text"
                        autoComplete="name"
                        required
                        aria-invalid={invalidField === 'fullName'}
                        value={fullName}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          if (invalidField === 'fullName') setInvalidField(null);
                        }}
                        placeholder="Your full name"
                        className="mt-2 min-h-[46px] w-full rounded-lg border border-[#A8C2D1]/35 bg-[#0E1620] px-4 py-2.5 text-sm text-[#F3F9FF] placeholder-[#C8DCEB]/45 transition-colors focus:border-[#8EB8CC] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-xs font-semibold text-[#F3F9FF]"
                      >
                        Email Address
                      </label>
                      <input
                        ref={emailRef}
                        id="contact-email"
                        type="email"
                        autoComplete="email"
                        required
                        aria-invalid={invalidField === 'email'}
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (invalidField === 'email') setInvalidField(null);
                        }}
                        placeholder="you@example.com"
                        className="mt-2 min-h-[46px] w-full rounded-lg border border-[#A8C2D1]/35 bg-[#0E1620] px-4 py-2.5 text-sm text-[#F3F9FF] placeholder-[#C8DCEB]/45 transition-colors focus:border-[#8EB8CC] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-service"
                      className="block text-xs font-semibold text-[#F3F9FF]"
                    >
                      Service Required
                    </label>
                    <select
                      id="contact-service"
                      value={service}
                      onChange={(e) => setService(e.target.value)}
                      className="mt-2 min-h-[46px] w-full rounded-lg border border-[#A8C2D1]/35 bg-[#0E1620] px-4 py-2.5 text-sm text-[#F3F9FF] transition-colors focus:border-[#8EB8CC] focus:outline-none"
                    >
                      {servicesData.map((s) => (
                        <option key={s.id} value={s.title} className="bg-[#0E1620] text-[#F3F9FF]">
                          {s.title}
                        </option>
                      ))}
                      <option value="General Enquiry" className="bg-[#0E1620] text-[#F3F9FF]">
                        General Enquiry
                      </option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-details"
                      className="block text-xs font-semibold text-[#F3F9FF]"
                    >
                      Project Details
                    </label>
                    <textarea
                      ref={detailsRef}
                      id="contact-details"
                      rows={5}
                      required
                      aria-invalid={invalidField === 'details'}
                      value={details}
                      onChange={(e) => {
                        setDetails(e.target.value);
                        if (invalidField === 'details') setInvalidField(null);
                      }}
                      placeholder="Tell me about your business, goals, and what you would like to create..."
                      className="mt-2 w-full rounded-lg border border-[#A8C2D1]/35 bg-[#0E1620] px-4 py-3 text-sm text-[#F3F9FF] placeholder-[#C8DCEB]/45 transition-colors focus:border-[#8EB8CC] focus:outline-none"
                    />
                  </div>

                  {submitStatus && (
                    <div
                      role="status"
                      className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
                        submitStatus.type === 'success'
                          ? 'border-[#8EB8CC] bg-[#8EB8CC]/15 text-[#F3F9FF]'
                          : 'border-[#F0889C] bg-[#F0889C]/15 text-[#F3F9FF]'
                      }`}
                    >
                      {submitStatus.type === 'success' ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#8EB8CC]" />
                      ) : (
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F0889C]" />
                      )}
                      <div>
                        <p className="font-semibold text-[#F3F9FF]">
                          {submitStatus.type === 'success' ? 'Enquiry Received' : 'Unable to Submit'}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#C8DCEB]">
                          {submitStatus.message}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                    <span className="text-xs text-[#C8DCEB]">
                      Pricing provided via Request a Quote.
                    </span>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#8EB8CC] px-7 py-3 text-sm font-bold text-[#0E1620] whitespace-nowrap shadow-sm transition-all duration-150 hover:bg-[#F3F9FF] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Sending...</span>
                        </>
                      ) : (
                        <span>Send Enquiry</span>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            </SpatialCard3D>
          </div>
        </div>
      </div>
    </section>
  );
}
