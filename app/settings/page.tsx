import { cookies, headers } from "next/headers";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
    CAPSULE_MODE_COOKIE,
    CAPSULE_MODES,
    parseCapsuleMode,
} from "@/lib/capsule-mode";
import { isV0Configured } from "@/lib/dca-publisher-v0";
import { returnPathFromReferer } from "@/lib/return-path";
import { saveCapsuleMode } from "./actions";

export default async function SettingsPage() {
    const current = parseCapsuleMode(
        (await cookies()).get(CAPSULE_MODE_COOKIE)?.value,
    );

    const requestHeaders = await headers();
    const returnTo = returnPathFromReferer(
        requestHeaders.get("referer"),
        requestHeaders.get("host"),
    );

    return (
        <div className="min-h-screen bg-background">
            <Navbar />
            <main className="max-w-2xl px-6 md:px-16 lg:px-24 pt-32 pb-24 box-content">
                <h1 className="font-serif text-4xl font-bold mb-3">Settings</h1>
                <p className="font-sans text-muted-foreground mb-10">
                    Choose how locked articles are unlocked in this browser.
                </p>
                <form action={saveCapsuleMode}>
                    <input type="hidden" name="returnTo" value={returnTo} />
                    <fieldset className="space-y-3">
                        <legend className="font-sans text-xs uppercase tracking-[0.3em] text-primary mb-4">
                            Unlock method
                        </legend>
                        {CAPSULE_MODES.map((mode) => {
                            const unavailable =
                                mode.id === "v0" && !isV0Configured();
                            return (
                                <label
                                    key={mode.id}
                                    className="flex gap-4 p-4 border border-border cursor-pointer has-[:checked]:border-primary has-[:disabled]:opacity-50 has-[:disabled]:cursor-not-allowed"
                                >
                                    <input
                                        type="radio"
                                        name="mode"
                                        value={mode.id}
                                        defaultChecked={mode.id === current}
                                        disabled={unavailable}
                                        className="mt-1 accent-primary"
                                    />
                                    <span>
                                        <span className="block font-sans font-semibold">
                                            {mode.name}
                                            {mode.id === current && (
                                                <span className="ml-2 font-normal text-sm text-primary">
                                                    In use
                                                </span>
                                            )}
                                        </span>
                                        <span className="block font-sans text-sm text-muted-foreground">
                                            {mode.description}
                                            {unavailable &&
                                                " Needs PERIOD_SECRET on the server."}
                                        </span>
                                    </span>
                                </label>
                            );
                        })}
                    </fieldset>
                    <button
                        type="submit"
                        className="mt-8 px-6 py-3 bg-primary text-primary-foreground font-sans text-sm font-semibold"
                    >
                        Save
                    </button>
                </form>
            </main>
            <Footer />
        </div>
    );
}
