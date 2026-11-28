import { z } from "zod";

import { isWebUrl } from "@/lib/safe-href";

export { isWebUrl };

/** A link we'll render as an href: absolute and http(s) only. */
export const webUrl = (message = "Enter a full link starting with https://") =>
  z.string().trim().url(message).refine(isWebUrl, message);
