import { ReactNode, Fragment } from "react";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator } from "@/components/ui/breadcrumb";

type Crumb = { label: string; to?: string };

export default function PageHeader({ title, subtitle, children, crumbs }: { title: string; subtitle?: string; children?: ReactNode; crumbs?: Crumb[] }) {
  return (
    <div className="mb-8">
      {crumbs && crumbs.length ? (
        <Breadcrumb>
          <BreadcrumbList>
            {crumbs.map((c, i) => (
              <Fragment key={`${c.label}-${i}`}>
                <BreadcrumbItem>
                  {c.to ? <BreadcrumbLink href={c.to}>{c.label}</BreadcrumbLink> : <span className="text-muted-foreground">{c.label}</span>}
                </BreadcrumbItem>
                {i < crumbs.length - 1 && <BreadcrumbSeparator />}
              </Fragment>
            ))}
          </BreadcrumbList>
        </Breadcrumb>
      ) : null}
      <h1 className="text-4xl font-bold mb-2 mt-2">{title}</h1>
      {subtitle && <p className="text-muted-foreground">{subtitle}</p>}
      {children}
    </div>
  );
}
