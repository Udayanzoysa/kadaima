"use client";

import { useEffect, useState } from "react";

import { useSearchParams } from "next/navigation";

import { GraduationCap, Headset, Send, WalletCards } from "lucide-react";
import { toast } from "sonner";

import { PublicQuizShell } from "@/app/quiz/_components/public-quiz-shell";
import { BrandLogo } from "@/components/brand/brand-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const SUBJECTS = [
  { value: "student", label: "Student support" },
  { value: "teacher", label: "Teachers & schools" },
  { value: "billing", label: "Payments & billing" },
  { value: "other", label: "General inquiry" },
] as const;

type SubjectValue = (typeof SUBJECTS)[number]["value"];

function parseSubjectParam(raw: string | null): SubjectValue | "" {
  if (!raw) return "";
  const normalized = raw.trim().toLowerCase();
  if (SUBJECTS.some((s) => s.value === normalized)) {
    return normalized as SubjectValue;
  }
  // Friendly aliases from partner CTAs / marketing copy
  if (
    normalized === "teachers" ||
    normalized === "schools" ||
    normalized === "teachers-schools" ||
    normalized === "partners"
  ) {
    return "teacher";
  }
  return "";
}

const SUPPORT_CARDS = [
  {
    title: "Student Support",
    description: "Help with quizzes, courses, or technical issues.",
    email: "support@kadaima.lk",
    meta: "Mon - Sat: 8:00 AM - 6:00 PM",
    icon: Headset,
  },
  {
    title: "Teachers & Schools",
    description: "Onboarding help, school-wide licenses, and collaboration.",
    email: "partners@kadaima.lk",
    meta: "Dedicated portal access available.",
    icon: GraduationCap,
  },
  {
    title: "Payments & Billing",
    description: "Queries regarding subscriptions, invoices, or refunds.",
    email: "billing@kadaima.lk",
    meta: "Response within 24 business hours.",
    icon: WalletCards,
  },
] as const;

const fieldClass =
  "h-11 rounded-lg border-kd-border bg-kd-surface text-kd-text placeholder:text-kd-text-muted focus-visible:border-kd-primary focus-visible:ring-kd-primary/25 dark:bg-kd-surface";

export function ContactPageContent() {
  const searchParams = useSearchParams();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState<string>("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const fromQuery = parseSubjectParam(searchParams.get("subject"));
    if (fromQuery) setSubject(fromQuery);
  }, [searchParams]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !subject || !message.trim()) {
      toast.error("Please fill in all fields.");
      return;
    }
    const topic = SUBJECTS.find((s) => s.value === subject)?.label || subject;
    const mailto = `mailto:support@kadaima.lk?subject=${encodeURIComponent(
      `[Kadaima] ${topic}`,
    )}&body=${encodeURIComponent(`Name: ${fullName.trim()}\nEmail: ${email.trim()}\n\n${message.trim()}`)}`;
    setSending(true);
    window.location.href = mailto;
    toast.success("Opening your email app…");
    setTimeout(() => setSending(false), 800);
  };

  return (
    <PublicQuizShell>
      <main className="public-container flex-1 py-5 sm:py-7">
        <header className="mb-5 max-w-2xl sm:mb-7">
          <h1 className="font-[family-name:var(--font-jakarta)] text-2xl font-bold tracking-tight text-kd-text sm:text-[34px]">
            Get in Touch
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-kd-text-muted md:text-base">
            Whether you&apos;re a student seeking academic clarity or a teacher aiming to empower your classroom, our
            team is here to support your journey towards excellence.
          </p>
        </header>

        <div className="grid max-w-5xl items-stretch gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-5">
          <form
            onSubmit={onSubmit}
            className="flex h-full flex-col rounded-2xl border border-kd-border bg-kd-surface p-4 shadow-2xs sm:p-6"
          >
            <div className="mx-auto flex h-full w-full max-w-lg flex-1 flex-col items-center">
              <BrandLogo className="h-9 w-auto md:h-10" priority />
              <h2 className="mt-4 text-center text-lg font-semibold text-kd-text">Send us a Message</h2>

              <div className="mt-6 grid w-full gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="contact-name" className="text-kd-text">
                    Full Name
                  </Label>
                  <Input
                    id="contact-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="E.g. Kamal Perera"
                    className={fieldClass}
                    autoComplete="name"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="contact-email" className="text-kd-text">
                    Email Address
                  </Label>
                  <Input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="kamal@example.com"
                    className={fieldClass}
                    autoComplete="email"
                  />
                </div>
              </div>

              <div className="mt-4 w-full space-y-1.5">
                <Label htmlFor="contact-subject" className="text-kd-text">
                  Subject
                </Label>
                <Select value={subject || undefined} onValueChange={setSubject}>
                  <SelectTrigger id="contact-subject" className={cn(fieldClass, "w-full data-[size=default]:h-11")}>
                    <SelectValue placeholder="Select a topic" />
                  </SelectTrigger>
                  <SelectContent className="border-kd-border bg-kd-surface text-kd-text">
                    {SUBJECTS.map((item) => (
                      <SelectItem
                        key={item.value}
                        value={item.value}
                        className="focus:bg-kd-surface-alt focus:text-kd-text"
                      >
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="mt-4 flex min-h-0 w-full flex-1 flex-col space-y-1.5">
                <Label htmlFor="contact-message" className="text-kd-text">
                  Your Message
                </Label>
                <Textarea
                  id="contact-message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can we help you today?"
                  className="min-h-28 w-full flex-1 rounded-lg border-kd-border bg-kd-surface text-kd-text placeholder:text-kd-text-muted focus-visible:border-kd-primary focus-visible:ring-kd-primary/25 dark:bg-kd-surface"
                />
              </div>

              <Button
                type="submit"
                disabled={sending}
                className="mt-6 h-11 w-full shrink-0 px-5 font-semibold sm:w-auto rounded-lg bg-kd-primary text-kd-primary-fg hover:bg-kd-primary-hover focus-visible:border-kd-primary focus-visible:ring-kd-primary/30"
              >
                {sending ? "Opening…" : "Send Message"}
                <Send className="size-4" />
              </Button>
            </div>
          </form>

          <div className="flex h-full flex-col gap-4">
            {SUPPORT_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="flex flex-1 items-center rounded-2xl border border-kd-border bg-kd-surface p-4 sm:p-5"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-kd-surface-alt text-kd-primary">
                      <Icon className="size-5" strokeWidth={1.75} />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <h2 className="font-semibold text-kd-text">{card.title}</h2>
                      <p className="text-sm text-kd-text-muted">{card.description}</p>
                      <a
                        href={`mailto:${card.email}`}
                        className="inline-block break-all text-sm font-medium text-kd-primary hover:underline"
                      >
                        {card.email}
                      </a>
                      <p className="text-xs text-kd-text-muted">{card.meta}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </PublicQuizShell>
  );
}
