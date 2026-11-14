"use client";

type Props = {
  action: () => Promise<void>;
  confirmMessage: string;
  label?: string;
};

// A delete button that asks for confirmation before submitting.
export default function DeleteButton({
  action,
  confirmMessage,
  label = "Delete",
}: Props) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(confirmMessage)) event.preventDefault();
      }}
    >
      <button
        type="submit"
        className="rounded-full border border-red-500/50 px-3 py-1.5 text-xs font-semibold text-red-500 transition hover:bg-red-500/10"
      >
        {label}
      </button>
    </form>
  );
}