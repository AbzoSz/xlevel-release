import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db, schema } from "@/db";
import { sendMail } from "./mail";

/** Email confirmation is off until SMTP is set up; AUTH_REQUIRE_EMAIL_VERIFICATION=true turns it back on. */
const requireVerification = process.env.AUTH_REQUIRE_EMAIL_VERIFICATION === "true";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "sqlite",
    schema: { user: schema.user, session: schema.session, account: schema.account, verification: schema.verification },
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: requireVerification,
    minPasswordLength: 8,
    sendResetPassword: async ({ user, url }) => {
      await sendMail(
        user.email,
        "Reset your X Level password / إعادة تعيين كلمة المرور",
        `Open this link to choose a new password:\nافتح الرابط لاختيار كلمة مرور جديدة:\n\n${url}\n\nIf you didn't ask for this, ignore this email.`,
      );
    },
  },
  emailVerification: {
    sendOnSignUp: requireVerification,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendMail(
        user.email,
        "Confirm your X Level account / تأكيد حسابك",
        `Open this link to confirm your email:\nافتح الرابط لتأكيد بريدك الإلكتروني:\n\n${url}`,
      );
    },
  },
  plugins: [nextCookies()],
});
