import { reportAction } from "@/app/actions/reports";
import { ActionForm } from "./ActionForm";
import { SubmitButton } from "./SubmitButton";

export function ReportButton({ targetType, targetId }: { targetType: "user" | "gig"; targetId: string }) {
  return (
    <details className="text-xs text-stone-500">
      <summary className="cursor-pointer hover:text-red-600">⚑ Report</summary>
      <ActionForm action={reportAction} className="mt-2 space-y-2" resetOnSuccess>
        <input type="hidden" name="targetType" value={targetType} />
        <input type="hidden" name="targetId" value={targetId} />
        <textarea name="reason" required minLength={10} maxLength={1000} rows={3} className="input" placeholder="What's wrong?" />
        <SubmitButton className="btn-secondary">Send report</SubmitButton>
      </ActionForm>
    </details>
  );
}
