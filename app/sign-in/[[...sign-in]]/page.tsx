import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return <div className="py-12 text-center text-sm text-foreground/70">Clerk ayarları yapılmadan giriş ekranı açılamaz.</div>;
  }

  return (
    <div className="flex justify-center py-12">
      <SignIn forceRedirectUrl="/chat" />
    </div>
  );
}
