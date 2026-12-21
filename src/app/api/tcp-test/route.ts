import net from 'node:net';

export const dynamic = 'force-dynamic';

export async function GET() {
  const host = 'aws-1-us-east-1.pooler.supabase.com';
  const port = 5432;
  const result = await new Promise<{ ok: boolean; error?: string }>((resolve) => {
    const socket = net.createConnection({ host, port });
    const done = (value: { ok: boolean; error?: string }) => {
      socket.destroy();
      resolve(value);
    };
    socket.setTimeout(6000);
    socket.once('connect', () => done({ ok: true }));
    socket.once('timeout', () => done({ ok: false, error: 'timeout' }));
    socket.once('error', (error) => done({ ok: false, error: error.message }));
  });
  return Response.json({ host, port, ...result });
}
