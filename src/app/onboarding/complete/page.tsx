"use client";

import { useEffect, useMemo, useState } from "react";

import { ENV } from "@/config";

type State =
  | { status: "idle" | "loading" }
  | { status: "error"; message: string };

export default function OnboardingCompletePage() {
  const [state, setState] = useState<State>({ status: "idle" });

  const accessToken = useMemo(() => {
    if (typeof window === "undefined") return null;
    return new URLSearchParams(window.location.search).get("access_token");
  }, []);

  useEffect(() => {
    const run = async () => {
      if (!accessToken) {
        setState({
          status: "error",
          message: "Falta el access_token. Vuelve a iniciar sesión para completar el onboarding.",
        });
        return;
      }

      setState({ status: "loading" });

      const response = await fetch("/api/dashboard-token", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ accessToken }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { error?: string };
        const reason =
          typeof payload.error === "string" ? payload.error : "No se pudo completar el login";
        setState({ status: "error", message: reason });
        return;
      }

      const { token, isOnboarded } = (await response.json()) as {
        token?: string;
        isOnboarded?: boolean;
      };

      if (isOnboarded !== true) {
        setState({
          status: "error",
          message: "El usuario aún no aparece como onboarded. Vuelve a intentarlo.",
        });
        return;
      }

      if (!token) {
        setState({ status: "error", message: "Respuesta inválida del servidor" });
        return;
      }

      const dashboardCallback = new URL("/auth/callback", ENV.DASHBOARD_BASE_URL);
      dashboardCallback.searchParams.set("token", token);
      dashboardCallback.searchParams.set("redirect", "/");

      window.location.assign(dashboardCallback.toString());
    };

    void run();
  }, [accessToken]);

  if (state.status === "error") {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/70 p-6 text-center">
          <h1 className="text-xl font-semibold">No se pudo completar el onboarding</h1>
          <p className="mt-3 text-sm text-slate-300">{state.message}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/70 p-6 text-center">
        <h1 className="text-xl font-semibold">Redirigiendo al dashboard…</h1>
        <p className="mt-3 text-sm text-slate-400">Estamos configurando tu sesión.</p>
      </div>
    </main>
  );
}
