import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return <div className="py-12 text-center text-sm text-foreground/70">Clerk ayarları yapılmadan kayıt ekranı açılamaz.</div>;
  }

  return (
    <div className="flex justify-center py-12">
      <SignUp forceRedirectUrl="/chat" />
    </div>
  );
}
