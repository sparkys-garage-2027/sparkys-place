import { node, anchor } from './events';
import { call, byId, input, report, say, show, action } from './staff-api';
import {
  type Series,
  type Details,
  changedDetails,
  handoutMismatch,
  expand,
  occurrence,
  seriesSummary,
  isCancelled,
} from '../lib/schedule';
import { fileType, saveSchema, type Editable, mediaTypes } from '../lib/model';
import { today, addDays, weekDay, dateLabel, timeLabel } from '../lib/dates';
import { venue } from '../data/site';

function row(title: string, line: string, ...options: HTMLElement[]) {
  const block = node('article', 'record'),
    text = node('div'),
    buttons = node('div', 'actions');
  text.append(node('h3', '', title), node('p', '', line));
  buttons.append(...options);
  block.append(text, buttons);
  return block;
}
function newEntry(): Editable {
  return {
    revision: null,
    record: {
      id: crypto.randomUUID(),
      title: '',
      startDate: today(),
      startTime: '',
      description: '',
      location: venue,
      days: [],
      published: true,
      changes: {},
    },
  };
}
function flyerLink(href: string, label: string) {
  const a = anchor(href, label);
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}
export function setupEditor() {
  const form = byId<HTMLFormElement>('editor');
  const field = (name: string) => input(form, name);
  const dayChecks = Array.from(form.querySelectorAll<HTMLInputElement>('[name="weekday"]'));
  const repeat = field('repeat'),
    from = byId<HTMLInputElement>('dates-from');
  const publish = byId<HTMLButtonElement>('publish');
  const backup = byId<HTMLButtonElement>('export-calendar');
  const alerts = byId('alert-status');
  let entries: Editable[] = [];
  let unreadable: string[] = [];
  let selected: Editable;
  let single: string | undefined;
  let attachment: File | undefined;
  let previewFile = '';
  let specific: Editable;
  let next = '';
  function cleanup() {
    if (previewFile) {
      URL.revokeObjectURL(previewFile);
      previewFile = '';
    }
  }
  function startEdit(entry: Editable, day?: string) {
    cleanup();
    selected = entry;
    single = day;
    const s = entry.record,
      current = day ? occurrence(s, day) : s;
    form.reset();
    for (const name of ['title', 'location', 'description', 'startTime', 'endTime'] as const)
      field(name).value = current[name] || '';
    field('startDate').value = day || s.startDate;
    field('startDate').disabled = !!day;
    field('until').value = s.until || '';
    dayChecks.forEach((c) => (c.checked = s.days.includes(Number(c.value))));
    field('tentative').checked = !!s.tentative;
    byId('tentative-control').hidden = !!day;
    repeat.checked = !!s.days.length;
    byId('repeat-controls').hidden = !!day;
    byId('start-date').hidden = !!day;
    byId('recurrence').hidden = !repeat.checked;
    field('until').disabled = !!day || !repeat.checked;
    byId('editor-title').textContent = day
      ? 'Edit ' + dateLabel(day)
      : s.title
        ? s.days.length
          ? 'Edit entire series'
          : 'Edit event'
        : 'New meeting or event';
    byId('edit-scope').textContent = day
      ? 'Only this date will change. Leave the flyer blank to keep the current one.'
      : 'Use Riverside local time. A weekly meeting uses one flyer for all regular dates.';
    byId('current-file').replaceChildren();
    if (current.flyer) byId('current-file').append(flyerLink(current.flyer, 'View current flyer'));
    byId('remove-file').hidden = !current.flyer || !!day;
    show('editor');
    field('title').focus({ preventScroll: true });
  }
  function dates(entry: Editable) {
    specific = entry;
    const s = entry.record;
    byId('dates-title').textContent = s.title;
    from.value = s.until && s.until < today() ? s.startDate : today() > s.startDate ? today() : s.startDate;
    show('dates');
    renderDates();
  }
  function renderDates() {
    const entry = specific,
      s = entry.record;
    if (!from.value || !from.validity.valid) return;
    const list = byId('dates-list');
    const start = from.value > s.startDate ? from.value : s.startDate;
    const events = expand([{ ...s, published: true }], start, addDays(start, 85), true).slice(0, 11);
    next = events[10]?.date || '';
    byId('more-dates').hidden = !next;
    list.replaceChildren();
    if (!events.length)
      list.append(node('p', 'note', 'No meetings after this date. Choose an earlier date.'));
    for (const event of events.slice(0, 10)) {
      const change = s.changes[event.date];
      const controls = [];
      const review = (cancel: boolean) => {
        const record = structuredClone(s);
        if (cancel) record.changes[event.date] = { cancelled: true };
        else delete record.changes[event.date];
        const details = cancel ? 'Cancel this date' : 'Restore regular details';
        selected = entry;
        single = event.date;
        attachment = undefined;
        confirmSave(record, details, () => dates(entry));
      };
      if (!isCancelled(change))
        controls.push(
          action('Edit date', () => startEdit(entry, event.date)),
          action('Cancel date', () => review(true), 'danger'),
        );
      if (change) controls.push(action('Restore date', () => review(false)));
      list.append(
        row(
          dateLabel(event.date),
          event.cancelled
            ? 'Canceled'
            : timeLabel(event.startTime, event.endTime) + (change ? ' · Changed' : ''),
          ...controls,
        ),
      );
    }
  }
  function draw() {
    cleanup();
    form.reset();
    show('records');
    const list = byId('record-list');
    list.replaceChildren();
    backup.disabled = unreadable.length > 0;
    if (unreadable.length) {
      // Keep the private filenames inside the list that is cleared on session expiry.
      const warning = node('div', 'note');
      warning.setAttribute('role', 'alert');
      const files = node('ul');
      for (const key of unreadable) files.append(node('li', '', key));
      warning.append(
        node('strong', '', 'Some calendar files need repair.'),
        node('p', '', 'The calendar skipped these files. The originals are unchanged. Backups are paused.'),
        files,
        node(
          'p',
          '',
          'Ask the site manager to recover these files from the last good backup. Then select Calendar to check again.',
        ),
      );
      list.append(warning);
    }
    for (const entry of entries) {
      const s = entry.record;
      const description = [
        s.published ? (s.tentative ? 'Published · Tentative' : 'Published') : 'Hidden',
        seriesSummary(s),
        timeLabel(s.startTime, s.endTime),
        s.days.length
          ? s.until
            ? 'Through ' + dateLabel(s.until, { year: 'numeric', month: 'short', day: 'numeric' })
            : 'From ' + dateLabel(s.startDate, { year: 'numeric', month: 'short', day: 'numeric' })
          : dateLabel(s.startDate),
      ].join(' · ');
      const controls = [action(s.days.length ? 'Edit series' : 'Edit event', () => startEdit(entry))];
      if (s.days.length) controls.push(action('Manage dates', () => dates(entry)));
      controls.push(
        action(
          s.published ? 'Unpublish' : 'Publish',
          () => {
            selected = entry;
            single = undefined;
            attachment = undefined;
            confirmSave(
              { ...s, published: !s.published },
              s.published ? 'Unpublish meeting' : 'Publish meeting',
              draw,
            );
          },
          s.published ? 'danger' : 'btn small',
        ),
      );
      const card = row(s.title, description, ...controls);
      const where = node('p', 'record-location', s.location);
      if (s.flyer && handoutMismatch(s)) {
        where.append(node('span', 'flyer-notice', 'Check flyer · hidden on dates it no longer matches'));
      } else if (s.flyer) {
        const flyer = flyerLink(s.flyer, 'View flyer');
        flyer.setAttribute('aria-label', 'View flyer for ' + s.title + ' (opens in new tab)');
        where.append(flyer);
      }
      card.firstElementChild!.append(where);
      list.append(card);
    }
  }
  async function loadEditor() {
    const response = await call<{ entries: Editable[]; unreadable?: string[]; noticeConfigured: boolean }>(
      'editor',
    );
    unreadable = response.unreadable ?? [];
    entries = response.entries;
    if (document.body.dataset.host === 'vercel') {
      alerts.dataset.ready = 'true';
      alerts.textContent = response.noticeConfigured
        ? 'Email alerts are configured. Check the inbox here even if an alert doesn’t arrive.'
        : 'Email alerts are off. Check Inbox for messages. They expire after 30 days.';
    }
  }
  backup.onclick = async () => {
    backup.disabled = true;
    try {
      const { series } = await call<{ series: Series[] }>('backup');
      const snapshot = {
        format: 'sparkys-place-calendar-v1',
        savedAt: new Date().toISOString(),
        series,
      };
      const href = URL.createObjectURL(
        new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' }),
      );
      const download = anchor(href, 'Download calendar data');
      download.download = 'sparkys-calendar-' + today() + '.json';
      download.click();
      setTimeout(() => URL.revokeObjectURL(href), 10000);
      say('Download started. Keep this calendar data file private.');
    } catch (error) {
      report(error);
    } finally {
      backup.disabled = unreadable.length > 0;
    }
  };
  async function reload() {
    try {
      await loadEditor();
      draw();
    } catch (error) {
      report(error);
    }
  }
  function confirmSave(record: Series, label: string, back: () => void) {
    const summary = byId('summary');
    show('review');
    const event = single ? occurrence(record, single) : record;
    byId('review-title').textContent = label;
    summary.replaceChildren(node('h3', '', event.title));
    summary.append(
      node(
        'p',
        '',
        single
          ? dateLabel(single)
          : seriesSummary(record) +
              ' · ' +
              dateLabel(record.startDate) +
              (record.until ? ' through ' + dateLabel(record.until) : ''),
      ),
      node('p', '', timeLabel(event.startTime, event.endTime) + ' Pacific'),
      node(
        'p',
        '',
        record.tentative ? 'Tentative · Visitors will be asked to call to confirm.' : 'Confirmed',
      ),
      node('p', '', event.location),
      node('p', '', event.description),
    );
    if (attachment) {
      cleanup();
      previewFile = URL.createObjectURL(attachment);
      summary.append(flyerLink(previewFile, 'Preview flyer · ' + attachment.name));
    } else if (record.published && handoutMismatch(record, single)) {
      summary.append(
        node(
          'p',
          'note',
          'The printed flyer no longer matches. Visitors won’t see it on affected dates. Go back and upload an updated flyer if you want to show one.',
        ),
      );
    } else if (event.flyer) summary.append(flyerLink(event.flyer, 'Current flyer'));
    if (!single && record.days.length) {
      const start = record.startDate > today() ? record.startDate : today();
      const samples = expand([{ ...record, published: true }], start, addDays(start, 90)).slice(0, 5);
      const list = node('ul');
      summary.append(node('p', '', samples.length ? 'Next dates' : 'No upcoming dates in the next 90 days.'));
      samples.forEach((e) =>
        list.append(node('li', '', dateLabel(e.date) + ' · ' + timeLabel(e.startTime, e.endTime))),
      );
      summary.append(list);
    }
    if (!record.published)
      summary.append(node('p', 'note', 'This event and its dates will be hidden from the public calendar.'));
    else if (single) summary.append(node('p', 'note', 'This change only affects ' + dateLabel(single) + '.'));
    byId<HTMLButtonElement>('return-editor').onclick = back;
    publish.textContent = label;
    const approval = byId<HTMLInputElement>('approve-flyer');
    byId('approval-label').hidden = !attachment;
    approval.checked = false;
    approval.disabled = !attachment;
    const updatePermission = () => {
      publish.disabled = !!attachment && !approval.checked;
    };
    approval.onchange = updatePermission;
    updatePermission();
    publish.onclick = async () => {
      if (attachment && !approval.checked) return;
      const nav = byId('staff-nav');
      nav.inert = true;
      let confirmed = false;
      approval.disabled = true;
      publish.disabled = true;
      byId<HTMLButtonElement>('return-editor').disabled = true;
      try {
        const saved = structuredClone(record);
        if (attachment) {
          const result = await call<{ path: string }>('upload', attachment);
          if (single)
            saved.changes[single] = { ...(saved.changes[single] as Partial<Details>), flyer: result.path };
          else saved.flyer = result.path;
        }
        await call('save', { record: saved, revision: selected.revision });
        confirmed = true;
        await loadEditor();
        draw();
        say('Saved. The public calendar can take up to a minute to refresh.');
      } catch (error) {
        if (confirmed && !byId('review').hidden) {
          // Never invite another write after a successful save and a failed read.
          cleanup();
          show('refresh');
          say('Saved, but we couldn’t refresh the list. Select Calendar to load your changes.', true);
        } else report(error);
      } finally {
        nav.inert = false;
        approval.disabled = !attachment;
        if (!confirmed) updatePermission();
        byId<HTMLButtonElement>('return-editor').disabled = false;
      }
    };
  }
  repeat.onchange = () => {
    byId('recurrence').hidden = !repeat.checked;
    field('until').disabled = !repeat.checked;
    if (repeat.checked && !dayChecks.some((c) => c.checked)) {
      const checkbox = dayChecks[weekDay(field('startDate').value || today())];
      if (checkbox) checkbox.checked = true;
    }
  };
  field('upload').onchange = () => {
    if (field('upload').files?.length) field('remove').checked = false;
  };
  field('remove').onchange = () => {
    if (field('remove').checked) field('upload').value = '';
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const record = structuredClone(selected.record);
    const details: Details = {
      title: field('title').value.trim(),
      description: field('description').value.trim(),
      location: field('location').value.trim(),
      startTime: field('startTime').value,
      endTime: field('endTime').value || undefined,
    };
    if (single) {
      const previous = record.changes[single];
      if (previous && !isCancelled(previous) && previous.flyer) details.flyer = previous.flyer;
      const change = changedDetails(record, details);
      if (Object.keys(change).length) record.changes[single] = change;
      else delete record.changes[single];
    } else {
      record.tentative = field('tentative').checked;
      record.startDate = field('startDate').value;
      record.days = repeat.checked ? dayChecks.filter((c) => c.checked).map((c) => Number(c.value)) : [];
      record.until = (repeat.checked && field('until').value) || undefined;
      if (repeat.checked && !record.days.length) {
        say('Select at least one weekday.', true);
        return;
      }
      Object.assign(record, details);
      if (field('remove').checked) delete record.flyer;
    }
    const value = saveSchema.safeParse({ record, revision: selected.revision });
    if (!value.success) {
      say(value.error.issues[0]?.message || 'Check meeting details.', true);
      return;
    }
    attachment = field('upload').files?.[0];
    if (attachment) {
      if (attachment.size > 4194304) {
        say('The flyer must be 4 MB or smaller.', true);
        return;
      }
      const detected = fileType(new Uint8Array(await attachment.arrayBuffer()));
      if (!detected || mediaTypes[detected] !== attachment.type) {
        say('Select a valid PDF, JPG, PNG or WebP flyer.', true);
        return;
      }
    }
    confirmSave(
      value.data.record,
      !record.published
        ? 'Save hidden event'
        : single
          ? 'Save this date'
          : record.days.length
            ? 'Publish series'
            : 'Publish event',
      () => show('editor'),
    );
  };
  from.onchange = renderDates;
  byId('more-dates').onclick = () => {
    from.value = next;
    renderDates();
    from.focus();
  };
  byId('new-record').onclick = () => startEdit(newEntry());
  document.querySelectorAll<HTMLButtonElement>('.staff-back').forEach((b) => (b.onclick = draw));
  byId('show-schedule').onclick = () => void reload();
  return reload;
}
