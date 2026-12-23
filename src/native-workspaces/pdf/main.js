import { getScope as __getScope } from "../runtime.js";
const { document, window } = __getScope("pdf");
const history = window.history;
import './style.css';

import './shell/shell.css';

import './glass-icons.css';

import {
  el,
  icon,
  appIcon,
  button,
  iconButton,
  modal,
  waitForAppDialogsToClose,
  confirmAction,
  promptText,
  toast,
  download,
  applyTheme,
  themeValue,
  syncThemeColor,
  formatBytes,
} from './lib/ui.js';

import { waitFor } from './lib/abort.js';

import {
  PdfSession,
  safeName,
  preparePdfForEditing,
  blankPdf,
  samplePdf,
  MAX_FILE_SIZE,
} from './core/document.js';

export async function mountWorkspace(){

const root = document.querySelector('#app');

/** The library's URL. Opening the app lands in the editor instead. */
const LIBRARY_HASH = '#library';

let editor = null,
  loading = false,
  openGeneration = 0,

  openController = null,
  homeGeneration = 0;

const run =
  (fn) =>
  async (...args) => {
    try {
      await fn(...args);
    } catch (e) {

      toast(e?.message || e?.error?.message || 'Something went wrong. Please try again.', {
        error: true,
      });
    }
  };

function settings() {

  const select = el(
    'select',
    { id: 'theme-select', class: 'input', onchange: (e) => applyTheme(e.target.value) },
    ...['system', 'light', 'dark'].map((t) =>
      el(
        'option',
        { value: t, selected: themeValue() === t },
        `${t[0].toUpperCase()}${t.slice(1)}`,
      ),
    ),
  );
  const body = el(
    'div',
    { class: 'stack' },
    el('label', { for: 'theme-select' }, 'Appearance'),
    select,

    button('Keyboard shortcuts', 'Keyboard', () => {
      dialog.close();
      shortcuts();
    }),
    button('About PDF Editor', 'Info', () => {
      dialog.close();
      about();
    }),

  );

  const dialog = modal('Settings', body);
  dialog.classList.add('app-dialog');

}

function shortcuts() {
  const dialog = modal(
    'Keyboard shortcuts',
    el(
      'div',
      { class: 'shortcut-list' },
      ...[
        ['Open a PDF', 'Ctrl / ⌘ O'],
        ['Download', 'Ctrl / ⌘ S'],
        [
          'Download',
          'Ctrl / ⌘ Shift S',
        ],
        ['Undo', 'Ctrl / ⌘ Z'],
        ['Redo', 'Ctrl / ⌘ Shift Z or Ctrl Y'],
        ['Find in PDF', 'Ctrl / ⌘ F'],
        ['Find next / previous', 'Ctrl / ⌘ G, with Shift; F3'],
        ['Print', 'Ctrl / ⌘ P'],
        ['Zoom in / out', 'Ctrl / ⌘ + / −'],
        ['Fit page', 'Ctrl / ⌘ 0'],
        ['Actual size', 'Ctrl / ⌘ 1'],
        ['Fit width', 'Ctrl / ⌘ 2'],
        ['Previous / next page', 'Alt ← / →'],
        ['First / last page', 'Home / End'],
        ['Go to page', 'Ctrl / ⌘ Alt G'],
        ['Rotate the page clockwise', 'Ctrl / ⌘ Shift R'],
        ['Delete the page', 'Ctrl / ⌘ Shift D'],
        ['Document properties', 'Ctrl / ⌘ D'],
        ['Full screen', 'Ctrl / ⌘ L'],
        ['Show or hide the side panel', 'F4'],
        ['Show or hide the tools pane', 'Shift F4'],
        ['Select tool / Hand tool', 'V / H'],
        ['Move the pages while held', 'Space'],
      ].map(([label, key]) => el('div', {}, el('span', {}, label), el('kbd', {}, key))),
    ),
  );
  dialog.classList.add('app-dialog');
  // The list is taller than most windows and holds nothing to focus, which left the keyboard
  // on the Close button with no way to scroll it. The list itself takes the focus instead, so
  // the arrow keys, Page Down, and End move through it.
  const body = dialog.querySelector('.dialog-body');
  body.tabIndex = 0;
  body.setAttribute('role', 'region');
  body.setAttribute('aria-labelledby', dialog.getAttribute('aria-labelledby'));
  body.focus();
}

function about() {
  modal(
    'About PDF Editor',
    el(
      'div',
      { class: 'stack' },
      appIcon(64),
      el(
        'p',
        {},
        'A focused workspace for reading, annotating, filling forms, and organizing PDFs.',
      ),
      el(
        'p',
        {},
        'PDF.js renders your pages. pdf-lib writes changes. Processing happens on your device.',
      ),
      el(
        'p',
        { class: 'muted' },
        'Use Text to click and edit supported existing text, or add text in an empty area. Compatible paragraphs reflow within their column. Marks and images become part of the page. Deleting text is not redaction: use Redact a PDF to remove content for good. Scan & OCR recognizes English text on the device. Password-protected PDFs open with their password and are encrypted again when saved; certificate-secured files are unsupported. Editing a signed PDF invalidates its signatures; sign last.',
      ),
      el(
        'a',
        { href: './THIRD_PARTY_NOTICES.txt', target: '_blank', rel: 'noopener' },
        'Open-source licenses',
      ),
    ),
  ).classList.add('app-dialog');
}

async function canLeave(signal) {
  if (signal?.aborted) return false;
  if (!editor?.dirty) return true;

  const leavingEditor = editor;
  const generation = openGeneration;
  const isCurrent = () =>
    !signal?.aborted && editor === leavingEditor && generation === openGeneration;

  const choice = await new Promise((resolve) => {
    const dialog = modal(
      'Save before leaving?',
      el(
        'p',
        {},
        'Keep editing to download a copy, or leave and discard your changes.',
      ),
      [
        button('Keep editing', null, () => dialog.close()),
        button(
          'Leave without saving',
          null,
          () => {
            resolve('leave');
            dialog.close();
          },
          'btn danger',
        ),

      ],
      { signal },
    );
    dialog.classList.add('leave-save-dialog');
    dialog.addEventListener('close', () => resolve('stay'), { once: true });
  });
  if (!isCurrent()) return false;
  return choice === 'leave';

}

const PICTURE_TYPES = 'image/png,image/jpeg';

const isPdfFile = (file) => file.type === 'application/pdf' || /\.pdf$/i.test(file.name);

const isPictureFile = (file) =>
  PICTURE_TYPES.split(',').includes(file.type) || /\.(png|jpe?g)$/i.test(file.name);

function pickFiles(accept) {
  const input = el('input', { type: 'file', accept, multiple: true });
  input.onchange = run(async () => {
    if (input.files.length) await openFiles([...input.files]);
  });
  input.click();
}

const pickDevice = () => pickFiles(`.pdf,application/pdf,${PICTURE_TYPES}`);

const pickPictures = () => pickFiles(PICTURE_TYPES);

/**
 * Only one PDF is open at a time. When several files arrive together and one of them is a PDF,
 * it opens and the reader learns what became of the others, and where they can be combined.
 */
function oneOfSeveral(opened, name, count) {
  if (opened && count > 1)
    toast(
      `Opened ${name}. One PDF opens at a time; to put several files into one PDF, use Combine files in Tools.`,
    );
}

/** A PDF opens as it is; pictures become the pages of a new PDF, one each, in the given order. */
async function openFiles(files) {
  const pdf = files.find(isPdfFile);
  if (pdf) return oneOfSeveral(await openDevice(pdf), pdf.name, files.length);
  const pictures = files.filter(isPictureFile);
  if (!pictures.length) throw new Error('Choose a PDF, or PNG and JPEG pictures.');
  const name = pictures[0].name.replace(/\.[^.]+$/, '') || 'Pictures';
  // The new PDF exists nowhere else yet, as a combined one does, so it starts out unsaved.
  await openDocument(
    async (signal) => {
      const [{ imagesToPdf, defaultPaper }, { normalizeImageFiles }] = await Promise.all([
        import('./core/image-pages.js'),
        import('./image-codec.js'),
      ]);
      signal.throwIfAborted();
      const images = await normalizeImageFiles(pictures, { lazy: true, signal });
      // An obsolete batch must not decode and embed pictures after its file reads finish.
      signal.throwIfAborted();
      return imagesToPdf(images, { paper: defaultPaper(), signal });
    },
    `${name}.pdf`,
    { unsaved: true },
  );
}

/** A new PDF is a sheet of the paper the region prints on, as pictures turned into pages are. */
async function newBlankPdf() {
  const { PAPER_SIZES, defaultPaper } = await import('./core/image-pages.js');
  return blankPdf(PAPER_SIZES[defaultPaper()]);
}

async function openDevice(file) {
  if (file.size > MAX_FILE_SIZE) throw new Error('Choose a PDF smaller than 100 MB.');
  return openDocument(async () => new Uint8Array(await file.arrayBuffer()), file.name);
}

async function openDocument(
  readBytes,
  name,

  { signal: sourceSignal, unsaved = false } = {},
) {
  if (sourceSignal?.aborted) return;

  // The newest request wins: a file launched from the desktop replaces the landing document
  // even while that one is still opening. Reserve its turn before reading or converting the
  // source, so an older slow read (or its failure) cannot replace the latest choice.
  loading = true;
  const token = ++openGeneration;
  openController?.abort();
  const controller = (openController = new AbortController());

  const abortSource = () => {
    controller.abort(sourceSignal.reason);
    if (token === openGeneration) {
      openGeneration++;
      loading = false;
    }
  };
  sourceSignal?.addEventListener('abort', abortSource, { once: true });
  let nextEditor;
  try {
    let bytes = await readBytes(controller.signal);
    if (token !== openGeneration) return;
    let protection = null,
      encryptedOriginal = null;
    try {
      bytes = await preparePdfForEditing(bytes);
    } catch (error) {
      if (token !== openGeneration) return;
      if (error.code !== 'encrypted') throw error;
      // A protected file opens once its password is known; the working copy is then plain.
      const { promptUnlock } = await import('./unlock-dialog.js');
      if (token !== openGeneration) return;
      const unlocked = await promptUnlock(bytes, safeName(name), {
        signal: controller.signal,
        beforeOpen: () => waitForAppDialogsToClose({ signal: controller.signal }),
      });
      if (token !== openGeneration) return;
      if (!unlocked) {
        // A library already on screen keeps its search, sort, and the file chosen in it.
        if (!editor && !root.querySelector('.home')) showHome();
        return;
      }
      // Certificate signatures cover the encrypted file, so it is kept to validate them.
      encryptedOriginal = bytes;
      bytes = unlocked.bytes;
      protection = unlocked.protection;
      bytes = await preparePdfForEditing(bytes);
    }
    if (
      token !== openGeneration ||
      !(await waitForAppDialogsToClose({ signal: controller.signal }))
    )
      return;
    if (token !== openGeneration || !(await canLeave(controller.signal))) return;
    const { createEditor } = await import('./editor.js');
    if (token !== openGeneration) return;
    const hadFocus = viewHasFocus();
    editor?.destroy();
    homeGeneration++;
    const session = new PdfSession(bytes);
    // A PDF made here (combined files or pictures) exists nowhere else until it is saved or
    // downloaded.
    if (unsaved) session.markSaved(-1);
    nextEditor = createEditor({
      root,
      session,
      name: safeName(name),

      blank: readBytes === newBlankPdf,
      protection,
      encryptedOriginal,
      settings,
      shortcuts,
      getUser: () => null,

      goHome: run(async () => {
        if (await canLeave()) showHome();
      }),
      onOpen: pickDevice,

      onNew: run(() => openDocument(newBlankPdf, 'Untitled.pdf')),
      onOpenBytes: run((bytes, name) =>
        openDocument(async () => bytes, name, { unsaved: true }),
      ),
    });
    editor = nextEditor;
    if (hadFocus) refocusView('.workspace');
    if (location.hash === LIBRARY_HASH)
      history.replaceState(null, '', location.pathname + location.search);
    await nextEditor.ready;
    // Whether this PDF is the one now open (a newer choice may have replaced it meanwhile).
    return token === openGeneration && editor === nextEditor;
  } catch (error) {
    if (token !== openGeneration) return;
    if (nextEditor && editor === nextEditor) showHome();
    throw error;
  } finally {
    sourceSignal?.removeEventListener('abort', abortSource);
    if (token === openGeneration) loading = false;
    if (openController === controller) openController = null;
    controller.abort();
  }
}

/** Whether the focus is on a control in the current view, which replacing the view removes. */
const viewHasFocus = () =>
  document.activeElement !== document.body && root.contains(document.activeElement);

/**
 * A view that replaced the one holding the focus takes it, so the keyboard carries on in the
 * new view instead of starting again from the top of the document. A focus that has already
 * moved elsewhere is left alone, and so is a view that opens with the app.
 */
function refocusView(selector) {
  if (document.activeElement === document.body || !document.activeElement?.isConnected)
    root.querySelector(selector)?.focus({ preventScroll: true });
}

/** The app's name, and the library view's own heading. */
function brand() {
  return el('h1', { class: 'brand' }, appIcon(), el('span', {}, 'PDF Editor'));
}

function showHome() {

  openGeneration++;
  openController?.abort();
  openController = null;
  loading = false;
  const hadFocus = viewHasFocus();
  editor?.destroy();
  editor = null;
  document.title = 'PDF Editor';

  if (location.hash !== LIBRARY_HASH) history.replaceState(null, '', LIBRARY_HASH);

  root.replaceChildren(el('main', { id: 'main', class: 'home-main stack', tabindex: '-1' },
    brand(),
    button('Create PDF from pictures', 'Image', pickPictures),
    button('Open a PDF', 'FolderOpen', pickDevice, 'btn primary'),
    button('New blank PDF', 'FilePlus2', run(() => openDocument(newBlankPdf, 'Untitled.pdf'))),
    button('Settings', 'Settings2', settings),
  ));
  if (hadFocus) refocusView('#main');

}

window.addEventListener('beforeunload', (e) => {
  if (editor?.dirty) {
    e.preventDefault();
    e.returnValue = '';
  }
});

window.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return;
  // Also by the key's place, for layouts whose letters are not Latin (Ctrl+O arrives as "щ").
  const o =
    e.key.toLowerCase() === 'o' || (e.code === 'KeyO' && !e.altKey && !/[\x00-\x7f]/.test(e.key));
  if ((e.ctrlKey || e.metaKey) && o) {
    e.preventDefault();

    pickDevice();
  }
});

