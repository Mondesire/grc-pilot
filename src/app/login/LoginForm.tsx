"use client";

import { useActionState, useState } from "react";

import { loginAction, type LoginState } from "@/app/actions/auth";
import { APP_NAME } from "@/lib/constants";

const DEMO_ACCOUNTS = [
  { label: "Administrateur", email: "admin@demo-grc.local", password: "Admin@2026!" },
  { label: "Risk Manager", email: "responsable@demo-grc.local", password: "Responsable@2026!" },
  { label: "Auditeur", email: "auditeur@demo-grc.local", password: "Auditeur@2026!" },
];

const FEATURES = [
  "Registre des risques et matrice probabilité × impact",
  "Suivi de conformité RGPD et ISO/IEC 27001",
  "Plans d'action correctifs et pilotage des échéances",
  "Tableau de bord consolidé pour la direction",
];

export function LoginForm() {
  const [email, setEmail] = useState("admin@demo-grc.local");
  const [password, setPassword] = useState("Admin@2026!");
  const [state, formAction, pending] = useActionState<LoginState, FormData>(loginAction, null);

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-slate-900 p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500 shadow-lg shadow-indigo-900/40">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-6 w-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l7 3v5.5c0 4.4-2.8 8.2-7 9.5-4.2-1.3-7-5.1-7-9.5V6l7-3Z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="m9 12 2 2 4-4" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-bold tracking-wide">{APP_NAME}</p>
            <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Risques &amp; Conformité</p>
          </div>
        </div>

        <div className="relative max-w-lg">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-indigo-200 ring-1 ring-inset ring-white/10">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            MVP de démonstration
          </p>
          <h1 className="text-4xl font-bold leading-tight tracking-tight">
            Pilotez vos risques.
            <br />
            <span className="text-indigo-300">Prouvez votre conformité.</span>
          </h1>
          <p className="mt-5 text-sm leading-relaxed text-slate-400">
            Une vision unique pour identifier, évaluer et traiter les risques, suivre les exigences
            réglementaires et piloter les actions correctives.
          </p>
          <ul className="mt-8 space-y-3">
            {FEATURES.map((feature) => (
              <li key={feature} className="flex items-start gap-3 text-sm text-slate-300">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-3 w-3">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m5 13 4 4L19 7" />
                  </svg>
                </span>
                {feature}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-slate-500">
          GRC Pilot · Environnement de démonstration · Données fictives
        </p>
      </div>

      <div className="flex items-center justify-center bg-slate-50 px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l7 3v5.5c0 4.4-2.8 8.2-7 9.5-4.2-1.3-7-5.1-7-9.5V6l7-3Z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="m9 12 2 2 4-4" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">{APP_NAME}</p>
              <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Risques &amp; Conformité</p>
            </div>
          </div>

          <div className="card p-6 sm:p-8">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Connexion</h2>
            <p className="mt-1 text-sm text-slate-500">Accédez à votre espace de pilotage GRC.</p>

            <form action={formAction} className="mt-6 space-y-4">
              {state?.error ? (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
                  {state.error}
                </div>
              ) : null}

              <div>
                <label htmlFor="email" className="label">
                  Adresse email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="input"
                  placeholder="vous@entreprise.com"
                />
              </div>

              <div>
                <label htmlFor="password" className="label">
                  Mot de passe
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="input"
                  placeholder="••••••••"
                />
              </div>

              <button type="submit" disabled={pending} className="btn-primary w-full">
                {pending ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Connexion…
                  </>
                ) : (
                  "Se connecter"
                )}
              </button>
            </form>

            <div className="mt-6 border-t border-slate-100 pt-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Comptes de démonstration
              </p>
              <div className="mt-3 grid gap-2">
                {DEMO_ACCOUNTS.map((account) => (
                  <button
                    key={account.email}
                    type="button"
                    onClick={() => {
                      setEmail(account.email);
                      setPassword(account.password);
                    }}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-left text-xs transition hover:border-indigo-200 hover:bg-indigo-50/50"
                  >
                    <span className="font-semibold text-slate-700">{account.label}</span>
                    <span className="text-slate-400">{account.email}</span>
                  </button>
                ))}
              </div>
              <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
                Cliquez sur un compte pour préremplir les identifiants, puis connectez-vous.
              </p>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-slate-400">
            GRC Pilot · MVP · Les données affichées sont fictives.
          </p>
        </div>
      </div>
    </div>
  );
}
