import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";

import { createSupabaseAdminClient } from "@/lib/supabase/server";

const DASHBOARD_TOKEN_TTL_SECONDS = 60; // 1 minuto de validez

export async function POST(request: NextRequest) {
  const signingSecret = process.env.DASHBOARD_SIGNING_SECRET;

  if (!signingSecret) {
    return NextResponse.json(
      { error: "Falta la variable DASHBOARD_SIGNING_SECRET" },
      { status: 500 }
    );
  }

  const { accessToken } = await request.json().catch(() => ({ accessToken: null }));

  if (!accessToken || typeof accessToken !== "string") {
    return NextResponse.json(
      { error: "accessToken es requerido" },
      { status: 400 }
    );
  }

  const supabaseAdmin = createSupabaseAdminClient();
  const {
    data: { user },
    error,
  } = await supabaseAdmin.auth.getUser(accessToken);

  if (error || !user) {
    return NextResponse.json(
      { error: "Token de Supabase inválido" },
      { status: 401 }
    );
  }

  const { data: onboardingRow, error: onboardingError } = await supabaseAdmin
    .from("auth_users")
    .select("is_onboarded")
    .eq("id", user.id)
    .maybeSingle();

  if (onboardingError) {
    return NextResponse.json(
      { error: "No se pudo comprobar el estado de onboarding" },
      { status: 500 }
    );
  }

  const isOnboarded = onboardingRow?.is_onboarded === true;

  const payload = {
    sub: user.id,
    email: user.email,
    aud: "ascend-dashboard",
    iss: "ascend-login",
  } as const;

  const token = jwt.sign(payload, signingSecret, {
    expiresIn: DASHBOARD_TOKEN_TTL_SECONDS,
  });

  return NextResponse.json({
    token,
    expiresIn: DASHBOARD_TOKEN_TTL_SECONDS,
    isOnboarded,
  });
}
