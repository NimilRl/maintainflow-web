/** Translate known catalogue identifiers; humanize future server catalogue entries. */
import { useTranslations } from "next-intl";
import { humanizeModuleName } from "../permissionsRules";
export function usePermissionLabel() {
  const t = useTranslations("permissionAccess");
  const moduleLabel = (module: string) => t.has(`modules.${module}`) ? t(`modules.${module}`) : humanizeModuleName(module);
  const permissionLabel = (key: string) => {
    const [module, ...parts] = key.split(".");
    const action = parts.join("_");
    return `${moduleLabel(module)}: ${t.has(`actions.${action}`) ? t(`actions.${action}`) : humanizeModuleName(parts.join(" "))}`;
  };
  return { moduleLabel, permissionLabel };
}