let dragDepth = 0;

/**
 * A modal dialog owns the screen and the keyboard, as the Open shortcut above already respects.
 * A file dropped while one is open used to replace the document behind it, leaving the dialog
 * over a document it no longer belonged to, where its own button quietly did nothing.
 */
const dialogOpen = () => !!document.querySelector('dialog[open]');

window.addEventListener('dragenter', (e) => {
  if (!dialogOpen() && [...(e.dataTransfer?.types || [])].includes('Files')) {
    e.preventDefault();
    dragDepth++;
    document.body.classList.add('dropping');
  }
});

window.addEventListener('dragover', (e) => {
  if ([...(e.dataTransfer?.types || [])].includes('Files')) e.preventDefault();
});

window.addEventListener('dragleave', () => {
  if (--dragDepth <= 0) {
    dragDepth = 0;
    document.body.classList.remove('dropping');
  }
});

window.addEventListener('drop', (e) => {
  const files = [...(e.dataTransfer?.files || [])];
  // Only file drops belong to the app. Text dragged into a field keeps its native insertion,
  // which cancelling the event here would silently discard.
  if (!files.length && !document.body.classList.contains('dropping')) return;
  // The drop is always cancelled, even when it is ignored: the browser would otherwise leave
  // the app and show the file itself.
  e.preventDefault();
  dragDepth = 0;
  document.body.classList.remove('dropping');
  if (!files.length) return;
  // The message lands in the open dialog, which is where the reader is looking.
  if (dialogOpen()) return toast('Close this dialog to open a dropped file.', { error: true });
  run(() => openFiles(files))();
});

window.addEventListener('hashchange', () => {
  if (location.hash !== LIBRARY_HASH || !editor) return;
  run(async () => {
    const generation = openGeneration;
    if (await canLeave()) showHome();
    else if (generation === openGeneration)
      history.replaceState(null, '', location.pathname + location.search);
  })();
});

// The skip link moves the focus, not the address: following #main left the library's own
// #library behind, so reloading opened a blank PDF instead, and Back first returned to #main.
document.querySelector('.skip-link')?.addEventListener('click', (e) => {
  const target = document.getElementById('main');
  if (!target) return;
  e.preventDefault();
  target.focus();
});

syncThemeColor();

window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', syncThemeColor);

async function start() {
  if (location.hash === LIBRARY_HASH) {
    showHome();
    return;
  }
  try {
    await openDocument(newBlankPdf, 'Untitled.pdf');
  } catch (e) {
    if (!editor && !loading) showHome();
    toast(e.message || 'Something went wrong. Please try again.', { error: true });
  }
}

start();

}
