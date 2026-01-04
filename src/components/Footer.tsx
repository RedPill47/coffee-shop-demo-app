import { useLocation } from "react-router-dom";
import { LanguageSelector } from "./LanguageSelector";
import { Separator } from "./ui/separator";

export default function Footer() {
  const { pathname } = useLocation();
  const hide = pathname.startsWith("/admin");
  if (hide) return null;

  return (
    <footer className="border-t mt-12">
      <div className="container mx-auto px-4 max-w-6xl py-8">
        <div className="grid md:grid-cols-3 gap-6 text-sm">
          <div>
            <h3 className="font-semibold mb-2">Café Aroma</h3>
            <p className="text-muted-foreground">Specialty coffee roasted with care. Sourcing the finest beans from around the world.</p>
          </div>
          <div>
            <h3 className="font-semibold mb-2">Hours</h3>
            <p className="text-muted-foreground">Monday - Friday: 7am - 6pm</p>
            <p className="text-muted-foreground">Saturday - Sunday: 8am - 7pm</p>
          </div>
          <div>
            <h3 className="font-semibold mb-2">Contact</h3>
            <p className="text-muted-foreground">123 Coffee Street, Roast City</p>
            <p className="text-muted-foreground">+1 (555) 123-4567</p>
            <p className="text-muted-foreground">hello@cafearoma.com</p>
          </div>
        </div>
        <Separator className="my-6" />
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} Café Aroma. All rights reserved.
          </p>
          <LanguageSelector />
        </div>
      </div>
    </footer>
  );
}

