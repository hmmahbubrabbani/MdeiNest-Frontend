import Link from "next/link";
import { HeartPulse } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 grid gap-8 md:grid-cols-4">
        <div className="space-y-3 md:col-span-2">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-white">
              <HeartPulse className="h-4 w-4" />
            </span>
            <span>MediNest</span>
          </Link>
          <p className="text-xs text-muted-foreground max-w-md leading-relaxed">
            Health Disclaimer: MediNest facilitates specialist discovery, appointment scheduling, and AI-assisted
            triage guidance. It does not provide emergency medical care or replace licensed physician diagnosis.
            In a life-threatening emergency, call your local emergency number immediately.
          </p>
        </div>

        <div>
          <h3 className="font-semibold text-sm mb-3">Quick Links</h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link href="/doctors" className="hover:text-foreground">Find Specialists</Link></li>
            <li><Link href="/ai-assistant" className="hover:text-foreground">AI Health Assistant</Link></li>
            <li><Link href="/about" className="hover:text-foreground">About Us</Link></li>
            <li><Link href="/contact" className="hover:text-foreground">Contact & Support</Link></li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="font-semibold text-sm mb-3">Connect</h3>
          <a
            href="https://x.com"
            target="_blank"
            rel="noreferrer"
            aria-label="MediNest on X"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border hover:bg-muted"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
          </a>
          <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} MediNest. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}