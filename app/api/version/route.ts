export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const commit = process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA ?? "";
  // Converte o identificador hexadecimal do commit em um inteiro estável por publicação.
  const version = commit ? String(Number.parseInt(commit.slice(0, 12), 16)) : "1";
  return Response.json(
    { version },
    { headers: { "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate" } }
  );
}
