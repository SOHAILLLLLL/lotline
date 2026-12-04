import type { TFunction } from "i18next";

import { ApiRequestError } from "./request";

/** One plain-language sentence for an error. Specific codes are handled by the calling page. */
export function describeError(error: unknown, t: TFunction): string {
  if (error instanceof ApiRequestError) {
    switch (error.code) {
      case "network":
        return t("common.noConnection");
      case "throttled":
        return t("common.throttled");
      case "permission_denied":
        return t("common.permissionDenied");
      case "validation_error":
        return t("common.fixFields");
    }
  }
  return t("common.unexpectedError");
}
