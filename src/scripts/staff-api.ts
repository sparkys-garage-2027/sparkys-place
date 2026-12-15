let locked = false;

export function lockWorkspace() {
  show('locked');
  locked = true;
  byId('staff-nav').hidden = true;
  byId<HTMLFormElement>('editor').reset();
  for (const id of ['record-list', 'summary', 'current-file', 'dates-list', 'dates-title'])
    byId(id).replaceChildren();
}

export async function call<T>(action: string, body?: unknown): Promise<T> {
  if (locked && action !== 'logout') throw Error('Sign in again to continue.');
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
  if (!locked && result.status === 401 && !['setup', 'login', 'change', 'logout'].includes(action)) {
    lockWorkspace();
    byId('logout').hidden = true;
    byId('sign-in-again').hidden = false;
    say('Your session has ended. Sign in again to continue.', true);
    throw Error('Session ended.');
  }
  if (!result.headers.get('content-type')?.includes('application/json'))
    throw Error('The staff service is unavailable. Try again in a moment.');
  const data = await result.json();
  if (locked && action !== 'logout') throw Error('Sign in again to continue.');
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
  if (locked) return;
  say(error instanceof Error ? error.message : 'Something went wrong. Try again.', true);
}
export function show(id: string) {
  if (locked) return;
  if (id !== 'inbox') byId('messages').replaceChildren();
  if (id !== 'credentials') byId<HTMLFormElement>('credentials').reset();
  for (const name of ['credentials', 'records', 'dates', 'editor', 'review', 'inbox', 'handoff'])
    byId(name).hidden = name !== id;
  const alertStatus = byId('alert-status');
  alertStatus.hidden = !alertStatus.dataset.ready || id !== 'records';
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
