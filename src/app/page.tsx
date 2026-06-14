import { FridgeRecipeApp } from "@/components/FridgeRecipeApp";
import { getPublicProviderStatus } from "@/lib/providers/providerConfig";

export const dynamic = "force-dynamic";

export default function Home() {
  return <FridgeRecipeApp providerStatus={getPublicProviderStatus()} />;
}
