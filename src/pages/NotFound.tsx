import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container mx-auto px-4 max-w-6xl">
        <PageHeader title="Page Not Found" crumbs={[{label:'Home', to:'/'},{label:'404'}]} />
        <div className="text-center py-24">
          <h1 className="mb-2 text-6xl font-bold">404</h1>
          <p className="mb-6 text-lg text-muted-foreground">Oops! The page you’re looking for doesn’t exist.</p>
          <Link to="/">
            <Button>Return to Home</Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
