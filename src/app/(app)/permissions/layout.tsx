/** Scope next-intl to Permissions; honor the locale cookie or the browser language.
 * The rest of the app has no intl provider yet, so this avoids a global migration.
 */
import { cookies, headers } from "next/headers";
import { NextIntlClientProvider } from "next-intl";

export default async function PermissionsLayout({ children }: { children: React.ReactNode }) {
  const requested = (await cookies()).get("NEXT_LOCALE")?.value ?? (await headers()).get("accept-language")?.split(",")[0]?.split("-")[0];
  const locale = requested === "es" || requested === "fr" ? requested : "en";
  const { permissionAccess } = (await import(`@/i18n/messages/${locale}.json`)).default;
  // Explicit formats/now avoid inheriting an unconfigured global next-intl request plugin.
  return <NextIntlClientProvider locale={locale} messages={{ permissionAccess }} timeZone="UTC" formats={{}} now={new Date()}>{children}</NextIntlClientProvider>;
}
