"use client";
import Link from "next/link";
import { useLogin } from "@/api/auth/login";
import { fetchWrapper as api } from "@/lib/api-client";
import { useState } from "react";
export default function LoginPage() {
  const login = useLogin();
  const [step, setStep] = useState(0),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [email, setEmail] = useState(""),
    [token, setToken] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const data = Object.fromEntries(new FormData(e.currentTarget));
    try {
      if (step === 0) {
        await login.mutateAsync({ email, password: String(data.password) });
        location.replace("/dashboard");
        return;
      }
      if (step === 1) await api.post("/auth/forgotpassword", { email });
      if (step === 2)
        setToken(
          (
            await api.post<{ token: string }>("/auth/verifyotp", {
              email,
              otp: data.otp,
            })
          ).token,
        );
      if (step === 3)
        await api.post("/auth/resetpassword", data, {
          Authorization: "Bearer " + token,
        });
      setStep(step + 1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login">
      <Link className="brand" href="/">
        InstituteOS
      </Link>
      <section>
        <h2>
          {
            [
              "Welcome back",
              "Reset password",
              "Check your email",
              "Choose a password",
              "Password updated",
            ][step]
          }
        </h2>
        {step < 4 && (
          <form key={step} onSubmit={submit}>
            {step < 2 && (
              <label>
                Email
                <input
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </label>
            )}
            {step === 0 && (
              <label>
                Password
                <input
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                />
              </label>
            )}
            {step === 2 && (
              <label>
                Six-digit code sent to {email}
                <input
                  name="otp"
                  pattern="[0-9]{6}"
                  autoComplete="one-time-code"
                  required
                />
              </label>
            )}
            {step === 3 && (
              <>
                <label>
                  New password
                  <input name="newPassword" type="password" required />
                </label>
                <label>
                  Confirm password
                  <input name="confirmPassword" type="password" required />
                </label>
              </>
            )}
            {error && <small role="alert">{error}</small>}
            <button disabled={busy}>
              {busy
                ? "Please wait…"
                : ["Sign in →", "Send code", "Verify code", "Save password"][
                    step
                  ]}
            </button>
          </form>
        )}
        <button
          disabled={busy}
          className="text"
          onClick={() => {
            setStep(step ? 0 : 1);
            setError("");
          }}
        >
          {step ? "Return to sign in" : "Forgot password?"}
        </button>
      </section>
    </main>
  );
}
