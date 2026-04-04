import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

export async function RedirectCheck() {
    const headersList = await headers();

    const pathname = headersList.get("x-middleware-pathname");
    const search = headersList.get("x-middleware-search") || "";

    if (!pathname) return null;

    let redirectUrl: string | null = null;

    try {
        const fullPath = pathname + search;

        // Check for exact full match first (path + query)
        const exactMatch = await prisma.redirectRule.findUnique({
            where: { sourcePath: fullPath },
        });

        if (exactMatch && exactMatch.isActive) {
            redirectUrl = exactMatch.destinationUrl;
        } else {
            // Fallback: Check for path-only match
            const pathMatch = await prisma.redirectRule.findUnique({
                where: { sourcePath: pathname },
            });

            if (pathMatch && pathMatch.isActive) {
                let finalDest = pathMatch.destinationUrl;
                // Append original search params if the rule didn't match them explicitly
                if (search) {
                    const separator = finalDest.includes("?") ? "&" : "?";
                    finalDest += separator + search.substring(1); // remove leading ?
                }
                redirectUrl = finalDest;
            }
        }
    } catch (error) {
        // Ignore DB errors to not break the app
        console.error("Redirect check DB error:", error);
    }

    if (redirectUrl) {
        redirect(redirectUrl);
    }

    return null;
}

