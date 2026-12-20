const games = [
  { name:'Bee Swarm Simulator', id:'1537690962', slug:'Bee-Swarm-Simulator', category:'Simulator', image:'https://tr.rbxcdn.com/180DAY-179d98906814942ca4c9ba6e09930d71/512/512/Image/Webp/noFilter', tag:'CHILL & COLLECT' },
  { name:'Blox Fruits', id:'2753915549', slug:'Blox-Fruits', category:'Adventure', image:'https://tr.rbxcdn.com/180DAY-8c9483d381a2da30608e6b1bce490bef/512/512/Image/Webp/noFilter', tag:'ADVENTURE' },
  { name:'Fisch', id:'16732694052', slug:'Fisch-NORTHERN', category:'Adventure', image:'https://tr.rbxcdn.com/180DAY-0debf0b10b5d1c23697a1635ddd6cd52/512/512/Image/Webp/noFilter', tag:'FISHING' },
  { name:'Brookhaven 🏡RP', id:'4924922222', slug:'Brookhaven-RP', category:'Roleplay', image:'https://tr.rbxcdn.com/180DAY-61ac95b76381b37ed75a908d30e42e5b/512/512/Image/Webp/noFilter', tag:'ROLEPLAY' },
  { name:'Dress To Impress', id:'15101393044', slug:'DAY-7-Dress-To-Impress', category:'Roleplay', image:'https://tr.rbxcdn.com/180DAY-c90c97d5495579df0d8329458aaa5f1f/512/512/Image/Webp/noFilter', tag:'FASHION' },
  { name:'King Legacy', id:'4520749081', slug:'UPD-11-PART-1-King-Legacy', category:'Adventure', image:'https://tr.rbxcdn.com/180DAY-04c84ed09a851c6908c3eb13c90a8529/512/512/Image/Webp/noFilter', tag:'ACTION RPG' },
  { name:'Sakura Stand', id:'8534845015', slug:'Bleach-Ricardo-Sakura-Stand', category:'Action', image:'https://tr.rbxcdn.com/180DAY-7fcc24c78b750fc9d2b04c7017387431/512/512/Image/Webp/noFilter', tag:'FIGHTING' },
  { name:'Murder Mystery 2', id:'142823291', slug:'Murder-Mystery-2', category:'Action', image:'https://tr.rbxcdn.com/180DAY-3ac5af325970a745b0156a535817416e3/512/512/Image/Webp/noFilter', tag:'SURVIVAL' },
  { name:'DOORS', id:'6516141723', slug:'DOORS', category:'Adventure', image:'https://tr.rbxcdn.com/180DAY-162de85b0d395c94c02f367b52dc5ddd/512/512/Image/Webp/noFilter', tag:'HORROR' },
  { name:'99 Nights in the Forest', id:'79546208627805', slug:'99-Nights-in-the-Forest', category:'Adventure', image:'https://tr.rbxcdn.com/180DAY-19e3aaa1ae731446d75fee81a6a987fb/512/512/Image/Webp/noFilter', tag:'SURVIVAL' },
  { name:'Tower of Hell', id:'1962086868', slug:'Tower-of-Hell', category:'Action', image:'https://tr.rbxcdn.com/180DAY-9704151d8c9a70e7ebe0ced8cb2b95c1/512/512/Image/Webp/noFilter', tag:'OBBY' },
  { name:'Arsenal', id:'286090429', slug:'Arsenal', category:'Action', image:'https://tr.rbxcdn.com/180DAY-804afb6ec60e88ba3567bfaf6a20e37d/512/512/Image/Webp/noFilter', tag:'SHOOTER' },
  { name:'Jujutsu Shenanigans', id:'9391468976', slug:'Jujutsu-Shenanigans', category:'Action', image:'https://tr.rbxcdn.com/180DAY-e27277bbda2ba2efdb47a1863df2da3d/512/512/Image/Webp/noFilter', tag:'BATTLEGROUND' },
  { name:'Steal a Brainrot', id:'109983668079237', slug:'Steal-a-Brainrot', category:'Simulator', image:'https://tr.rbxcdn.com/180DAY-06fe5bdbfda700a28e5f9b00983b2249/512/512/Image/Webp/noFilter', tag:'COLLECT & TRADE' },
  { name:'Bubble Gum Simulator INFINITY', id:'85896571713843', slug:'GIFT-Bubble-Gum-Simulator-INFINITY', category:'Simulator', image:'https://tr.rbxcdn.com/180DAY-43ab4549f4977727d4080a1f09cd208f/512/512/Image/Webp/noFilter', tag:'SIMULATOR' },
  { name:'A Dusty Trip', id:'16389395869', slug:'a-dusty-trip-GAMEMODE', category:'Adventure', image:'https://tr.rbxcdn.com/180DAY-c6cf80c0cb3f09631342ef839940553b/512/512/Image/Webp/noFilter', tag:'ROAD TRIP' },
  { name:'RIVALS', id:'17625359962', slug:'RIVALS', category:'Action', image:'https://tr.rbxcdn.com/180DAY-d7e4ba905578502a60dd492fa0929180/512/512/Image/Webp/noFilter', tag:'COMPETITIVE' },
  { name:'Anime Adventures', id:'8304191830', slug:'UPDATE-Anime-Adventures', category:'Adventure', image:'https://tr.rbxcdn.com/180DAY-842baa38999ed75aca133643f2b81ec9/512/512/Image/Webp/noFilter', tag:'TOWER DEFENSE' }
];

