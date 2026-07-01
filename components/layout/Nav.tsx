import Link from "next/link";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

export default function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-primary text-primary-fg text-sm font-bold">
            β
          </span>
          <span>
            ISLP <span className="text-muted">Interactive</span>
          </span>
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/#chapters" className="text-muted transition-colors hover:text-foreground">
            Chapters
          </Link>
          <a
            href="https://www.statlearning.com"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden text-muted transition-colors hover:text-foreground sm:inline"
          >
            The Book
          </a>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
