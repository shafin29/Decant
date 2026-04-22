const ACTOR_ID = 'VhxlqQXRwhW8H5hNV';

async function apifyFetch(path: string, options?: RequestInit) {
  const res = await fetch(`https://api.apify.com/v2${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${process.env.APIFY_API_TOKEN}`,
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });
  if (!res.ok) throw new Error(`Apify ${path} → ${res.status}`);
  return res.json();
}

export async function enrichLinkedInProfile(linkedinUrl: string) {
  const { data: run } = await apifyFetch(`/acts/${ACTOR_ID}/runs`, {
    method: 'POST',
    body: JSON.stringify({ username: linkedinUrl }),
  });

  const runId: string = run.id;
  let status: string = run.status;

  while (status !== 'SUCCEEDED' && status !== 'FAILED') {
    await new Promise((r) => setTimeout(r, 6000));
    const { data } = await apifyFetch(`/actor-runs/${runId}`);
    status = data.status;
  }

  if (status === 'FAILED') throw new Error('Apify actor run failed');

  const items: unknown[] = await apifyFetch(
    `/actor-runs/${runId}/dataset/items`
  );
  if (!items || items.length === 0) throw new Error('Apify returned no data');
  return items[0] as Record<string, unknown>;
}
