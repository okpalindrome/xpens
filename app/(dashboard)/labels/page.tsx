import { LabelsManager } from "@/components/labels/LabelsManager";

export default function LabelsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Labels</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Organize your transactions with custom labels
        </p>
      </div>
      <LabelsManager />
    </div>
  );
}
