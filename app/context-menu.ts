import { app, clipboard, shell } from "electron";
import contextMenu from "electron-context-menu";

const strings = {
  tr: {
    cut: "Kes",
    copy: "Kopyala",
    paste: "Yapıştır",
    selectAll: "Tümünü Seç",
    copyImage: "Resmi Kopyala",
    saveImageAs: "Resmi Farklı Kaydet…",
    copyLink: "Bağlantıyı Kopyala",
    openLink: "Bağlantıyı Tarayıcıda Aç",
    inspect: "Öğeyi İncele",
    noGuesses: "Öneri bulunamadı",
  },
  en: {
    cut: "Cut",
    copy: "Copy",
    paste: "Paste",
    selectAll: "Select All",
    copyImage: "Copy Image",
    saveImageAs: "Save Image As…",
    copyLink: "Copy Link",
    openLink: "Open Link in Browser",
    inspect: "Inspect Element",
    noGuesses: "No Guesses Found",
  },
};

// Must run after the app is ready so the system locale is available.
export function registerContextMenu() {
  const t = app.getLocale().startsWith("tr") ? strings.tr : strings.en;

  contextMenu({
    labels: t,
    menu: (actions, params, _window, dictionarySuggestions) => {
      // Cards are links wrapping an image, so the link items are shown next to
      // the image items instead of relying on the built-in copyLink action,
      // which hides itself on images.
      const isWebLink = /^https?:\/\//i.test(params.linkURL);

      const items = [
        ...dictionarySuggestions.map((item) =>
          item.enabled === false ? { ...item, label: t.noGuesses } : item,
        ),
        actions.separator(),
        actions.cut({}),
        actions.copy({}),
        actions.paste({}),
        params.isEditable && actions.selectAll({}),
        actions.separator(),
        actions.copyImage({}),
        actions.saveImageAs({}),
        actions.separator(),
        isWebLink && {
          label: t.copyLink,
          click: () => clipboard.writeText(params.linkURL),
        },
        isWebLink && {
          label: t.openLink,
          click: () => shell.openExternal(params.linkURL),
        },
        actions.separator(),
        !app.isPackaged && actions.inspect(),
      ].filter((item) => !!item);
      return items;
    },
  });
}
