import { clerkMiddleware } from "@clerk/nextjs/server";
import { SIGN_IN_URL } from "@/lib/auth-routes";

export default clerkMiddleware(
  async (auth, request) => {
    const { pathname } = request.nextUrl;

    if (pathname === "/chart" || pathname.startsWith("/chart/")) {
      const { userId, redirectToSignIn } = await auth();
      if (!userId) return redirectToSignIn();
    }
  },
  { signInUrl: SIGN_IN_URL },
);

export const config = {
  matcher: [
    "/chart/:path*",
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for Clerk's auto-proxy path
    "/__clerk/:path*",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
