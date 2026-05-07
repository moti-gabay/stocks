import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div
      className="min-h-[60vh] flex items-center justify-center text-center"
      data-testid="not-found-page"
    >
      <div className="space-y-4 max-w-md">
        <div className="font-mono text-8xl font-bold text-muted-foreground/30">
          404
        </div>
        <h1 className="text-2xl font-bold">Page not found</h1>
        <p className="text-sm text-muted-foreground">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <Link
          to="/"
          className="inline-flex items-center px-4 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-medium transition-colors"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
