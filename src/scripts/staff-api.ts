export async function call<T>(action: string, body?: unknown): Promise<T> {
  const options: RequestInit = { cache: 'no-store', signal: AbortSignal.timeout(22000) };
  if (body !== undefined) {
    options.method = 'POST';
    if (body instanceof File) {
      options.body = body;
      options.headers = { 'X-Flyer-Reviewed': 'yes' };
    } else {
      options.headers = { 'Content-Type': 'application/json' };
      options.body = JSON.stringify(body);
    }
  }
  const result = await fetch(
    (document.body.dataset.host === 'vercel' ? '/api/site/' : '/api/site') + '?action=' + action,
    options,
  );
  if (!result.headers.get('content-type')?.includes('application/json'))
    throw Error('The staff service is unavailable. Try again in a moment.');
  const data = await result.json();
  if (!result.ok) throw Error(data.error || 'The request failed. Please try again.');
  return data;
}
export function byId<T extends HTMLElement = HTMLElement>(id: string) {
  return document.getElementById(id) as T;
}
export function input(form: HTMLFormElement, name: string) {
  return form.elements.namedItem(name) as HTMLInputElement;
}
export function say(text = '', error = false) {
  const status = byId('staff-state');
  status.classList.toggle('error', error);
  status.textContent = text;
  if (text) status.focus();
}
export function report(error: unknown) {
  say(error instanceof Error ? error.message : 'Something went wrong. Try again.', true);
}
export function show(id: string) {
  for (const name of ['credentials', 'records', 'dates', 'editor', 'review', 'inbox', 'handoff'])
    byId(name).hidden = name !== id;
  const alertStatus = byId('alert-status');
  alertStatus.hidden = !alertStatus.dataset.ready || !['records', 'inbox'].includes(id);
  const current = id === 'credentials' ? 'password' : id === 'inbox' ? 'inbox' : 'schedule';
  for (const name of ['password', 'inbox', 'schedule']) {
    const btn = byId('show-' + name);
    if (current === name) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  }
  say();
  window.scrollTo(0, 0);
}
export function action(label: string, task: () => void | Promise<void>, css = 'btn small outline') {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = css;
  button.textContent = label;
  button.onclick = async () => {
    button.disabled = true;
    try {
      await task();
    } catch (e) {
      report(e);
    } finally {
      button.disabled = false;
    }
  };
  return button;
}
