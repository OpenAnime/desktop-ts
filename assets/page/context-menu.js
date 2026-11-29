// App-style context menu injected into openani.me by the desktop shell.
// Runs in the page's main world so it can reuse the site's design tokens,
// toasts and router. Pages that already render their own menu (e.g. the
// library) call preventDefault on "contextmenu" and are left alone.
(() => {
  if (window.__openAnimeContextMenu) return;
  window.__openAnimeContextMenu = true;

  const native = window.NativeApp;
  if (!native) return;

  const API = "https://api.openani.me";
  const PLAYLIST_TTL_MS = 30_000;
  const EDGE_MARGIN = 8;

  const ICONS = {
    open:
      "M6.25 4.5A1.75 1.75 0 0 0 4.5 6.25v11.5c0 .966.783 1.75 1.75 1.75h11.5a1.75 1.75 0 0 0 1.75-1.75v-4a.75.75 0 0 1 1.5 0v4A3.25 3.25 0 0 1 17.75 21H6.25A3.25 3.25 0 0 1 3 17.75V6.25A3.25 3.25 0 0 1 6.25 3h4a.75.75 0 0 1 0 1.5zM13 3.75a.75.75 0 0 1 .75-.75h6.5a.75.75 0 0 1 .75.75v6.5a.75.75 0 0 1-1.5 0V5.56l-5.22 5.22a.75.75 0 0 1-1.06-1.06l5.22-5.22h-4.69a.75.75 0 0 1-.75-.75",
    heart:
      "m12.82 5.58l-.82.822l-.824-.824a5.375 5.375 0 1 0-7.601 7.602l7.895 7.895a.75.75 0 0 0 1.06 0l7.902-7.897a5.376 5.376 0 0 0-.001-7.599a5.38 5.38 0 0 0-7.611 0m6.548 6.54L12 19.485L4.635 12.12a3.875 3.875 0 1 1 5.48-5.48l1.358 1.357a.75.75 0 0 0 1.073-.012L13.88 6.64a3.88 3.88 0 0 1 5.487 5.48",
    heartFilled:
      "m12.82 5.58l-.82.822l-.824-.824a5.375 5.375 0 1 0-7.601 7.602l7.895 7.895a.75.75 0 0 0 1.06 0l7.902-7.897a5.376 5.376 0 0 0-.001-7.599a5.38 5.38 0 0 0-7.611 0",
    clock:
      "M3.5 12a8.5 8.5 0 1 1 17 0a8.5 8.5 0 0 1-17 0M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10s10-4.477 10-10S17.523 2 12 2m-.007 4.648a.75.75 0 0 0-1.493.102v6l.007.102a.75.75 0 0 0 .743.648h4l.102-.007A.75.75 0 0 0 15.25 12H12V6.75z",
    clockFilled:
      "M15.25 13.5h-4a.75.75 0 0 1-.75-.75v-6a.75.75 0 0 1 1.5 0V12h3.25a.75.75 0 0 1 0 1.5M12 2C6.478 2 2 6.478 2 12s4.478 10 10 10s10-4.478 10-10S17.522 2 12 2",
    add:
      "M12 3.25a.75.75 0 0 1 .75.75v7.25H20a.75.75 0 0 1 0 1.5h-7.25V20a.75.75 0 0 1-1.5 0v-7.25H4a.75.75 0 0 1 0-1.5h7.25V4a.75.75 0 0 1 .75-.75",
    check:
      "M4.53 12.97a.75.75 0 0 0-1.06 1.06l4.5 4.5a.75.75 0 0 0 1.06 0l11-11a.75.75 0 0 0-1.06-1.06L8.5 16.94z",
    link:
      "M9.25 7a.75.75 0 0 1 .11 1.492l-.11.008H7a3.5 3.5 0 0 0-.206 6.994L7 15.5h2.25a.75.75 0 0 1 .11 1.492L9.25 17H7a5 5 0 0 1-.25-9.994L7 7zM17 7a5 5 0 0 1 .25 9.994L17 17h-2.25a.75.75 0 0 1-.11-1.492l.11-.008H17a3.5 3.5 0 0 0 .206-6.994L17 8.5h-2.25a.75.75 0 0 1-.11-1.492L14.75 7zM7 11.25h10a.75.75 0 0 1 .102 1.493L17 12.75H7a.75.75 0 0 1-.102-1.493zh10z",
    copy:
      "M8.5 8.5H5.25a1.75 1.75 0 0 0-1.75 1.75v8.5c0 .966.784 1.75 1.75 1.75h6A1.75 1.75 0 0 0 13 18.75V18h1.5v.75A3.25 3.25 0 0 1 11.25 22h-6A3.25 3.25 0 0 1 2 18.75v-8.5A3.25 3.25 0 0 1 5.25 7H8.5zM18.75 2A3.25 3.25 0 0 1 22 5.25v8.5A3.25 3.25 0 0 1 18.75 17h-6a3.25 3.25 0 0 1-3.25-3.25v-8.5A3.25 3.25 0 0 1 12.75 2zm-6 1.5A1.75 1.75 0 0 0 11 5.25v8.5c0 .966.784 1.75 1.75 1.75h6a1.75 1.75 0 0 0 1.75-1.75v-8.5a1.75 1.75 0 0 0-1.75-1.75z",
    cut:
      "M12.14 9.342L7.37 2.329a.75.75 0 1 0-1.24.844l5.13 7.545l-2.395 3.743a4 4 0 1 0 1.178.943l2.135-3.337l2.065 3.036a4 4 0 1 0 1.261-.813l-2.447-3.597l.002-.002zM4.5 18a2.5 2.5 0 1 1 5 0a2.5 2.5 0 0 1-5 0m10 0a2.5 2.5 0 1 1 5 0a2.5 2.5 0 0 1-5 0m-.562-8.684l3.943-6.162a.75.75 0 1 0-1.263-.808L13.02 7.968z",
    paste:
      "M12.753 2c1.158 0 2.111.875 2.234 2h1.763a2.25 2.25 0 0 1 2.245 2.096L19 6.25a.75.75 0 0 1-.647.742L18.249 7a.75.75 0 0 1-.742-.647L17.5 6.25a.75.75 0 0 0-.648-.743L16.75 5.5h-2.132a2.24 2.24 0 0 1-1.865.993H9.247a2.24 2.24 0 0 1-1.865-.992L5.25 5.5a.75.75 0 0 0-.743.648L4.5 6.25v13.505c0 .38.282.693.648.743l.102.007h3a.75.75 0 0 1 .743.647l.007.102a.75.75 0 0 1-.75.75h-3a2.25 2.25 0 0 1-2.245-2.095L3 19.755V6.25a2.25 2.25 0 0 1 2.096-2.245L5.25 4h1.763a2.247 2.247 0 0 1 2.234-2zm5.997 6a2.25 2.25 0 0 1 2.245 2.096l.005.154v9.5a2.25 2.25 0 0 1-2.096 2.245L18.75 22h-6.5a2.25 2.25 0 0 1-2.245-2.096L10 19.75v-9.5a2.25 2.25 0 0 1 2.096-2.245L12.25 8zm0 1.5h-6.5a.75.75 0 0 0-.743.648l-.007.102v9.5c0 .38.282.694.648.743l.102.007h6.5a.75.75 0 0 0 .743-.648l.007-.102v-9.5a.75.75 0 0 0-.648-.743zm-5.997-6H9.247a.747.747 0 0 0 0 1.493h3.506a.747.747 0 1 0 0-1.493",
    selectAll:
      "M15.28 9.03a.75.75 0 0 0-1.06-1.06L10 12.19l-1.97-1.97a.75.75 0 1 0-1.06 1.06l2.5 2.5a.75.75 0 0 0 1.06 0zM3 6.25A3.25 3.25 0 0 1 6.25 3h9.5A3.25 3.25 0 0 1 19 6.25v9.5A3.25 3.25 0 0 1 15.75 19h-9.5A3.25 3.25 0 0 1 3 15.75zM6.25 4.5A1.75 1.75 0 0 0 4.5 6.25v9.5c0 .966.784 1.75 1.75 1.75h9.5a1.75 1.75 0 0 0 1.75-1.75v-9.5a1.75 1.75 0 0 0-1.75-1.75zm2.991 17A3.25 3.25 0 0 1 6.5 19.999h9.746A3.753 3.753 0 0 0 20 16.246V6.5a3.25 3.25 0 0 1 1.5 2.741v7.005a5.254 5.254 0 0 1-5.254 5.254z",
    globe:
      "M12 1.998c5.524 0 10.002 4.478 10.002 10.002c0 5.523-4.478 10-10.002 10S2 17.523 2 12C1.999 6.476 6.476 1.998 12 1.998M14.94 16.5H9.061c.652 2.415 1.786 4.002 2.94 4.002s2.286-1.588 2.938-4.002m-7.43 0H4.785a8.53 8.53 0 0 0 4.095 3.41c-.522-.82-.953-1.846-1.27-3.015zm11.705 0h-2.722c-.324 1.335-.792 2.5-1.373 3.411a8.53 8.53 0 0 0 3.91-3.127zM7.094 10H3.736l-.005.017A8.5 8.5 0 0 0 3.5 12a8.5 8.5 0 0 0 .544 3h3.173A20 20 0 0 1 7 12c0-.684.032-1.354.095-2.001m8.303 0H8.603a19 19 0 0 0 .135 5h6.524a19 19 0 0 0 .135-5m4.868 0h-3.358c.062.647.095 1.317.095 2a20 20 0 0 1-.218 3h3.173a8.5 8.5 0 0 0 .545-3c0-.689-.082-1.359-.237-2M8.88 4.088l-.023.008A8.53 8.53 0 0 0 4.25 8.5h3.048c.314-1.752.86-3.278 1.583-4.41m3.12-.591l-.117.005C10.62 3.62 9.397 5.621 8.83 8.5h6.342c-.566-2.87-1.783-4.869-3.045-4.995zm3.12.59l.106.175c.67 1.112 1.177 2.572 1.475 4.237h3.048a8.53 8.53 0 0 0-4.339-4.29z",
    play:
      "M7.608 4.615a.75.75 0 0 0-1.108.659v13.452a.75.75 0 0 0 1.108.659l12.362-6.726a.75.75 0 0 0 0-1.318zM5 5.274c0-1.707 1.826-2.792 3.325-1.977l12.362 6.727c1.566.852 1.566 3.1 0 3.952L8.325 20.702C6.826 21.518 5 20.432 5 18.726z",
    chevron:
      "M8.47 4.22a.75.75 0 0 0 0 1.06L15.19 12l-6.72 6.72a.75.75 0 1 0 1.06 1.06l7.25-7.25a.75.75 0 0 0 0-1.06L9.53 4.22a.75.75 0 0 0-1.06 0",
    code:
      "M15.046 1.492a.75.75 0 0 1 1.408.516l-7.5 20.5a.75.75 0 0 1-1.408-.516zm-8.839 4.74a.75.75 0 0 1 1.086 1.036L2.785 12l4.508 4.733a.75.75 0 0 1-1.086 1.035l-5-5.25a.75.75 0 0 1 0-1.036zm10.526-.025a.75.75 0 0 1 1.06.025l5 5.25a.75.75 0 0 1 0 1.036l-5 5.25a.75.75 0 0 1-1.086-1.035L21.215 12l-4.508-4.732a.75.75 0 0 1 .026-1.06",
    albumAdd:
      "M2 6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-7.498c.198-.474.34-.977.422-1.5H20a.5.5 0 0 0 .5-.5V6a.5.5 0 0 0-.5-.5H7.5v5.576A6.6 6.6 0 0 0 6 11.02V5.5H4a.5.5 0 0 0-.5.5v5.732A6.5 6.5 0 0 0 2 12.81zm10 1a2 2 0 0 0-2 2v1a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2zm4 1.5a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-4a.5.5 0 0 1-.5-.5V9a.5.5 0 0 1 .5-.5zM6.5 12a5.5 5.5 0 1 1 0 11a5.5 5.5 0 0 1 0-11m.501 8.503V18h2.496a.5.5 0 0 0 0-1H7v-2.5a.5.5 0 1 0-1 0V17H3.496a.5.5 0 0 0 0 1H6v2.503a.5.5 0 1 0 1 0",
  };

  const T = {
    open: "Sayfaya git",
    watch: "Bölümü izle",
    goAnime: "Anime sayfasına git",
    favAdd: "Favorilere ekle",
    favRemove: "Favorilerden kaldır",
    laterAdd: "Daha Sonra İzle'ye ekle",
    laterRemove: "Daha Sonra İzle'den kaldır",
    saveTo: "Oynatma listesine kaydet",
    newPlaylist: "Yeni oynatma listesi",
    copyLink: "Bağlantıyı kopyala",
    openBrowser: "Tarayıcıda aç",
    cut: "Kes",
    copy: "Kopyala",
    paste: "Yapıştır",
    selectAll: "Tümünü seç",
    linkCopied: "Bağlantı kopyalandı",
    favAdded: "Favorilere eklendi",
    favRemoved: "Favorilerden kaldırıldı",
    laterAdded: "Daha Sonra İzle'ye eklendi",
    laterRemoved: "Daha Sonra İzle'den kaldırıldı",
    addedTo: (name) => `"${name}" listesine eklendi`,
    removedFrom: (name) => `"${name}" listesinden kaldırıldı`,
    failed: "İşlem tamamlanamadı",
  };

  // ---------------------------------------------------------------- data

  const cache = { playlists: null, fetchedAt: 0, mutatedAt: 0, animeIds: new Map() };

  const token = () =>
    (typeof window.getCookie === "function" && window.getCookie("token")) ||
    decodeURIComponent(
      (document.cookie.match(/(?:^|;\s*)token=([^;]*)/) || [])[1] || "",
    );

  async function api(path, init = {}) {
    const response = await fetch(API + path, {
      ...init,
      headers: { Authorization: token(), ...(init.headers || {}) },
    });
    if (!response.ok) throw new Error(`${response.status} ${path}`);
    return response.status === 204 ? null : response.json().catch(() => null);
  }

  let playlistRequest = null;

  function fetchPlaylists() {
    const startedAt = Date.now();
    playlistRequest ??= api("/user/playlists")
      .then((data) => {
        // A toggle made while this request was in flight is newer than the
        // response, so keep the locally updated cache instead.
        if (cache.playlists && cache.mutatedAt >= startedAt) return cache.playlists;
        cache.playlists = (data.playlists || []).filter((p) => !p.isTomoList);
        cache.fetchedAt = Date.now();
        return cache.playlists;
      })
      .finally(() => (playlistRequest = null));
    return playlistRequest;
  }

  // Stale-while-revalidate: answer from cache and refresh it in the
  // background once it is older than the TTL. PUT/DELETE are idempotent, so
  // a briefly stale state cannot corrupt a playlist.
  async function getPlaylists() {
    if (!cache.playlists) return fetchPlaylists();
    if (Date.now() - cache.fetchedAt > PLAYLIST_TTL_MS) fetchPlaylists().catch(() => {});
    return cache.playlists;
  }

  async function getAnimeId(slug) {
    if (!cache.animeIds.has(slug)) {
      const request = api(`/anime/${encodeURIComponent(slug)}`).then((a) => a.id);
      cache.animeIds.set(slug, request);
      request.catch(() => cache.animeIds.delete(slug));
    }
    return cache.animeIds.get(slug);
  }

  function toast(message, severity = "success") {
    window.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED?.addToast?.({
      message,
      severity,
    });
  }

  function kindOf(playlist) {
    if (playlist.deletable === false && playlist.name === "Favoriler") return "fav";
    if (playlist.deletable === false && playlist.name === "Daha Sonra İzle") return "later";
    return "custom";
  }

  async function setInPlaylist(playlist, animeId, add) {
    try {
      await api(`/playlist/${playlist.id}/animes/${animeId}`, {
        method: add ? "PUT" : "DELETE",
      });
      // The cache may have been refreshed while the request was in flight,
      // so update the current copy of the playlist, not only the old one.
      const current = cache.playlists?.find((p) => p.id === playlist.id);
      for (const copy of new Set([playlist, current].filter(Boolean))) {
        if (add && !copy.animes.includes(animeId)) copy.animes.push(animeId);
        if (!add) copy.animes = copy.animes.filter((id) => id !== animeId);
      }
      cache.mutatedAt = Date.now();

      const kind = kindOf(playlist);
      if (kind === "fav") toast(add ? T.favAdded : T.favRemoved);
      else if (kind === "later") toast(add ? T.laterAdded : T.laterRemoved);
      else toast(add ? T.addedTo(playlist.name) : T.removedFrom(playlist.name));
    } catch {
      cache.playlists = null;
      toast(T.failed, "critical");
    }
  }

  // ------------------------------------------------------------- targets

  const EDITABLE =
    'textarea, [contenteditable=""], [contenteditable="true"], ' +
    'input:not([type]), input[type="text"], input[type="search"], ' +
    'input[type="email"], input[type="url"], input[type="password"], ' +
    'input[type="tel"], input[type="number"]';

  function animeRoute(url) {
    if (url.origin !== location.origin) return null;
    const match = url.pathname.match(/^\/anime\/([^/]+)(?:\/(\d+)\/(\d+))?\/?$/);
    if (!match) return null;
    return { slug: decodeURIComponent(match[1]), episode: !!match[2] };
  }

  function buildItems(target) {
    const items = [];
    const editable = target.closest(EDITABLE);
    const link = target.closest("a[href]");
    const selection = String(window.getSelection() || "").trim();

    if (editable) {
      const hasSelection =
        "selectionStart" in editable && editable.selectionStart !== null
          ? editable.selectionStart !== editable.selectionEnd
          : selection.length > 0;
      items.push(
        { label: T.cut, icon: "cut", disabled: !hasSelection || editable.readOnly, run: () => native.editAction("cut") },
        { label: T.copy, icon: "copy", disabled: !hasSelection, run: () => native.editAction("copy") },
        { label: T.paste, icon: "paste", disabled: editable.readOnly, run: () => native.editAction("paste") },
        { label: T.selectAll, icon: "selectAll", run: () => native.editAction("selectAll") },
      );
    } else if (link && !target.closest(".sidebar, .topbar")) {
      const url = new URL(link.href, location.href);
      const anime = animeRoute(url);
      const shareUrl = url.href;

      if (anime) {
        if (anime.episode) {
          items.push(
            { key: "watch", label: T.watch, icon: "play", run: () => link.click() },
            { label: T.goAnime, icon: "open", run: () => navigate(`/anime/${anime.slug}`) },
          );
        } else {
          items.push({ label: T.open, icon: "open", run: () => link.click() });
        }
        if (token()) items.push({ divider: true }, playlistSection(anime.slug));
        items.push({ divider: true }, { key: "copyLink", label: T.copyLink, icon: "link", run: () => copyLink(shareUrl) });
      } else if (url.origin === location.origin) {
        items.push(
          { label: T.open, icon: "open", run: () => link.click() },
          { divider: true },
          { label: T.copyLink, icon: "link", run: () => copyLink(shareUrl) },
        );
      } else if (/^https?:$/.test(url.protocol)) {
        items.push(
          { label: T.openBrowser, icon: "globe", run: () => native.openExternal(shareUrl) },
          { label: T.copyLink, icon: "link", run: () => copyLink(shareUrl) },
        );
      }
    } else if (selection) {
      items.push({ label: T.copy, icon: "copy", run: () => native.editAction("copy") });
    }

    // Kept from the previous native menu: "???" for selections containing
    // "uras", including text selected inside a field.
    const fieldSelection =
      editable && "selectionStart" in editable && editable.selectionStart !== null
        ? editable.value.slice(editable.selectionStart, editable.selectionEnd)
        : "";
    if (`${selection} ${fieldSelection}`.includes("uras")) {
      items.unshift({ label: "???", run: () => native.openEasterEgg() }, { divider: true });
    }

    return items;
  }

  // Resolved after the menu opens; placeholders keep the layout stable.
  function playlistSection(slug) {
    return {
      async: true,
      placeholder: [
        { label: T.favAdd, icon: "heart", disabled: true },
        { label: T.laterAdd, icon: "clock", disabled: true },
        { label: T.saveTo, icon: "albumAdd", disabled: true, submenu: [] },
      ],
      load: async () => {
        const [playlists, animeId] = await Promise.all([getPlaylists(), getAnimeId(slug)]);
        const has = (p) => p.animes.includes(animeId);
        const toggle = (p) => () => setInPlaylist(p, animeId, !has(p));
        const fav = playlists.find((p) => kindOf(p) === "fav");
        const later = playlists.find((p) => kindOf(p) === "later");
        const custom = playlists.filter((p) => kindOf(p) === "custom");
        const items = [];
        if (fav) {
          items.push({
            label: has(fav) ? T.favRemove : T.favAdd,
            icon: has(fav) ? "heartFilled" : "heart",
            run: toggle(fav),
          });
        }
        if (later) {
          items.push({
            label: has(later) ? T.laterRemove : T.laterAdd,
            icon: has(later) ? "clockFilled" : "clock",
            run: toggle(later),
          });
        }
        items.push({
          label: T.saveTo,
          icon: "albumAdd",
          submenu: [
            ...custom.map((p) => ({ label: p.name, checked: has(p), run: toggle(p) })),
            ...(custom.length ? [{ divider: true }] : []),
            {
              label: T.newPlaylist,
              icon: "add",
              run: () =>
                window.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED?.showCreatePlaylistDialog?.(),
            },
          ],
        });
        return items;
      },
    };
  }

  function navigate(path) {
    const anchor = document.createElement("a");
    anchor.href = path;
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }

  function copyLink(url) {
    native.copyText(url);
    toast(T.linkCopied);
  }

  // ------------------------------------------------------------------ UI

  const SVG_NS = "http://www.w3.org/2000/svg";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let root = null;
  let backdrop = null;
  let pendingOpen = 0;
  let submenu = null;
  let restoreFocus = null;

  function icon(name, className = "oa-cm-icon") {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", className);
    if (name && ICONS[name]) {
      const path = document.createElementNS(SVG_NS, "path");
      path.setAttribute("d", ICONS[name]);
      svg.appendChild(path);
    }
    return svg;
  }

  function renderItem(item, level) {
    if (item.divider) {
      const hr = document.createElement("li");
      hr.className = "oa-cm-divider";
      hr.setAttribute("role", "separator");
      return hr;
    }
    const li = document.createElement("li");
    li.className = "oa-cm-item";
    li.tabIndex = -1;
    const checkable = typeof item.checked === "boolean";
    li.setAttribute("role", checkable ? "menuitemcheckbox" : "menuitem");
    if (checkable) li.setAttribute("aria-checked", String(item.checked));
    if (item.svg) {
      // Item proxied from the site's own menu: reuse its icon.
      const svg = item.svg.cloneNode(true);
      svg.setAttribute("class", "oa-cm-icon");
      svg.setAttribute("aria-hidden", "true");
      li.appendChild(svg);
    } else {
      li.appendChild(icon(checkable ? (item.checked ? "check" : null) : item.icon));
    }
    li.appendChild(document.createTextNode(item.label));
    if (item.critical) li.classList.add("critical");
    if (item.disabled) li.setAttribute("aria-disabled", "true");

    if (item.submenu) {
      li.setAttribute("aria-haspopup", "menu");
      li.setAttribute("aria-expanded", "false");
      li.appendChild(icon("chevron", "oa-cm-arrow"));
      const open = () => !item.disabled && openSubmenu(li, item.submenu);
      li.addEventListener("click", open);
      li.addEventListener("mouseenter", open);
      li._openSubmenu = open;
    } else {
      li.addEventListener("click", () => {
        if (item.disabled) return;
        // Run first: proxied site items must be clicked before closeAll()
        // dismisses the hidden site menu that owns them.
        item.run?.();
        closeAll();
      });
      if (level === 0) li.addEventListener("mouseenter", closeSubmenu);
    }
    return li;
  }

  // Drop leading, trailing and repeated dividers.
  function compact(items) {
    const result = [];
    for (const item of items) {
      if (item.divider && (!result.length || result[result.length - 1].divider)) continue;
      result.push(item);
    }
    while (result.length && result[result.length - 1].divider) result.pop();
    return result;
  }

  function renderSurface(items, level) {
    items = compact(items);
    const wrapper = document.createElement("div");
    wrapper.className = "oa-cm";
    const list = document.createElement("ul");
    list.className = "oa-cm-surface";
    list.setAttribute("role", "menu");
    list.tabIndex = -1;
    wrapper.appendChild(list);

    for (const item of items) {
      if (item.async) {
        const nodes = item.placeholder.map((p) => renderItem(p, level));
        nodes.forEach((n) => list.appendChild(n));
        item
          .load()
          .then((resolved) => {
            if (!wrapper.isConnected) return;
            const fresh = resolved.map((r) => renderItem(r, level));
            nodes[0].before(...fresh);
            nodes.forEach((n) => n.remove());
            wrapper._reposition?.();
          })
          .catch(() => nodes.forEach((n) => n.remove()));
      } else {
        list.appendChild(renderItem(item, level));
      }
    }
    list.addEventListener("keydown", onKeyDown);
    return wrapper;
  }

  function animateIn(wrapper) {
    if (reduceMotion.matches) {
      wrapper.classList.add("is-settled");
      return;
    }
    wrapper.firstChild.addEventListener(
      "animationend",
      () => wrapper.classList.add("is-settled"),
      { once: true },
    );
  }

  function place(wrapper, x, y, anchorRect) {
    const reposition = () => {
      const rect = wrapper.getBoundingClientRect();
      let left = x;
      let top = y;
      let up = false;
      if (anchorRect) {
        // Submenu: open to the right of the parent item, or to the left.
        left = anchorRect.right - 4;
        if (left + rect.width > innerWidth - EDGE_MARGIN) left = anchorRect.left - rect.width + 4;
        top = anchorRect.top - 3;
        if (top + rect.height > innerHeight - EDGE_MARGIN) top = innerHeight - EDGE_MARGIN - rect.height;
      } else {
        if (left + rect.width > innerWidth - EDGE_MARGIN) left = x - rect.width;
        if (top + rect.height > innerHeight - EDGE_MARGIN) {
          top = y - rect.height;
          up = true;
        }
      }
      wrapper.style.left = `${Math.max(EDGE_MARGIN, left)}px`;
      wrapper.style.top = `${Math.max(EDGE_MARGIN, top)}px`;
      wrapper.classList.toggle("opens-up", up);
    };
    wrapper._reposition = reposition;
    reposition();
  }

  // A transparent layer under the menu, like the site's own flyouts: it keeps
  // the page (wheel and scrollbar dragging) from scrolling while the menu is
  // open, and a press anywhere outside closes the menu. A right press closes
  // it first, so the following contextmenu event reaches the element below.
  function createBackdrop() {
    const layer = document.createElement("div");
    layer.className = "oa-cm-backdrop";
    layer.addEventListener("pointerdown", closeAll);
    layer.addEventListener("wheel", (event) => event.preventDefault(), { passive: false });
    layer.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      closeAll();
    });
    return layer;
  }

  // Callers close any previous menu first (see the contextmenu listener).
  function openMenu(items, x, y) {
    // Never leave an orphaned layer behind: it would block the whole page.
    closeSubmenu();
    backdrop?.remove();
    root?.remove();
    restoreFocus = document.activeElement;
    backdrop = createBackdrop();
    document.body.appendChild(backdrop);
    root = renderSurface(items, 0);
    document.body.appendChild(root);
    place(root, x, y);
    animateIn(root);
    root.firstChild.focus({ preventScroll: true });
  }

  function openSubmenu(parentItem, items) {
    if (submenu && submenu._parent === parentItem) return;
    closeSubmenu();
    submenu = renderSurface(items, 1);
    submenu._parent = parentItem;
    parentItem.setAttribute("aria-expanded", "true");
    document.body.appendChild(submenu);
    place(submenu, 0, 0, parentItem.getBoundingClientRect());
    animateIn(submenu);
  }

  function closeSubmenu() {
    if (!submenu) return;
    submenu._parent.setAttribute("aria-expanded", "false");
    submenu.remove();
    submenu = null;
  }

  function closeAll() {
    pendingOpen++; // Cancel a menu that is still waiting for the site's items.
    closeSubmenu();
    releaseSiteMenu();
    backdrop?.remove();
    backdrop = null;
    if (!root) return;
    root.remove();
    root = null;
    if (restoreFocus && restoreFocus.isConnected) restoreFocus.focus?.({ preventScroll: true });
    restoreFocus = null;
  }

  // ------------------------------------------------- site's own menus

  // Some cards (continue watching, explore, playlists) already have a menu
  // from the site. It is opened as usual but kept invisible; its page
  // specific items are shown in our menu and forward clicks to the original
  // ones, so the site updates its own UI (e.g. removes the card).
  const SITE_DUPLICATES = new Set(["Sayfaya git", "Oynatma listesine kaydet"]);
  const SITE_REPLACES = { "Devam et": "watch" };
  let siteMenuHeld = false;
  let releaseToken = 0;

  function holdSiteMenu() {
    siteMenuHeld = true;
    releaseToken++;
    document.documentElement.classList.add("oa-cm-hold-site-menu");
  }

  function releaseSiteMenu() {
    if (!siteMenuHeld) return;
    siteMenuHeld = false;
    // The site closes its menu on any mousedown outside of it.
    if (document.querySelector(".context-menu-anchor")) {
      document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    }
    const token = ++releaseToken;
    let frames = 0;
    const reveal = () => {
      if (token !== releaseToken) return;
      if (document.querySelector(".context-menu-anchor") && ++frames < 60) {
        requestAnimationFrame(reveal);
      } else {
        document.documentElement.classList.remove("oa-cm-hold-site-menu");
      }
    };
    reveal();
  }

  function readSiteMenu() {
    const anchors = document.querySelectorAll(".context-menu-anchor");
    const anchor = anchors[anchors.length - 1];
    if (!anchor) return [];
    return [...anchor.querySelectorAll("li.menu-flyout-item")].map((li) => ({
      li,
      label: li.textContent.trim(),
      svg: li.querySelector(":scope > svg"),
      critical: (li.getAttribute("style") || "").includes("critical"),
      hasSubmenu: !!li.querySelector(".menu-flyout-item-arrow"),
    }));
  }

  function mergeSiteItems(items, siteItems) {
    const extras = [];
    const critical = [];
    for (const site of siteItems) {
      if (!site.label || site.hasSubmenu || SITE_DUPLICATES.has(site.label)) continue;
      const proxy = {
        label: site.label,
        svg: site.svg,
        critical: site.critical,
        run: () => site.li.click(),
      };
      const replaced = items.findIndex((i) => i.key && i.key === SITE_REPLACES[site.label]);
      if (replaced >= 0) items[replaced] = { ...proxy, svg: null, icon: items[replaced].icon };
      else (site.critical ? critical : extras).push(proxy);
    }
    const copyIndex = items.findIndex((i) => i.key === "copyLink");
    if (extras.length) items.splice(copyIndex >= 0 ? copyIndex : items.length, 0, ...extras);
    if (critical.length) items.push({ divider: true }, ...critical);
    return items;
  }

  function onKeyDown(event) {
    const list = event.currentTarget;
    const items = [...list.querySelectorAll(".oa-cm-item:not([aria-disabled='true'])")];
    const index = items.indexOf(document.activeElement);
    const isSub = submenu && list === submenu.firstChild;

    switch (event.key) {
      case "ArrowDown":
        items[(index + 1) % items.length]?.focus();
        break;
      case "ArrowUp":
        items[(index - 1 + items.length) % items.length]?.focus();
        break;
      case "Home":
        items[0]?.focus();
        break;
      case "End":
        items[items.length - 1]?.focus();
        break;
      case "ArrowRight":
        if (items[index]?._openSubmenu) {
          items[index]._openSubmenu();
          submenu?.querySelector(".oa-cm-item:not([aria-disabled='true'])")?.focus();
        }
        break;
      case "ArrowLeft":
        if (isSub) {
          const parent = submenu._parent;
          closeSubmenu();
          parent.focus();
        }
        break;
      case "Enter":
      case " ":
        items[index]?.click();
        if (submenu && items[index]?._openSubmenu) {
          submenu.querySelector(".oa-cm-item:not([aria-disabled='true'])")?.focus();
        }
        break;
      case "Escape":
        if (isSub) {
          const parent = submenu._parent;
          closeSubmenu();
          parent.focus();
        } else closeAll();
        break;
      case "Tab":
        closeAll();
        break;
      case "PageUp":
      case "PageDown":
        // Keep the page still while the menu has focus.
        break;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  // -------------------------------------------------------------- events

  // Capture phase: decide before the site's own handlers run.
  window.addEventListener(
    "contextmenu",
    (event) => {
      const target = event.target instanceof Element ? event.target : event.target?.parentElement;
      if (!target) return;
      if (target.closest(".oa-cm")) {
        event.preventDefault();
        return;
      }
      closeAll();

      const items = buildItems(target);
      const { clientX: x, clientY: y } = event;
      const siteWrapped = !!target.closest(".context-menu-wrapper");
      const isAnimeCard = items.some((i) => i.async);

      if (siteWrapped && !isAnimeCard) return; // The site's menu handles it.
      if (!items.some((i) => !i.divider)) return;

      if (siteWrapped) {
        // Let the site open its menu (hidden), then build ours from both.
        // Its items render a few frames later, so wait for them briefly.
        holdSiteMenu();
        const request = ++pendingOpen;
        let frames = 0;
        const open = () => {
          if (request !== pendingOpen) return; // Superseded or closed meanwhile.
          const siteItems = readSiteMenu();
          if (!siteItems.length && ++frames < 10) return requestAnimationFrame(open);
          openMenu(mergeSiteItems(items, siteItems), x, y);
        };
        requestAnimationFrame(open);
        return;
      }
      event.preventDefault();
      openMenu(items, x, y);
    },
    true,
  );

  // The site closes its menus on a mousedown outside them unless the event
  // is defaultPrevented. Window capture runs before the site's document
  // listener, so presses inside our menu keep the hidden site menu (whose
  // items we forward to) alive until the click lands.
  window.addEventListener(
    "mousedown",
    (event) => {
      if (event.target.closest?.(".oa-cm")) event.preventDefault();
    },
    true,
  );

  window.addEventListener("resize", closeAll);
  window.addEventListener("blur", closeAll);
  window.addEventListener("popstate", closeAll);

  // Warm the caches so the playlist items are ready when the menu opens:
  // playlists once, and the anime id after hovering a card briefly.
  if (token()) getPlaylists().catch(() => {});

  let hoverTimer = null;
  window.addEventListener("pointerover", (event) => {
    const link = event.target.closest?.("a[href]");
    clearTimeout(hoverTimer);
    if (!link || !token()) return;
    const anime = animeRoute(new URL(link.href, location.href));
    if (!anime || cache.animeIds.has(anime.slug)) return;
    hoverTimer = setTimeout(() => getAnimeId(anime.slug).catch(() => {}), 150);
  });
})();
