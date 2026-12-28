import React from "react";
import {
  FaShieldAlt,
  FaLock,
  FaUserShield,
  FaFileAlt,
  FaExclamationTriangle,
  FaEnvelope,
  FaCheckCircle,
} from "react-icons/fa";

const sections = [
  {
    icon: <FaLock />,
    title: "Account and Password Safety",
    content:
      "Keep your password private, choose a strong password that you do not reuse on other sites, and sign out when using a shared device. Never share a password or one-time verification code. Contact us promptly if you think someone has accessed your account.",
  },
  {
    icon: <FaUserShield />,
    title: "Access to Information",
    content:
      "Access to student, college, mentor, and administrative information is intended for authorized users whose roles require it to provide academy services. Users must use that access only for legitimate academy work and protect information they can view or download.",
  },
  {
    icon: <FaFileAlt />,
    title: "Forms, Documents, and Attachments",
    content:
      "Submit only accurate information and documents needed for registration, enrollment, learning, or support. Do not upload passwords, payment-card security codes, or unrelated sensitive documents. Please check a file before sharing it and use a private device where possible.",
  },
  {
    icon: <FaShieldAlt />,
    title: "Protection of Our Services",
    content:
      "We use reasonable administrative and technical safeguards to help protect our website, accounts, and information against unauthorized access, loss, alteration, or misuse. No website or online storage method can be guaranteed completely secure, so please also follow the account-safety steps above.",
  },
  {
    icon: <FaExclamationTriangle />,
    title: "Report a Security Concern",
    content:
      "Tell us as soon as possible if you notice suspicious account activity, a possible data exposure, or a security weakness. Include what happened and when, but do not send passwords or verification codes in your report. We will review the report and take appropriate steps.",
  },
];

export default function SecurityPolicy() {
  return (
    <section className="relative overflow-hidden bg-[#FFF8F0] py-20">
      <div className="absolute -top-40 left-0 h-96 w-96 rounded-full bg-orange-200 opacity-30 blur-3xl" />
      <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-orange-100 opacity-40 blur-3xl" />

      <div className="relative mx-auto max-w-6xl px-5 lg:px-8">
        <header className="mx-auto max-w-3xl text-center">
          <span className="inline-block rounded-full bg-orange-100 px-5 py-2 font-semibold text-orange-600">
            Trust and Safety
          </span>
          <h1 className="mt-6 text-4xl font-bold text-gray-900 md:text-5xl">
            Security Policy
          </h1>
          <p className="mt-6 text-lg leading-8 text-gray-600">
            How First Track Skills Academy works to protect accounts and information,
            and what you can do to keep your account safe.
          </p>
          <p className="mt-4 text-sm text-gray-500">Last updated: December 28, 2026</p>
        </header>

        <div className="mt-14 grid gap-8 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {sections.map((item) => (
              <article key={item.title} className="rounded-3xl bg-white p-7 shadow-lg md:p-8">
                <div className="mb-5 flex items-center gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-2xl text-orange-500">
                    {item.icon}
                  </div>
                  <h2 className="text-xl font-bold text-gray-900 md:text-2xl">{item.title}</h2>
                </div>
                <p className="leading-8 text-gray-600">{item.content}</p>
              </article>
            ))}
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-3xl bg-gradient-to-br from-orange-500 to-orange-600 p-8 text-white shadow-2xl">
              <FaEnvelope className="mb-6 text-5xl" />
              <h2 className="text-2xl font-bold">Report a Concern</h2>
              <p className="mt-4 leading-8 text-orange-50">
                If you suspect an account or information may be at risk, contact our team.
              </p>
              <a
                className="mt-6 inline-flex break-all font-semibold underline underline-offset-4"
                href="mailto:contact@firsttrackskillsacademy.in?subject=Security%20concern"
              >
                contact@firsttrackskillsacademy.in
              </a>
              <div className="mt-8 flex items-start gap-3 rounded-2xl bg-white/15 p-4 text-sm leading-6">
                <FaCheckCircle className="mt-1 shrink-0" />
                <p>Never include your password or one-time verification code in an email.</p>
              </div>
            </div>
          </aside>
        </div>

        <p className="mx-auto mt-10 max-w-4xl text-center text-sm leading-7 text-gray-500">
          This policy describes general security practices for the academy website and
          services. We may update it as our services or safeguards change. For information
          about personal data handling, see our Privacy Policy.
        </p>
      </div>
    </section>
  );
}