const grid = document.querySelector('#game-grid');
const search = document.querySelector('#search');
const empty = document.querySelector('#empty-state');
const resultLabel = document.querySelector('#result-label');
function loadSavedGames() {
  try {
    const value = JSON.parse(localStorage.getItem('scout-saved-games') || '[]');
    return Array.isArray(value) ? value.filter(id => games.some(game => game.id === id)) : [];
  } catch (_) {
    return [];
  }
}
function persistSavedGames() {
  try { localStorage.setItem('scout-saved-games', JSON.stringify([...saved])); }
  catch (_) { showToast('Saved games could not be stored in this browser.'); }
}
const saved = new Set(loadSavedGames());
let activeCategory = 'All';
let activeFilter = 'all';
let sortMode = 'featured';
let viewMode = 'grid';

function esc(value) { return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function render() {
  const query = search.value.trim().toLowerCase();
  let list = games.filter(game => {
    const categoryMatch = activeCategory === 'All' || game.category === activeCategory;
    const filterMatch = activeFilter === 'saved' ? saved.has(game.id) : true;
    const queryMatch = !query || `${game.name} ${game.category} ${game.tag}`.toLowerCase().includes(query);
    return categoryMatch && filterMatch && queryMatch;
  });
  if (activeFilter === 'popular') list = list.slice(0, 10);
  if (sortMode === 'az') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
  if (sortMode === 'za') list = [...list].sort((a, b) => b.name.localeCompare(a.name));
  grid.classList.toggle('list-view', viewMode === 'list');
  grid.innerHTML = list.map(game => {
    const gameUrl = `https://rbxservers.xyz/games/${encodeURIComponent(game.id)}/${encodeURIComponent(game.slug)}`;
    const isSaved = saved.has(game.id);
    return `<article class="game-card">
      <a class="card-image" href="${gameUrl}" target="_blank" rel="noopener noreferrer" aria-label="View private servers for ${esc(game.name)}">
        <img src="${game.image}" alt="" loading="lazy" /><span class="card-tag">${esc(game.tag)}</span><span class="image-arrow">↗</span>
      </a>
      <div class="card-body"><div class="card-meta">${esc(game.category)} <span>·</span> Roblox</div>
        <div class="card-title-row"><h3>${esc(game.name)}</h3><button class="save-button ${isSaved?'is-saved':''}" data-save="${game.id}" aria-label="${isSaved?'Remove':'Save'} ${esc(game.name)}" aria-pressed="${isSaved}">${isSaved?'♥':'♡'}</button></div>
        <a class="server-link" href="${gameUrl}" target="_blank" rel="noopener noreferrer">See private servers <span>↗</span></a>
      </div>
    </article>`;
  }).join('');
  empty.hidden = list.length > 0;
  grid.hidden = list.length === 0;
  resultLabel.textContent = activeFilter === 'saved' ? `${list.length} saved game${list.length === 1?'':'s'}` : query || activeCategory !== 'All' ? `${list.length} game${list.length === 1?'':'s'} found` : 'Showing a selection of popular games';
  document.querySelector('#all-count').textContent = games.length;
  document.querySelector('#saved-count').textContent = saved.size;
  grid.querySelectorAll('[data-save]').forEach(button => button.addEventListener('click', () => {
    const id = button.dataset.save;
    if (saved.has(id)) saved.delete(id); else saved.add(id);
    persistSavedGames();
    render();
    if (activeFilter === 'saved') showToast(saved.has(id) ? 'Added to saved games' : 'Removed from saved games');
  }));
}

search.addEventListener('input', render);
document.querySelector('#sort-select').addEventListener('change', event => {
  sortMode = event.target.value;
  render();
});
document.querySelectorAll('.view-button').forEach(button => button.addEventListener('click', () => {
  viewMode = button.dataset.view;
  document.querySelectorAll('.view-button').forEach(item => {
    const selected = item === button;
    item.classList.toggle('selected', selected);
    item.setAttribute('aria-pressed', String(selected));
  });
  render();
}));
document.querySelectorAll('.nav-item').forEach(button => button.addEventListener('click', () => {
  document.querySelectorAll('.nav-item').forEach(item => item.classList.toggle('active', item === button));
  activeFilter = button.dataset.filter;
  document.querySelector('#crumb-label').textContent = button.textContent.trim().replace(/\d+/g, '').trim();
  document.querySelector('#section-title').textContent = activeFilter === 'saved' ? 'Your saved games' : activeFilter === 'popular' ? 'Popular games' : 'Popular games';
  render();
  document.querySelector('#sidebar').classList.remove('open');
}));
document.querySelectorAll('.chip').forEach(button => button.addEventListener('click', () => {
  activeCategory = button.dataset.category;
  document.querySelectorAll('.chip').forEach(chip => chip.classList.toggle('selected', chip === button));
  render();
}));
document.querySelector('#refresh-btn').addEventListener('click', () => {
  window.open('https://rbxservers.xyz/discover', '_blank', 'noopener,noreferrer');
  showToast('Opening the live directory for the latest games and listings.');
});
function showToast(message) {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('visible'), 2600);
}
document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); search.focus(); }
  if (event.key === 'Escape') search.blur();
});
document.querySelector('#menu-btn').addEventListener('click', () => document.querySelector('#sidebar').classList.toggle('open'));
const linkForm = document.querySelector('#link-form');
const linkInput = document.querySelector('#private-link');
const linkStatus = document.querySelector('#check-status');
const openRobloxLink = document.querySelector('#open-roblox');
const copyLinkButton = document.querySelector('#copy-link');
linkForm.addEventListener('submit', event => {
  event.preventDefault();
  openRobloxLink.hidden = true;
  copyLinkButton.hidden = true;
  openRobloxLink.removeAttribute('href');
  const raw = linkInput.value.trim();
  let error = 'Paste a full HTTPS Roblox private-server link to check it.';
  try {
    const url = new URL(raw);
    const correctHost = ['roblox.com', 'www.roblox.com'].includes(url.hostname.toLowerCase());
    if (url.protocol !== 'https:' || !correctHost || url.username || url.password || url.port) {
      error = 'Use an HTTPS link from roblox.com or www.roblox.com.';
    } else {
      const gamePath = url.pathname.match(/^\/games\/(\d+)\/?$/);
      const sharePath = /^\/share\/?$/.test(url.pathname);
      const codes = gamePath ? url.searchParams.getAll('privateServerLinkCode') : sharePath ? url.searchParams.getAll('code') : [];
      const code = codes.length === 1 ? codes[0] : '';
      const validCode = /^[A-Za-z0-9_-]{6,256}$/.test(code);
      const validShareType = !sharePath || url.searchParams.get('type') === 'Server';
      if (!validCode || !validShareType) {
        error = 'That looks like a Roblox URL, but it is not a recognized private-server invite. Check the link or ask the owner for a fresh one.';
      } else {
        const cleanUrl = gamePath
          ? `https://www.roblox.com/games/${gamePath[1]}?privateServerLinkCode=${encodeURIComponent(code)}`
          : `https://www.roblox.com/share?code=${encodeURIComponent(code)}&type=Server`;
        openRobloxLink.href = cleanUrl;
        openRobloxLink.hidden = false;
        copyLinkButton.hidden = false;
        copyLinkButton.dataset.url = cleanUrl;
        linkStatus.textContent = 'Link format looks valid. Roblox will check whether it is active and your account can access it.';
        linkStatus.className = 'check-status valid';
        return;
      }
    }
  } catch (_) {
    // URL parsing failed; report a safe, user-facing message below.
  }
  linkStatus.textContent = error;
  linkStatus.className = 'check-status error';
});
openRobloxLink.addEventListener('click', () => {
  linkStatus.textContent = 'Roblox is opening in a new tab. Join access and server availability are decided by Roblox.';
});
copyLinkButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(copyLinkButton.dataset.url);
    linkStatus.textContent = 'Invite link copied. Paste it into Roblox if the app did not open.';
    linkStatus.className = 'check-status valid';
  } catch (_) {
    linkStatus.textContent = 'Clipboard access is unavailable here. Select and copy the link from the field above.';
    linkStatus.className = 'check-status';
  }
});
render();
document.querySelector('#search-shortcut').textContent = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';
