export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || request.headers.get('authorization') !== `Bearer ${cronSecret}`) {
    return new Response('Unauthorized', { status: 401 });
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    return new Response('Supabase environment variables are missing', { status: 500 });
  }

  const queryUrl = new URL('/rest/v1/profiles', supabaseUrl);
  queryUrl.searchParams.set('select', 'id');
  queryUrl.searchParams.set('limit', '1');

  try {
    // Vercel Hobby allows one scheduled invocation per day; make a few small DB reads per run.
    for (let requestNumber = 0; requestNumber < 3; requestNumber += 1) {
      const response = await fetch(queryUrl, {
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${supabaseAnonKey}`,
        },
        cache: 'no-store',
      });

      if (!response.ok) {
        console.error(`Supabase keep-alive request failed with status ${response.status}`);
        return new Response('Supabase request failed', { status: 502 });
      }

      // Consume the response without returning profile data from this function.
      await response.arrayBuffer();
    }

    return Response.json({ ok: true });
  } catch (error) {
    console.error('Supabase keep-alive request failed', error);
    return new Response('Supabase request failed', { status: 502 });
  }
}
