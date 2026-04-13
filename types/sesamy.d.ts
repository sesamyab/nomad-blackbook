import "react";

declare module "react" {
    interface HTMLAttributes<T> {
        "publisher-content-id"?: string;
        pass?: string;
        price?: string;
        currency?: string;
    }
}
