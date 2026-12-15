import { call, byId, input, report, say, show, action, lockWorkspace } from './staff-api';
import { anchor, node } from './events';
import type { Message } from '../lib/model';
import { setupEditor } from './editor';

export async function startStaff() {
  const form = byId<HTMLFormElement>('credentials');
  const host = document.body.dataset.host;
  if (host === 'mirror' || host === 'static') {
    show('handoff');
    return;
  }
  const provider = host === 'netlify' ? await import('@netlify/identity') : null;
  const reload = setupEditor();
  let mode: 'setup' | 'login' | 'change' | 'invite' | 'recovery' = 'login',
    token = '';
  const field = (name: string) => input(form, name);
  function credentials(which: typeof mode) {
    mode = which;
    form.reset();
    show('credentials');
    const isNew = mode !== 'login';
    const heading =
      mode === 'setup' ? 'Set up staff access' : mode === 'login' ? 'Staff sign in' : 'Choose a new password';
    byId('login-title').textContent = heading;
    byId('login-button').textContent = isNew ? 'Save password' : 'Sign in';
    byId('login-cancel').hidden = mode !== 'change';
    byId('code-help').hidden = mode !== 'setup';
    byId('pw-label').textContent = isNew ? 'New password (at least 14 characters)' : 'Password';
    field('password').autocomplete = isNew ? 'new-password' : 'current-password';
    field('password').minLength = isNew || !provider ? 14 : 1;
    for (const [name, label, visible] of [
      ['code', 'code-label', mode === 'setup'],
      ['current', 'old-label', mode === 'change'],
      ['email', 'email-label', !!provider && mode === 'login'],
      ['verify', 'verify-label', isNew],
    ] as const) {
      byId(label).hidden = !visible;
      field(name).disabled = !visible;
      field(name).required = visible;
    }
  }
  async function dashboard() {
    const state = await call<{ signedIn: boolean; setup?: boolean; provider: string }>('session');
    if (state.provider === 'preview') {
      show('handoff');
      return;
    }
    byId('logout').hidden = byId('staff-nav').hidden = !state.signedIn;
    if (!state.signedIn) {
      credentials(state.setup ? 'setup' : 'login');
      if (provider && (await provider.getUser())) {
        say('Your account needs the calendar-editor role. Sign in again after the role is granted.', true);
        byId('logout').hidden = false;
      }
      return;
    }
    byId('show-inbox').hidden = byId('show-password').hidden = !!provider;
    await reload();
  }
  byId('login-cancel').onclick = () => void reload();
  byId('show-password').onclick = () => credentials('change');
  byId('show-inbox').onclick = async () => {
    show('inbox');
    const list = byId('messages');
    const loading = node('p', '', 'Loading messages…');
    list.replaceChildren(loading);
    try {
      const { ids } = await call<{ ids: string[] }>('inbox');
      if (!loading.isConnected) return;
      list.replaceChildren();
      if (!ids.length) list.append(node('p', 'note', 'Your inbox is empty.'));
      for (const id of ids) {
        const card = node('details', 'message-card');
        const label = node(
          'summary',
          '',
          new Date(Number(id.split('-')[0])).toLocaleString('en-US', {
            timeZone: 'America/Los_Angeles',
            dateStyle: 'medium',
            timeStyle: 'short',
          }) + ' Pacific',
        );
        const received = label.textContent;
        const body = node('div');
        card.append(label, body);
        card.ontoggle = async () => {
          label.textContent = received;
          body.replaceChildren();
          if (!card.open) return;
          const pending = node('p', '', 'Loading message…');
          body.append(pending);
          try {
            const data = await call<Message>('message&id=' + encodeURIComponent(id));
            // A collapse, another open or leaving the inbox invalidates this response.
            if (!card.open || !pending.isConnected) return;
            pending.remove();
            const remove = action(
              'Delete message',
              async () => {
                if (!confirm('Delete this message permanently?')) return;
                await call('delete-message', { id });
                if (!card.isConnected) return;
                card.remove();
                if (!list.children.length) list.append(node('p', 'note', 'Your inbox is empty.'));
                say('Message deleted.');
              },
              'danger',
            );
            label.textContent = data.name + ' · ' + received;
            body.append(
              node('p', '', [data.email, data.phone].filter(Boolean).join(' · ')),
              node('p', 'message-text', data.message),
            );
            const controls = node('div', 'actions');
            controls.append(anchor('mailto:' + data.email, 'Reply by email', 'btn small'), remove);
            body.append(controls);
          } catch (error) {
            if (!pending.isConnected) return;
            pending.textContent = 'Close and reopen this message to try again.';
            report(error);
          }
        };
        list.append(card);
      }
    } catch (error) {
      if (!loading.isConnected) return;
      loading.textContent = 'Select Inbox to try again.';
      report(error);
    }
  };
  // Do not restore an old private screen from the browser's back/forward cache.
  window.addEventListener('pagehide', lockWorkspace);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) location.reload();
  });
  const logout = byId<HTMLButtonElement>('logout');
  logout.onclick = async () => {
    lockWorkspace();
    logout.disabled = true;
    say('Signing out…');
    try {
      if (provider) await provider.logout();
      else await call('logout', {});
      location.replace('/admin/');
    } catch {
      logout.disabled = false;
      say('We couldn’t confirm sign-out. Check your connection and select Sign out again.', true);
    }
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const password = field('password').value;
    if (mode !== 'login' && password !== field('verify').value) {
      say('The passwords don’t match.', true);
      return;
    }
    const button = byId<HTMLButtonElement>('login-button');
    button.disabled = true;
    try {
      if (provider) {
        if (mode === 'invite') await provider.acceptInvite(token, password);
        else if (mode === 'recovery') await provider.updateUser({ password });
        else await provider.login(field('email').value, password);
      } else {
        await call(mode, { password, current: field('current').value, code: field('code').value });
      }
      form.reset();
      await dashboard();
    } catch (error) {
      report(error);
    } finally {
      button.disabled = false;
    }
  };
  try {
    if (provider) {
      const result = await provider.handleAuthCallback();
      if (result?.type === 'invite' && result.token) {
        token = result.token;
        credentials('invite');
        return;
      }
      if (result?.type === 'recovery') {
        credentials('recovery');
        return;
      }
    }
    await dashboard();
  } catch (e) {
    report(e);
  }
}
