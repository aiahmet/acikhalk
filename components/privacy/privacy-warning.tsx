import { AlertTriangle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface PrivacyWarningProps {
  message: string;
  visible: boolean;
}

export function PrivacyWarning({ message, visible }: PrivacyWarningProps) {
  if (!visible) {
    return null;
  }
  return (
    <Card className="border-warning/40 bg-warning/10">
      <CardContent className="flex items-start gap-3 p-4 text-sm">
        <AlertTriangle className="mt-0.5 h-4 w-4 text-warning" />
        <p>{message}</p>
      </CardContent>
    </Card>
  );
}

