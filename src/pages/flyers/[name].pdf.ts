import type { APIRoute } from 'astro';
import { handout, handoutPaths } from '../../build/meeting-flyers';

export function getStaticPaths() {
  return handoutPaths.map((path) => ({
    params: { name: path.slice('/flyers/'.length, -4) },
    props: { path },
  }));
}

export const GET: APIRoute = async ({ props }) => {
  const bytes = await handout(props.path);
  return new Response(new Uint8Array(bytes), { headers: { 'Content-Type': 'application/pdf' } });
};
