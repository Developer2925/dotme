import { requireAdminPage } from "@/lib/admin/require-admin";
import { getProviderStore, isProvider, providerStatuses } from "@/lib/admin/providers";
import { SettingsView } from "./settings-view";

export const dynamic = "force-dynamic";

export default async function Settings() {
  const me = await requireAdminPage();
  const store = await getProviderStore();
  // a session issued before providers were recorded: remember its method now
  if (isProvider(me.provider)) await store?.markConnected(me.provider).catch(() => {});
  const state = (await store?.state().catch(() => null)) ?? { connected: [], disabled: [] };
  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <SettingsView statuses={providerStatuses(state, me.provider)} />
    </div>
  );
}
