import Link from "next/link";
import { SiteShell } from "@/components/shell";
import { buttonVariants, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";

export default function NotFoundPage() {
  return (
    <SiteShell locale="en">
      <Card variant="panel" className="mx-auto max-w-xl">
        <CardHeader>
          <div className="spec-mono text-xs font-semibold uppercase text-brand">404</div>
          <CardTitle className="text-[22px] leading-[28px]">Page not found</CardTitle>
          <CardDescription>The requested NAS specification or tool route does not exist.</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/" className={buttonVariants({ variant: "brand", size: "md" })}>
            HomeNASWiki
          </Link>
        </CardContent>
      </Card>
    </SiteShell>
  );
}
