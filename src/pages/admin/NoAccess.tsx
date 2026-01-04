import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Link } from "react-router-dom";

export default function NoAccess({ what = "this section" }: { what?: string }) {
  return (
    <Card className="p-6">
      <h2 className="text-lg font-semibold">Insufficient permissions</h2>
      <Separator className="my-3" />
      <p className="text-sm text-muted-foreground">
        You don&apos;t have access to {what}. Ask an administrator to grant permissions.
      </p>
      <div className="mt-4">
        <Link to="/admin" className="text-primary underline">Back to Admin</Link>
      </div>
    </Card>
  );
}

