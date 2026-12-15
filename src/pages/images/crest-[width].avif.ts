import type { APIRoute } from 'astro';
import sharp from 'sharp';

// Build local variants directly from the approved transparent PNG, never from a previous resize.
export function getStaticPaths() {
  return [224, 400, 640].map((width) => ({ params: { width: String(width) }, props: { width } }));
}

export const GET: APIRoute = async ({ props }) => {
  const data = await sharp('public/images/sparkys-place.png')
    .resize(props.width)
    .avif({ quality: 74, chromaSubsampling: '4:4:4' })
    .toBuffer();
  return new Response(new Uint8Array(data), { headers: { 'Content-Type': 'image/avif' } });
};
