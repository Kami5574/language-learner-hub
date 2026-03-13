import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";

export default function AuthPage() {
  const { login, register } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await register(email, password);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Authentication failed";
      setError(msg.replace("Firebase: ", "").replace(/\(auth\/.*\)\.?/, "").trim());
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=1920&q=80')`,
          filter: "brightness(0.7) saturate(1.2)",
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-br from-amber-900/60 via-orange-800/40 to-rose-900/60" />

      <div className="relative z-10 w-full max-w-md mx-4">
        <div
          className="rounded-3xl p-8 border border-white/20 shadow-2xl"
          style={{ background: "rgba(255,255,255,0.12)", backdropFilter: "blur(24px)" }}
        >
          <div className="text-center mb-8">
            <div className="text-5xl mb-3">🍵</div>
            <h1 className="text-3xl font-bold text-white">Lofi Study</h1>
            <p className="text-amber-200/80 mt-1 text-sm">Your calm English learning space</p>
          </div>

          <div className="flex rounded-xl overflow-hidden mb-6 bg-white/10">
            <button
              onClick={() => setIsLogin(true)}
              className={`flex-1 py-2.5 text-sm font-medium transition-all ${
                isLogin ? "bg-amber-500/80 text-white" : "text-white/70 hover:text-white"
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => setIsLogin(false)}
              className={`flex-1 py-2.5 text-sm font-medium transition-all ${
                !isLogin ? "bg-amber-500/80 text-white" : "text-white/70 hover:text-white"
              }`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm text-amber-100/80 mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 rounded-xl text-white placeholder-white/40 border border-white/20 focus:outline-none focus:border-amber-400/60 transition-colors"
                style={{ background: "rgba(255,255,255,0.1)" }}
                placeholder="your@email.com"
                required
              />
            </div>
            <div>
              <label className="block text-sm text-amber-100/80 mb-1.5">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-xl text-white placeholder-white/40 border border-white/20 focus:outline-none focus:border-amber-400/60 transition-colors"
                style={{ background: "rgba(255,255,255,0.1)" }}
                placeholder="••••••••"
                required
                minLength={6}
              />
            </div>

            {error && (
              <div className="text-red-300 text-sm bg-red-900/30 rounded-lg px-3 py-2 border border-red-400/20">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-amber-500/80 hover:bg-amber-500 text-white font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {loading ? "Loading..." : isLogin ? "Sign In" : "Create Account"}
            </button>
          </form>

          <p className="text-center text-xs text-white/40 mt-6">
            Study smarter, not harder 📚
          </p>
        </div>
      </div>
    </div>
  );
}
