export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const commit = process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA ?? "";
  const version = commit ? `v0.1.0 · ${commit.slice(0, 7)}` : "v0.1.0";
  return Response.json(
    { version },
    { headers: { "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate" } }
  );
}
