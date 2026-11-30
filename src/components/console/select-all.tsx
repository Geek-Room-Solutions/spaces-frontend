"use client";

/** Header checkbox that toggles every `name` checkbox in the same form. */
export function SelectAll({
  name = "ids",
  defaultChecked,
}: {
  name?: string;
  defaultChecked?: boolean;
}) {
  return (
    <input
      type="checkbox"
      defaultChecked={defaultChecked}
      aria-label="Select all"
      className="accent-orange size-[18px] cursor-pointer"
      onChange={(e) => {
        const form = e.currentTarget.form;
        form
          ?.querySelectorAll<HTMLInputElement>(`input[type=checkbox][name="${name}"]`)
          .forEach((box) => {
            box.checked = e.currentTarget.checked;
          });
      }}
    />
  );
}
