import React from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface LayoutProps {
  children: React.ReactNode;
  /** Full-width content that sits directly under the header, on the same colour. */
  hero?: React.ReactNode;
  hideAdd?: boolean;
}

const Logo = () => (
  <Link
    to="/"
    className="flex items-center gap-2.5 rounded-md font-display text-2xl font-bold tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-4 focus-visible:ring-offset-transparent"
  >
    <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
      <circle cx="16" cy="16" r="16" fill="#FFD55C" />
      <circle cx="16" cy="16" r="10.5" fill="#fff" />
      <path d="M9.5 19C10 11.5 15 8.5 22.5 9.5C23 17 18.5 22 11.5 21.5Z" fill="#2F7049" />
      <path d="M9 23L18.5 13.5" stroke="#17301F" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
    FoodFusion
  </Link>
);

export const Layout = ({ children, hero, hideAdd }: LayoutProps) => (
  <div className="flex min-h-dvh flex-col">
    <a
      href="#main"
      className="sr-only z-50 rounded-md bg-foreground px-4 py-2 text-background focus:not-sr-only focus:absolute focus:left-4 focus:top-4"
    >
      Skip to content
    </a>
    <div className={cn(hero && "relative overflow-hidden bg-tomato text-white")}>
      <header className={cn("relative z-10", !hero && "border-b")}>
        <div className="container flex h-[72px] items-center justify-between">
          <Logo />
          {!hideAdd && (
            <Button asChild className={cn("h-11 rounded-full px-5", hero && "bg-white text-foreground hover:bg-butter")}>
              <Link to="/recipes/new">
                <Plus /> Add recipe
              </Link>
            </Button>
          )}
        </div>
      </header>
      {hero}
    </div>
    <main id="main" className="container flex-1 py-8 md:py-12">
      {children}
    </main>
    <footer className="bg-primary text-primary-foreground">
      <div className="container flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-8">
        <Logo />
        <p className="text-sm opacity-80">© {new Date().getFullYear()} FoodFusion</p>
      </div>
    </footer>
  </div>
);
