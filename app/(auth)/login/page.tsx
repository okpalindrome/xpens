"use client";

import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { BarChart2, Mail, Tag } from "lucide-react";

const features = [
  {
    icon: Mail,
    title: "Auto-import",
    desc: "Pulls UPI transactions directly from your Gmail inbox.",
  },
  {
    icon: Tag,
    title: "Label & organise",
    desc: "Categorise spending with custom labels and emoji.",
  },
  {
    icon: BarChart2,
    title: "Visualise",
    desc: "Charts, category breakdowns, and XLSX exports.",
  },
];

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm space-y-8">
        {/* Brand */}
        <div className="space-y-1 text-center">
          <h1 className="text-3xl font-semibold tracking-tight">Xpens</h1>
          <p className="text-sm text-muted-foreground">
            Invite-only personal expense tracker for UPI transactions
          </p>
        </div>

        {/* Feature highlights */}
        <ul className="space-y-3">
          {features.map(({ icon: Icon, title, desc }) => (
            <li key={title} className="flex items-start gap-3">
              <span className="mt-0.5 rounded-md bg-muted p-1.5">
                <Icon className="h-3.5 w-3.5 text-muted-foreground" />
              </span>
              <span className="text-sm">
                <span className="font-medium">{title}</span>
                <span className="text-muted-foreground"> — {desc}</span>
              </span>
            </li>
          ))}
        </ul>

        {/* Sign-in */}
        <div className="space-y-3">
          <Button
            className="w-full gap-2"
            onClick={() => signIn("google", { callbackUrl: "/" })}
          >
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
            Continue with Google
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Access is by invitation only.
          </p>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-muted-foreground">
          Open source ·{" "}
          <a
            href="https://github.com/okpalindrome/xpens"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-foreground transition-colors"
          >
            github.com/okpalindrome/xpens
          </a>
        </p>
      </div>
    </div>
  );
}
