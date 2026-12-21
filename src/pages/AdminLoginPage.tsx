import { Eye, EyeOff, Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import logoImg from "../assets/logo.jpg";
import { getAdminSupabase } from "../lib/supabase";

export function AdminLoginPage(): JSX.Element {
  const navigate = useNavigate();
  const [checkingSession, setCheckingSession] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void getAdminSupabase()
      .then((supabase) => supabase.auth.getSession())
      .then(({ data }) => {
        if (!active) return;
        if (data.session) {
          navigate("/", { replace: true });
        } else {
          setCheckingSession(false);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to initialize auth.",
        );
        setCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, [navigate]);

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const supabase = await getAdminSupabase();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(signInError.message || "Invalid email or password.");
        return;
      }

      navigate("/", { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Sign-in failed. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#fff9f5] text-[#302126]">
      <header className="border-b border-[#d6ad91]/40 bg-[#fff9f5]/95">
        <div className="mx-auto flex h-20 max-w-[1280px] items-center justify-between px-6 lg:px-10">
          <div className="flex items-center gap-3">
            <img
              src={logoImg}
              alt="Dnyana’s Studio & Academy"
              className="h-11 w-11 rounded-full border border-[#d6ad91] object-cover"
            />
            <span className="text-[11px] font-medium uppercase leading-[1.15] tracking-[0.18em] text-[#302126]">
              Dnyana&rsquo;s
              <br />
              Admin
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1280px] flex-1 items-center justify-center px-6 py-16 lg:px-10">
        {checkingSession ? (
          <div className="w-full max-w-md animate-pulse border border-[#d6ad91]/50 bg-[#fff9f5] p-8 sm:p-10">
            <div className="h-11 w-11 rounded-full bg-[#f5e9e4]" />
            <div className="mt-5 h-3 w-28 bg-[#f5e9e4]" />
            <div className="mt-3 h-9 w-48 bg-[#f5e9e4]" />
            <div className="mt-6 space-y-4">
              <div className="h-11 w-full bg-[#f5e9e4]" />
              <div className="h-11 w-full bg-[#f5e9e4]" />
              <div className="h-11 w-full bg-[#f5e9e4]" />
            </div>
          </div>
        ) : (
          <div className="w-full max-w-md border border-[#d6ad91]/60 bg-[#fff9f5] p-8 shadow-sm sm:p-10">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#d6ad91] text-[#762f40]">
              <Lock className="h-5 w-5" strokeWidth={1.5} />
            </div>
            <p className="mt-5 text-[10px] font-medium uppercase tracking-[0.24em] text-[#a85d70]">
              Studio Management
            </p>
            <h1 className="mt-2 font-heading text-4xl text-[#762f40]">
              Catalogue Admin
            </h1>
            <p className="mt-2 text-xs leading-6 text-[#302126]/65">
              Sign in with your studio admin account to manage items, images, and tags.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="admin-email"
                  className="mb-1.5 block text-[10px] font-medium uppercase tracking-[0.18em] text-[#302126]/70"
                >
                  Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoFocus
                  required
                  placeholder="admin@dnyanasstudio.in"
                  className="h-11 w-full border border-[#d6ad91]/70 bg-[#fff9f5] px-3.5 text-sm text-[#302126] focus:border-[#762f40]"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="mb-1.5 block text-[10px] font-medium uppercase tracking-[0.18em] text-[#302126]/70"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="Enter password"
                    className="h-11 w-full border border-[#d6ad91]/70 bg-[#fff9f5] pl-3.5 pr-10 text-sm text-[#302126] focus:border-[#762f40]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-[#302126]/55 hover:bg-[#f5e9e4] hover:text-[#762f40]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <p role="alert" className="text-xs text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="h-11 w-full bg-[#762f40] text-[10px] font-medium uppercase tracking-[0.18em] text-[#fff9f5] transition-colors hover:bg-[#a85d70] disabled:opacity-50"
              >
                {submitting ? "Signing in..." : "Sign in"}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
