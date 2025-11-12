import Link from 'next/link';
import { LogoIcon } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { History } from 'lucide-react';

export default function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-card">
      <div className="container flex h-16 items-center px-4 md:px-6">
        <Link href="/" className="mr-6 flex items-center space-x-2">
          <LogoIcon className="h-6 w-6 text-primary" />
          <span className="font-bold font-headline sm:inline-block">
            ProPassport Studio
          </span>
        </Link>
        <div className="flex flex-1 items-center justify-end space-x-4">
          <nav className="flex items-center space-x-1">
            <Button variant="ghost" size="icon" asChild>
                <Link href="/history">
                    <History className="h-5 w-5" />
                    <span className="sr-only">History</span>
                </Link>
            </Button>
          </nav>
        </div>
      </div>
    </header>
  );
}
