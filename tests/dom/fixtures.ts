/**
 * Sanitized real-DOM HTML fixtures captured live from TikTok Web (2026) during Fase 1 calibration.
 * Used by DOM inspector and strategy unit tests to prevent selector regressions.
 */

export const PROFILE_TABS_REPOST_HIDDEN_HTML = `
<div data-e2e="user-page">
  <div role="tablist">
    <p data-e2e="videos-tab" role="tab" aria-selected="true">Video</p>
    <p data-e2e="repost-tab" role="tab" aria-selected="false" style="display: none;">Postingan ulang</p>
    <p data-e2e="favorites-tab" role="tab" aria-selected="false" style="display: flex;">Favorit</p>
    <p data-e2e="liked-tab" role="tab" aria-selected="false" style="display: flex;">Disukai</p>
  </div>
</div>
`;

export const PROFILE_TABS_ALL_VISIBLE_HTML = `
<div data-e2e="user-page">
  <div role="tablist">
    <p data-e2e="videos-tab" role="tab" aria-selected="false">Video</p>
    <p data-e2e="repost-tab" role="tab" aria-selected="true" style="display: flex;">Postingan ulang</p>
    <p data-e2e="favorites-tab" role="tab" aria-selected="false" style="display: flex;">Favorit</p>
    <p data-e2e="liked-tab" role="tab" aria-selected="false" style="display: flex;">Disukai</p>
  </div>
</div>
`;

export const FAVORITES_POSTS_GRID_HTML = `
<div data-e2e="inbox-list">
  <div data-e2e="inbox-list-item"><a href="/@trap_notif/video/1111111111111111111">Trap</a></div>
</div>
<div data-e2e="user-page">
  <p data-e2e="favorites-tab" role="tab" aria-selected="true">Favorit</p>
  <div>
    <button id="posts" data-e2e="sub-tab-posts" class="TUXButton TUXButton--default" type="button">
      <div class="TUXButton-label">Postingan 119</div>
    </button>
    <button id="collections" data-e2e="sub-tab-collections" class="TUXButton TUXButton--borderless" type="button">
      <div class="TUXButton-label">Koleksi 1</div>
    </button>
  </div>
  <div id="favorites-item-list" data-e2e="favorites-item-list">
    <div data-e2e="favorites-item" role="button">
      <a href="https://www.tiktok.com/@mass_introvert/video/7486153290074361106">Video 1</a>
    </div>
    <div data-e2e="favorites-item" role="button">
      <a href="https://www.tiktok.com/@0tter_1105/photo/7719149650955275528">Photo 2</a>
    </div>
  </div>
</div>
`;

export const FAVORITES_COLLECTIONS_LIST_HTML = `
<div data-e2e="user-page">
  <p data-e2e="favorites-tab" role="tab" aria-selected="true">Favorit</p>
  <div>
    <button id="posts" data-e2e="sub-tab-posts" class="TUXButton TUXButton--borderless" type="button">
      <div class="TUXButton-label">Postingan 119</div>
    </button>
    <button id="collections" data-e2e="sub-tab-collections" class="TUXButton TUXButton--default" type="button">
      <div class="TUXButton-label">Koleksi 1</div>
    </button>
  </div>
  <div id="collection-item-list" data-e2e="collection-item-list">
    <div data-e2e="collection-list-item">
      <div data-e2e="collection-item" role="button">
        <a href="/@username1380102/collection/JON-7084614794250046235">
          <div data-e2e="collection-card-footer">
            <div><span>JON</span><span>1 video</span></div>
          </div>
        </a>
      </div>
    </div>
  </div>
</div>
`;

