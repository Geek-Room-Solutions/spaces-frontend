/** What a composer preview action returns (as JSON in its message). */
export type ComposerPreview = {
  selected: number;
  eligible: number;
  excluded: number;
  blocked?: string;
  confirmationToken: string;
  previews: Array<{ relationship: string; subject: string; html: string; text: string }>;
};

/** Shared by the real composer and browser fixtures; no silent disabled confirmation. */
export function confirmationBlockReason(preview?: {
  eligible: number;
  blocked?: string;
}): string | null {
  if (!preview) return "Preview this exact message and audience before confirming.";
  if (preview.blocked) return preview.blocked;
  if (preview.eligible === 0)
    return "No eligible recipients. Check the selected audience and email permissions; optional updates need event opt-in, and promotions need marketing opt-in. Required event actions use Communications operational templates.";
  return null;
}
