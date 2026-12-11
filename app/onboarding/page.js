import { redirect } from "next/navigation";
import { getUser } from "@/lib/session";
import { getProfile, getGitHubProfile, getProductHuntProfile } from "@/lib/data";
import ProfileForm from "@/app/components/ProfileForm";
import ConnectAccounts from "@/app/components/ConnectAccounts";
import { producthuntConfigured } from "@/lib/producthunt";

export default async function OnboardingPage({ searchParams }) {
  const user = await getUser();
  if (!user) redirect("/login");
  if (await getProfile(user.id)) redirect("/swipe");
  const { producthunt: producthuntStatus } = await searchParams;
  const [github, producthunt] = await Promise.all([getGitHubProfile(user.id), getProductHuntProfile(user.id)]);

  return (
    <div className="space-y-4">
      {/* manage off: Refresh/Disconnect need a saved profile. They can just not save what got filled in. */}
      <ConnectAccounts
        returnTo="/onboarding"
        github={github}
        showProductHunt={producthuntConfigured()}
        producthunt={producthunt}
        producthuntStatus={producthuntStatus}
        manage={false}
      />
      <ProfileForm
        github={github}
        producthunt={producthunt}
        title="About you"
        intro="Builders see this when you match, so they know who's trying their thing."
        submitLabel="Let's go"
      />
    </div>
  );
}
