"use server";

import { cookies } from "next/headers";
import { redirect, RedirectType } from "next/navigation";
import { CAPSULE_MODE_COOKIE, parseCapsuleMode } from "@/lib/capsule-mode";
import { safeReturnPath } from "@/lib/return-path";

export async function saveCapsuleMode(formData: FormData) {
    (await cookies()).set(
        CAPSULE_MODE_COOKIE,
        parseCapsuleMode(formData.get("mode")),
        {
            path: "/",
            maxAge: 365 * 24 * 60 * 60,
            sameSite: "lax",
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
        },
    );
    // Replace, so the settings page isn't left in the browser history
    redirect(safeReturnPath(formData.get("returnTo")), RedirectType.replace);
}
