/**
 * @file request.ts
 * @description next-intl request configuration for localized message loading.
 */
import { getRequestConfig } from "next-intl/server";

export default getRequestConfig(async () => {
  const locale = "en";

  return {
    locale,
    messages: (await import(`./messages/${locale}.json`)).default,
  };
});
