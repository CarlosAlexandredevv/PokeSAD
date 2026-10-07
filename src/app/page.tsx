import { GoogleSignIn } from "@/components/google-sign-in";

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <div className="flex w-full max-w-md flex-col items-center gap-6 text-center">
        <h1 className="retro text-lg">PokeSAD</h1>
        <p className="max-w-sm text-sm leading-6 text-muted-foreground">
          Entre com sua conta Google para montar o time.
        </p>
        <GoogleSignIn />
      </div>
    </main>
  );
}
