export const CAPSULE_MODE_COOKIE = "capsule_mode";

export const CAPSULE_MODES = [
    {
        id: "v0",
        name: "Capsule 0.x",
        description:
            "The older format, DCA 0.10. The page is encrypted and the browser unlocks it.",
    },
    {
        id: "v1",
        name: "Capsule 1.0",
        description:
            "DCA v1. The page is encrypted and the browser unlocks it.",
    },
    {
        id: "v1-edge",
        name: "Capsule 1.0, unlocked on the server",
        description:
            "DCA v1. The server unlocks the page with your login cookie and sends readable text. If it can't, the browser unlocks the page instead.",
    },
] as const;

export type CapsuleMode = (typeof CAPSULE_MODES)[number]["id"];

export const DEFAULT_CAPSULE_MODE: CapsuleMode = "v1";

export function parseCapsuleMode(value: unknown): CapsuleMode {
    return (
        CAPSULE_MODES.find((mode) => mode.id === value)?.id ??
        DEFAULT_CAPSULE_MODE
    );
}
