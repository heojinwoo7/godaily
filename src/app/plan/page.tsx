import { getPlans } from "@/lib/plan-actions";
import { koreaDate } from "@/types/plan";
import PlanBoard from "@/components/PlanBoard";

export const dynamic = "force-dynamic";

export default async function PlanPage() {
  const plans = await getPlans();

  return (
    <main className="animate-fade-in-up mx-auto max-w-2xl px-5 py-6 md:py-10">
      <h1 className="mb-5 text-xl font-bold tracking-tight text-foreground md:text-2xl">
        계획
      </h1>
      <PlanBoard plans={plans} today={koreaDate()} />
    </main>
  );
}
