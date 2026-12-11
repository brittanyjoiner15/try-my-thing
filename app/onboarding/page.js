import { redirect } from "next/navigation";
import { getUser } from "@/lib/session";
import { getProfile, getGitHubProfile, getProductHuntProfile } from "@/lib/data";
import ProfileForm from "@/app/components/ProfileForm";
import GitHubConnect from "@/app/components/GitHubConnect";
import ProductHuntConnect from "@/app/components/ProductHuntConnect";
import { producthuntConfigured } from "@/lib/producthunt";

export default async function OnboardingPage({ searchParams }) {
  const user = await getUser();
  if (!user) redirect("/login");
  if (await getProfile(user.id)) redirect("/swipe");
  const { producthunt: producthuntStatus } = await searchParams;
  const [github, producthunt] = await Promise.all([getGitHubProfile(user.id), getProductHuntProfile(user.id)]);

  return (
    <div className="space-y-4">
      {/* Signed up with GitHub: the form is already filled in, so the connect panel would just be noise. */}
      {!github && <GitHubConnect />}
      {/* No profile yet, so there's nothing to disconnect from: they can just not save what it filled in. */}
      {producthuntConfigured() && (
        <ProductHuntConnect producthunt={producthunt} status={producthuntStatus} returnTo="/onboarding" canDisconnect={false} />
      )}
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
