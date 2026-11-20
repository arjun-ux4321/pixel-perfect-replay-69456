import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Logo } from "./logo";

const navLink =
  "text-sm font-medium text-muted-foreground transition-colors hover:text-foreground data-[status=active]:text-primary";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-4 sm:gap-7">
          <Link to="/" className={`${navLink} hidden sm:inline`} activeOptions={{ exact: true }}>
            Home
          </Link>
          <Link to="/screenplay" className={`${navLink} whitespace-nowrap`}>
            <span className="hidden sm:inline">My </span>Screenplay
          </Link>
          <Button asChild size="sm" variant="hero">
            <Link to="/create">
              <Plus /> <span className="hidden sm:inline">Create Film</span>
              <span className="sm:hidden">New</span>
            </Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border/60">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:px-6">
        <p>
          <span className="font-display text-base font-bold uppercase tracking-wide text-foreground">
            <span className="text-primary">AI</span> Short-Film
          </span>{" "}
          — AI-based short film generation system
        </p>
        <p>For students, beginner filmmakers &amp; content creators.</p>
      </div>
    </footer>
  );
}
