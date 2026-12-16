"use client";

import Link from "next/link";
import { Inter } from "next/font/google";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";

import { FieldError } from "@/components/workspace/modal";
import { Spinner } from "@/components/workspace/primitives";
import { BrandMark } from "@/components/workspace/sidebar";
import { ApiError, authApi } from "@/lib/applications/api-client";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { AuthAsset, AuthPreview } from "./auth-preview";
import styles from "./auth.module.css";

const inter = Inter({ subsets: ["latin"], display: "swap" });

type Mode = "sign-in" | "sign-up";

export function AuthForm({ mode }: { mode: Mode }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const next = safeRedirectPath(searchParams.get("next"));
  const [previewName, setPreviewName] = useState("");
  const [previewEmail, setPreviewEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const signUp = mode === "sign-up";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");

    const errors: Record<string, string[]> = {};
    if (signUp && name.length < 2) errors.name = ["Enter your name (at least 2 characters)."];
    if (!email) errors.email = ["Enter your email address."];
    if (!password) errors.password = ["Enter your password."];
    else if (signUp && password.length < 8) errors.password = ["Use at least 8 characters."];
    setFieldErrors(errors);
    setFormError(null);
    if (Object.keys(errors).length) return;

    setSubmitting(true);
    try {
      if (signUp) await authApi.signUp(name, email, password);
      else await authApi.signIn(email, password);
      router.replace(next);
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fieldErrors).length) setFieldErrors(error.fieldErrors);
      else setFormError(error instanceof ApiError ? error.message : "Something went wrong. Try again.");
      setSubmitting(false);
    }
  }

  const invalid = (name: string) => (fieldErrors[name]?.length ? true : undefined);

  return (
    <main className={`${inter.className} ${styles.page}`}>
      <section className={styles.formPanel}>
        <Link href="/" className={styles.back}><AuthAsset name="imgOutlineArrowsArrowLeft" />Go back</Link>
      <div className={styles.formContent}>
        <div className={styles.brand}><BrandMark /><span>Offerline</span></div>
        <h1 className={styles.heading}>
          {signUp ? "Create your workspace" : "Welcome back"}
        </h1>
        <p className={styles.description}>
          {signUp
            ? "A private place for every application, its next step and its history."
            : "Sign in to pick up where your job search left off."}
        </p>

        <form onSubmit={onSubmit} noValidate className={styles.form}>
          {signUp ? (
            <div className={styles.field}>
              <label htmlFor="auth-name">
                Name
              </label>
              <input id="auth-name" name="name" value={previewName} onChange={(event) => setPreviewName(event.target.value)} autoComplete="name" maxLength={50} aria-invalid={invalid("name")} aria-describedby="auth-name-error"  />
              <FieldError id="auth-name-error" messages={fieldErrors.name} />
            </div>
          ) : null}
          <div className={styles.field}>
            <label htmlFor="auth-email">
              Email
            </label>
            <input
              id="auth-email"
              name="email"
              value={previewEmail}
              onChange={(event) => setPreviewEmail(event.target.value)}
              type="email"
              autoComplete="email"
              aria-invalid={invalid("email")}
              aria-describedby="auth-email-error"
              
            />
            <FieldError id="auth-email-error" messages={fieldErrors.email} />
          </div>
          <div className={styles.field}>
            <label htmlFor="auth-password">
              Password {signUp ? <span>(at least 8 characters)</span> : null}
            </label>
            <input
              id="auth-password"
              name="password"
              type="password"
              autoComplete={signUp ? "new-password" : "current-password"}
              aria-invalid={invalid("password")}
              aria-describedby="auth-password-error"
              
            />
            <FieldError id="auth-password-error" messages={fieldErrors.password} />
          </div>

          {formError ? (
            <p role="alert" className="rounded-control border border-[#ff9aa9]/40 px-3 py-2 text-meta text-[#ffb3be]">
              {formError}
            </p>
          ) : null}

          <button type="submit" disabled={submitting} className={styles.submit}>
            {submitting ? <Spinner /> : null}
            {signUp ? "Create account" : "Sign in"}
          </button>
        </form>

        <p className={styles.switch}>
          {signUp ? "Already have an account? " : "New to Offerline? "}
          <Link
            prefetch={false}
            href={`${signUp ? "/sign-in" : "/sign-up"}${next !== "/app" ? `?next=${encodeURIComponent(next)}` : ""}`}
            className="font-medium text-modal-ink underline underline-offset-4"
          >
            {signUp ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </div>
        {signUp && <p className={styles.terms}>By creating an account, you agree to our <span>terms of use</span>.</p>}
      </section>
      <AuthPreview name={signUp ? previewName : ""} email={previewEmail} />
    </main>
  );
}