export const COLLECTION_DETAIL_PAGE_HTML = `
<main>
  <div data-e2e="collection-user-avatar"></div>
  <h1>JON</h1>
  <h2>1 video</h2>
  <h2>Dibuat oleh username1380102</h2>
  <button data-e2e="collection-action-add" type="button">Tambah video</button>
  <button data-e2e="collection-action-manage" type="button">Kelola video</button>
  <div data-e2e="collection-item-list">
    <div data-e2e="collection-item">
      <a href="https://www.tiktok.com/@ara_etdz/video/7108048595743460635">Collection video 1</a>
    </div>
  </div>
</main>
`;

export const MODAL_BOOKMARK_ACTIVE_HTML = `
<div data-e2e="browse-video">
  <button data-e2e="browse-close" type="button">Close</button>
  <a data-e2e="browse-user-avatar" href="/@mass_introvert">Avatar</a>
  <span data-e2e="browse-username">Mass Introvert</span>
  <button type="button">
    <span data-e2e="browse-favorite-icon">
      <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24" width="20" height="20">
        <path fill="#FACE15" d="M4 4.5a2 2 0 0 1 2-2h12"></path>
        <path fill="#000" fill-opacity="0.03" d="M4 4.5"></path>
      </svg>
    </span>
    <strong data-e2e="browse-favorite-count">9467</strong>
  </button>
</div>
`;

export const MODAL_BOOKMARK_INACTIVE_HTML = `
<div data-e2e="browse-video">
  <button data-e2e="browse-close" type="button">Close</button>
  <a data-e2e="browse-user-avatar" href="/@mass_introvert">Avatar</a>
  <span data-e2e="browse-username">Mass Introvert</span>
  <button type="button">
    <span data-e2e="browse-favorite-icon">
      <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24" width="20" height="20" style="color: rgba(255, 255, 255, 0.9);">
        <path fill="currentColor" d="M4 4.5a2 2 0 0 1 2-2h12"></path>
        <path fill="currentColor" fill-opacity="0.03" d="M4 4.5"></path>
      </svg>
    </span>
    <strong data-e2e="browse-favorite-count">9466</strong>
  </button>
</div>
`;

export const REPOST_GRID_HTML = `
<div data-e2e="user-page">
  <p data-e2e="repost-tab" role="tab" aria-selected="true" style="display: flex;">Postingan ulang</p>
  <div data-e2e="user-repost-item-list">
    <div data-e2e="user-repost-item">
      <a href="https://www.tiktok.com/@mediacentralindo/video/7721960441597021458">Repost 1</a>
    </div>
  </div>
</div>
`;

export const MODAL_REPOST_ACTIVE_HTML = `
<div data-e2e="browse-video">
  <button data-e2e="browse-close" type="button">Close</button>
  <a data-e2e="browse-user-avatar" href="/@mediacentralindo">Avatar</a>
  <div data-e2e="repost-tag"><a><span>Anda memposting ulang</span></a></div>
  <div data-e2e="browse-share-group">
    <a id="icon-element-repost" href="#" data-e2e="video-share-repost" aria-label="Hapus postingan ulang">
      <span>
        <svg viewBox="0 0 48 48" fill="currentColor" width="24" height="24">
          <path fill="#FFC300" d="M0 0h48v48H0z"></path>
          <path fill="#fff" d="M33 28.06"></path>
          <path fill="#fff" d="M27.9 21.82"></path>
        </svg>
      </span>
    </a>
  </div>
</div>
`;

export const MODAL_REPOST_INACTIVE_HTML = `
<div data-e2e="browse-video">
  <button data-e2e="browse-close" type="button">Close</button>
  <a data-e2e="browse-user-avatar" href="/@mediacentralindo">Avatar</a>
  <div data-e2e="browse-share-group">
    <a id="icon-element-repost" href="#" data-e2e="video-share-repost" aria-label="Posting ulang">
      <span>
        <svg viewBox="0 0 48 48" fill="currentColor" width="24" height="24">
          <path fill="#FFC300" d="M0 0h48v48H0z"></path>
          <path fill="#fff" d="M30.01 22.53"></path>
        </svg>
      </span>
    </a>
  </div>
</div>
`;
