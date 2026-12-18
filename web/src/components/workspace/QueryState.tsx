import EmptyState from "@/components/common/EmptyState";
import PageLoader from "@/components/common/PageLoader";
import { messageOf } from "@/networking/error-type";

/**
 * Loading, error and empty, in one place, so every list says them the same way.
 * `emptyIcon` is the picture on the empty card — the thing the list would hold.
 */
export default function QueryState({
  isLoading, error, isEmpty, emptyTitle, emptyHint, emptyIcon, loadingLabel, children, action,
}: {
  isLoading: boolean;
  error: unknown;
  isEmpty?: boolean;
  emptyTitle?: string;
  emptyHint?: string;
  emptyIcon?: React.ComponentType<{ className?: string }>;
  loadingLabel?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  if (isLoading) return <PageLoader label={loadingLabel} />;
  if (error) {
    return (
      <EmptyState
        title="That did not load"
        hint={messageOf(error, "Check your connection and try again.")}
      />
    );
  }
  if (isEmpty) {
    return (
      <EmptyState
        title={emptyTitle ?? "Nothing here yet"}
        hint={emptyHint ?? "This will fill up as things happen."}
        icon={emptyIcon}
      >
        {action}
      </EmptyState>
    );
  }
  return <>{children}</>;
}
