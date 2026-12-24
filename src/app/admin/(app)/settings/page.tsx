import { requireAdminPage } from "@/lib/admin/require-admin";
import { getProviderStore, isProvider, providerStatuses } from "@/lib/admin/providers";
import { PageHeader } from "../page-header";
import { SettingsView } from "./settings-view";

export const dynamic = "force-dynamic";

export default async function Settings() {
  const me = await requireAdminPage();
  const store = await getProviderStore();
  // a session issued before providers were recorded: remember its method now
  if (isProvider(me.provider)) await store?.markConnected(me.provider).catch(() => {});
  const state = (await store?.state().catch(() => null)) ?? { connected: [], disabled: [] };
  return (
    <div className="[&>:not(header)]:max-w-3xl">
      <PageHeader title="Settings" />
      <SettingsView statuses={providerStatuses(state, me.provider)} />
    </div>
  );
}
